import base64
import hashlib
import hmac
import secrets
import time
import uuid
from datetime import datetime, timezone

from fastapi import Depends, HTTPException
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from .db import database
from .settings import SESSION_SECONDS


def now():
    return datetime.now(timezone.utc).isoformat()


def new_id():
    return uuid.uuid4().hex


def hash_password(password):
    salt = secrets.token_bytes(16)
    digest = hashlib.pbkdf2_hmac("sha256", password.encode(), salt, 600_000)
    return base64.b64encode(salt + digest).decode()


def verify_password(password, packed):
    raw = base64.b64decode(packed)
    digest = hashlib.pbkdf2_hmac("sha256", password.encode(), raw[:16], 600_000)
    return hmac.compare_digest(digest, raw[16:])


def token_digest(token):
    return hashlib.sha256(token.encode()).hexdigest()


def create_session(user_id):
    token = secrets.token_urlsafe(32)
    with database() as db:
        db.execute("DELETE FROM sessions WHERE expires_at <= ?", (int(time.time()),))
        db.execute(
            "INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)",
            (token_digest(token), user_id, int(time.time()) + SESSION_SECONDS),
        )
    return token


bearer = HTTPBearer(auto_error=False)


def credentials(auth: HTTPAuthorizationCredentials | None = Depends(bearer)):
    if auth is None:
        raise HTTPException(401, "Sign in to continue", headers={"WWW-Authenticate": "Bearer"})
    return auth.credentials


def current_user(token: str = Depends(credentials)):
    with database() as db:
        row = db.execute(
            """SELECT users.id, users.email FROM sessions JOIN users
               ON users.id = sessions.user_id
               WHERE sessions.token_hash = ? AND sessions.expires_at > ?""",
            (token_digest(token), int(time.time())),
        ).fetchone()
    if row is None:
        raise HTTPException(401, "Your session has expired", headers={"WWW-Authenticate": "Bearer"})
    return dict(row)
