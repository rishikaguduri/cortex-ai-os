import hashlib
import json
import re
import time
from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import Depends, FastAPI, File, HTTPException, UploadFile
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field

from . import settings
from .db import database, initialize
from .ingestion import chunk_text, extract_text
from .retrieval import ModelError, answer, embed, embedding_key, rank
from .security import (
    create_session, credentials, current_user, hash_password, new_id, now,
    token_digest, verify_password,
)


@asynccontextmanager
async def lifespan(_app):
    initialize()
    yield


app = FastAPI(title="Cortex AI OS", version="1.0.0", lifespan=lifespan)


@app.exception_handler(ModelError)
def model_error(_request, exc):
    return JSONResponse(status_code=502, content={"detail": str(exc)})


class Account(BaseModel):
    email: str = Field(min_length=3, max_length=254)
    password: str = Field(min_length=8, max_length=128)


class Question(BaseModel):
    query: str = Field(min_length=1, max_length=2000)
    document_id: str | None = None
    limit: int = Field(default=5, ge=1, le=10)


def email_address(value):
    email = value.strip().casefold()
    if not re.fullmatch(r"[^\s@]+@[^\s@]+\.[^\s@]+", email):
        raise HTTPException(422, "Enter a valid email address")
    return email


@app.get("/api/health")
def health():
    return {
        "status": "ok",
        "database": "PostgreSQL" if settings.DATABASE_URL else "SQLite",
        "retrieval": "semantic" if settings.EMBEDDING_MODEL else "lexical-vector",
        "embedding_model": settings.EMBEDDING_MODEL or "Local hashed vectors",
        "answer_mode": "generated" if settings.CHAT_MODEL else "extractive",
        "chat_model": settings.CHAT_MODEL or None,
    }


@app.post("/api/auth/register", status_code=201)
def register(data: Account):
    email = email_address(data.email)
    user_id = new_id()
    with database() as db:
        cursor = db.execute(
            """INSERT INTO users (id, email, password_hash, created_at)
               VALUES (?, ?, ?, ?) ON CONFLICT(email) DO NOTHING""",
            (user_id, email, hash_password(data.password), now()),
        )
        if cursor.rowcount != 1:
            raise HTTPException(409, "An account with this email already exists")
    return {"token": create_session(user_id), "user": {"id": user_id, "email": email}}


@app.post("/api/auth/login")
def login(data: Account):
    email = email_address(data.email)
    with database() as db:
        row = db.execute("SELECT * FROM users WHERE email = ?", (email,)).fetchone()
    if row is None or not verify_password(data.password, row["password_hash"]):
        raise HTTPException(401, "Incorrect email or password")
    return {"token": create_session(row["id"]), "user": {"id": row["id"], "email": email}}


@app.get("/api/auth/me")
def me(user=Depends(current_user)):
    return user


@app.post("/api/auth/logout")
def logout(token=Depends(credentials)):
    with database() as db:
        db.execute("DELETE FROM sessions WHERE token_hash = ?", (token_digest(token),))
    return {"ok": True}


def document_record(row):
    data = dict(row)
    data["indexed"] = data.pop("embedding_key") == embedding_key()
    return data


@app.get("/api/documents")
def documents(user=Depends(current_user)):
    with database() as db:
        rows = db.execute(
            """SELECT id, name, chunk_count, created_at, embedding_key
               FROM documents WHERE user_id = ? ORDER BY created_at DESC""", (user["id"],)
        ).fetchall()
    return [document_record(row) for row in rows]


@app.post("/api/documents", status_code=201)
def upload_document(file: UploadFile = File(...), user=Depends(current_user)):
    name = (file.filename or "document").replace("\\", "/").split("/")[-1][:160]
    try:
        content = file.file.read(settings.MAX_UPLOAD_BYTES + 1)
    finally:
        file.file.close()
    if len(content) > settings.MAX_UPLOAD_BYTES:
        raise HTTPException(413, "Files must be at most 10 MB")
    digest = hashlib.sha256(content).hexdigest()
    with database() as db:
        existing = db.execute(
            "SELECT id FROM documents WHERE user_id = ? AND sha256 = ?", (user["id"], digest)
        ).fetchone()
        count = db.execute(
            "SELECT COUNT(*) AS total FROM documents WHERE user_id = ?", (user["id"],)
        ).fetchone()["total"]
    if existing:
        raise HTTPException(409, "This file is already indexed")
    if count >= settings.MAX_DOCUMENTS:
        raise HTTPException(409, "Document limit reached; remove a file first")
    try:
        chunks = chunk_text(extract_text(name, content))
    except (ValueError, UnicodeError) as exc:
        raise HTTPException(422, str(exc)) from exc
    except Exception as exc:
        raise HTTPException(422, "Could not read this file. Check that it is a valid, readable document.") from exc
    vectors = embed(chunks)
    doc_id = new_id()
    created_at = now()
    key = embedding_key()
    with database() as db:
        cursor = db.execute(
            """INSERT INTO documents (id, user_id, name, sha256, chunk_count, embedding_key, created_at)
               VALUES (?, ?, ?, ?, ?, ?, ?) ON CONFLICT(user_id, sha256) DO NOTHING""",
            (doc_id, user["id"], name, digest, len(chunks), key, created_at),
        )
        if cursor.rowcount != 1:
            raise HTTPException(409, "This file is already indexed")
        for position, (chunk, vector) in enumerate(zip(chunks, vectors), 1):
            db.execute(
                """INSERT INTO chunks (id, document_id, position, content, embedding)
                   VALUES (?, ?, ?, ?, ?)""",
                (new_id(), doc_id, position, chunk, json.dumps(vector)),
            )
    return {"id": doc_id, "name": name, "chunk_count": len(chunks), "created_at": created_at, "indexed": True}


@app.delete("/api/documents/{document_id}")
def delete_document(document_id: str, user=Depends(current_user)):
    with database() as db:
        cursor = db.execute("DELETE FROM documents WHERE id = ? AND user_id = ?", (document_id, user["id"]))
        if cursor.rowcount != 1:
            raise HTTPException(404, "Document not found")
    return {"ok": True}


def candidates(user, document_id=None):
    key = embedding_key()
    with database() as db:
        sql = """SELECT chunks.document_id, chunks.position, chunks.content, chunks.embedding,
                 documents.name FROM chunks JOIN documents ON documents.id = chunks.document_id
                 WHERE documents.user_id = ? AND documents.embedding_key = ?"""
        params = [user["id"], key]
        if document_id:
            document = db.execute(
                "SELECT embedding_key FROM documents WHERE id = ? AND user_id = ?", (document_id, user["id"])
            ).fetchone()
            if document is None:
                raise HTTPException(404, "Document not found")
            if document["embedding_key"] != key:
                raise HTTPException(409, "Re-upload this document to index it with the current model")
            sql += " AND documents.id = ?"
            params.append(document_id)
        return db.execute(sql + " ORDER BY documents.created_at DESC, chunks.position", params).fetchall()


def search_question(data, user):
    query = data.query.strip()
    if not query:
        raise HTTPException(422, "Enter a question or search term")
    rows = candidates(user, data.document_id)
    if not rows:
        return []
    return rank(embed([query])[0], rows, data.limit, query_text=query)


@app.post("/api/search")
def search(data: Question, user=Depends(current_user)):
    start = time.perf_counter()
    sources = search_question(data, user)
    return {"sources": sources, "elapsed_ms": round((time.perf_counter() - start) * 1000)}


def save_answer(user, question, sources, operation, start):
    response, mode = answer(question, sources, operation)
    item = {
        "id": new_id(), "question": question, "answer": response, "sources": sources,
        "mode": mode, "elapsed_ms": round((time.perf_counter() - start) * 1000),
        "created_at": now(),
    }
    with database() as db:
        db.execute(
            """INSERT INTO queries (id, user_id, question, answer, sources, mode, elapsed_ms, created_at)
               VALUES (?, ?, ?, ?, ?, ?, ?, ?)""",
            (item["id"], user["id"], question, response, json.dumps(sources), mode,
             item["elapsed_ms"], item["created_at"]),
        )
    return item


@app.post("/api/ask")
def ask(data: Question, user=Depends(current_user)):
    start = time.perf_counter()
    return save_answer(user, data.query.strip(), search_question(data, user), "question", start)


@app.post("/api/documents/{document_id}/summary")
def summarize(document_id: str, user=Depends(current_user)):
    start = time.perf_counter()
    rows = candidates(user, document_id)
    # Spread at most six excerpts across the document rather than only its opening.
    indices = sorted({round(i * (len(rows) - 1) / 5) for i in range(6)}) if rows else []
    sources = [
        {"document_id": rows[i]["document_id"], "name": rows[i]["name"], "chunk": rows[i]["position"],
         "text": rows[i]["content"], "score": None}
        for i in indices
    ]
    return save_answer(user, "Summarize " + (rows[0]["name"] if rows else "document"), sources, "summary", start)


@app.get("/api/history")
def history(user=Depends(current_user)):
    with database() as db:
        rows = db.execute(
            """SELECT id, question, answer, sources, mode, elapsed_ms, created_at FROM queries
               WHERE user_id = ? ORDER BY created_at DESC LIMIT 50""", (user["id"],)
        ).fetchall()
    return [{**dict(row), "sources": json.loads(row["sources"])} for row in rows]


@app.delete("/api/history")
def clear_history(user=Depends(current_user)):
    with database() as db:
        db.execute("DELETE FROM queries WHERE user_id = ?", (user["id"],))
    return {"ok": True}


@app.get("/api/stats")
def stats(user=Depends(current_user)):
    with database() as db:
        docs = db.execute(
            "SELECT COUNT(*) AS total, COALESCE(SUM(chunk_count), 0) AS chunks FROM documents WHERE user_id = ?",
            (user["id"],),
        ).fetchone()
        queries = db.execute(
            "SELECT COUNT(*) AS total, AVG(elapsed_ms) AS average FROM queries WHERE user_id = ?", (user["id"],)
        ).fetchone()
    return {"documents": docs["total"], "chunks": docs["chunks"], "queries": queries["total"],
            "average_ms": round(float(queries["average"])) if queries["average"] is not None else None}


if settings.STATIC_DIR and Path(settings.STATIC_DIR).is_dir():
    app.mount("/", StaticFiles(directory=settings.STATIC_DIR, html=True), name="frontend")
