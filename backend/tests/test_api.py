import io
import tempfile
import zipfile
import unittest
from pathlib import Path
from unittest.mock import patch

from fastapi.testclient import TestClient

from cortex import settings
from cortex.ingestion import chunk_text, extract_text
from cortex.main import app
from cortex.retrieval import embed, ModelError
from cortex.security import hash_password, verify_password


class CortexTests(unittest.TestCase):
    def setUp(self):
        self.tempdir = tempfile.TemporaryDirectory()
        self.addCleanup(self.tempdir.cleanup)
        self.addCleanup(patch.stopall)
        patch.object(settings, "DATABASE_URL", "").start()
        patch.object(settings, "DATABASE_PATH", Path(self.tempdir.name) / "test.db").start()
        patch.object(settings, "CHAT_MODEL", "").start()
        patch.object(settings, "EMBEDDING_MODEL", "").start()
        self.client = TestClient(app).__enter__()
        self.addCleanup(self.client.__exit__, None, None, None)

    def account(self, email="rishika@example.test"):
        response = self.client.post("/api/auth/register", json={"email": email, "password": "demo-password"})
        self.assertEqual(response.status_code, 201, response.text)
        return {"Authorization": "Bearer " + response.json()["token"]}

    def upload(self, headers, text="The Cortex project uses PostgreSQL for durable storage. The pipeline retrieves relevant evidence using vectors."):
        return self.client.post("/api/documents", headers=headers, files={"file": ("notes.txt", text.encode(), "text/plain")})

    def test_auth_session_and_password_hash(self):
        self.assertEqual(self.client.get("/api/documents").status_code, 401)
        auth = self.account()
        self.assertEqual(self.client.get("/api/auth/me", headers=auth).json()["email"], "rishika@example.test")
        self.assertEqual(self.client.post("/api/auth/register", json={"email": "rishika@example.test", "password": "demo-password"}).status_code, 409)
        self.assertEqual(self.client.post("/api/auth/login", json={"email": "rishika@example.test", "password": "wrong-password"}).status_code, 401)
        self.assertEqual(self.client.post("/api/auth/login", json={"email": "rishika@example.test", "password": "demo-password"}).status_code, 200)
        self.assertEqual(self.client.post("/api/auth/logout", headers=auth).status_code, 200)
        self.assertEqual(self.client.get("/api/auth/me", headers=auth).status_code, 401)
        password_hash = hash_password("safe-password")
        self.assertTrue(verify_password("safe-password", password_hash))
        self.assertFalse(verify_password("not-password", password_hash))
        self.assertNotEqual(password_hash, hash_password("safe-password"))

    def test_ingestion_search_answer_and_summary(self):
        auth = self.account()
        uploaded = self.upload(auth)
        self.assertEqual(uploaded.status_code, 201, uploaded.text)
        doc_id = uploaded.json()["id"]
        self.assertEqual(self.upload(auth).status_code, 409)
        self.assertEqual(len(self.client.get("/api/documents", headers=auth).json()), 1)
        result = self.client.post("/api/search", headers=auth, json={"query": "PostgreSQL durable storage"})
        self.assertEqual(result.status_code, 200, result.text)
        self.assertEqual(result.json()["sources"][0]["document_id"], doc_id)
        answer = self.client.post("/api/ask", headers=auth, json={"query": "What database does Cortex use?"})
        self.assertEqual(answer.status_code, 200, answer.text)
        self.assertEqual(answer.json()["mode"], "extractive")
        self.assertIn("PostgreSQL", answer.json()["answer"])
        summary = self.client.post(f"/api/documents/{doc_id}/summary", headers=auth)
        self.assertEqual(summary.status_code, 200, summary.text)
        self.assertEqual(summary.json()["sources"][0]["document_id"], doc_id)
        self.assertEqual(len(self.client.get("/api/history", headers=auth).json()), 2)
        counts = self.client.get("/api/stats", headers=auth).json()
        self.assertEqual(counts["documents"], 1)
        self.assertEqual(counts["queries"], 2)
        self.assertEqual(self.client.delete("/api/history", headers=auth).status_code, 200)
        self.assertEqual(self.client.get("/api/history", headers=auth).json(), [])
        self.assertEqual(self.client.delete(f"/api/documents/{doc_id}", headers=auth).status_code, 200)
        self.assertEqual(self.client.get("/api/documents", headers=auth).json(), [])

    def test_sample_natural_language_retrieval(self):
        auth = self.account()
        sample = (Path(__file__).resolve().parents[2] / "examples" / "cortex-notes.txt").read_text()
        self.assertEqual(self.upload(auth, sample).status_code, 201)
        result = self.client.post("/api/ask", headers=auth, json={"query": "How does Cortex retrieve evidence?"})
        self.assertEqual(result.json()["mode"], "extractive", result.text)
        self.assertIn("evidence", result.json()["answer"])
        unrelated = self.client.post("/api/ask", headers=auth, json={"query": "pineapple thunderstorm"})
        self.assertEqual(unrelated.json()["mode"], "no-evidence")

    def test_isolation(self):
        first, second = self.account("first@example.test"), self.account("second@example.test")
        doc_id = self.upload(first).json()["id"]
        self.assertEqual(self.client.get("/api/documents", headers=second).json(), [])
        result = self.client.post("/api/ask", headers=second, json={"query": "PostgreSQL"})
        self.assertEqual(result.json()["mode"], "no-evidence")
        self.assertEqual(self.client.post("/api/search", headers=second, json={"query": "Cortex", "document_id": doc_id}).status_code, 404)
        self.assertEqual(self.client.post(f"/api/documents/{doc_id}/summary", headers=second).status_code, 404)
        self.assertEqual(self.client.delete(f"/api/documents/{doc_id}", headers=second).status_code, 404)
        self.assertEqual(self.client.get("/api/history", headers=first).json(), [])

    def test_invalid_upload_and_no_evidence(self):
        auth = self.account()
        for filename, content in [("empty.txt", b""), ("invalid.pdf", b"broken pdf"), ("app.exe", b"file")]:
            result = self.client.post("/api/documents", headers=auth, files={"file": (filename, content)})
            self.assertEqual(result.status_code, 422, result.text)
        result = self.client.post("/api/ask", headers=auth, json={"query": "anything"})
        self.assertEqual(result.json()["mode"], "no-evidence")
        self.assertEqual(self.client.post("/api/ask", headers=auth, json={"query": "   "}).status_code, 422)

    def test_model_configuration_and_errors(self):
        auth = self.account()
        with patch.object(settings, "EMBEDDING_MODEL", "example-embedding"), patch.object(settings, "MODEL_BASE_URL", ""):
            response = self.upload(auth)
            self.assertEqual(response.status_code, 502)
            self.assertIn("MODEL_BASE_URL", response.json()["detail"])
        self.assertEqual(self.client.get("/api/documents", headers=auth).json(), [])

    def test_configured_model_pipeline(self):
        auth = self.account()
        def provider(endpoint, payload):
            if endpoint == "/embeddings":
                return {"data": [{"index": i, "embedding": [1.0, 0.0]} for i, _ in enumerate(payload["input"])]}
            self.assertEqual(endpoint, "/chat/completions")
            self.assertIn("PostgreSQL", payload["messages"][1]["content"])
            return {"choices": [{"message": {"content": "Cortex uses PostgreSQL [1]."}}]}
        with patch.object(settings, "EMBEDDING_MODEL", "embedding-model"), \
             patch.object(settings, "CHAT_MODEL", "chat-model"), \
             patch.object(settings, "MODEL_BASE_URL", "http://model.example.test/v1"), \
             patch("cortex.retrieval._model_request", side_effect=provider):
            uploaded = self.upload(auth)
            self.assertEqual(uploaded.status_code, 201, uploaded.text)
            result = self.client.post("/api/ask", headers=auth, json={"query": "What database does Cortex use?"})
            self.assertEqual(result.status_code, 200, result.text)
            self.assertEqual(result.json()["mode"], "generated")
            self.assertIn("[1]", result.json()["answer"])
            self.assertEqual(len(result.json()["sources"]), 1)
        self.assertFalse(self.client.get("/api/documents", headers=auth).json()[0]["indexed"])

    def test_provider_embeddings_allow_missing_and_null_indices(self):
        with patch.object(settings, "EMBEDDING_MODEL", "gemini-embedding-001"), \
             patch("cortex.retrieval._model_request", return_value={
                 "data": [{"embedding": [3, 0]}, {"index": None, "embedding": [0, 4]}],
             }):
            self.assertEqual(embed(["first", "second"]), [[1, 0], [0, 1]])
        with patch.object(settings, "EMBEDDING_MODEL", "embedding-model"), \
             patch("cortex.retrieval._model_request", return_value={
                 "data": [{"index": 1, "embedding": [0, 4]}, {"index": 0, "embedding": [3, 0]}],
             }):
            self.assertEqual(embed(["first", "second"]), [[1, 0], [0, 1]])

    def test_provider_rejects_invalid_embeddings(self):
        cases = [
            [{"embedding": [1, 0]}],
            [{"index": 0, "embedding": [1, 0]}, {"index": 0, "embedding": [0, 1]}],
            [{"index": 2, "embedding": [1, 0]}, {"embedding": [0, 1]}],
            [{"embedding": [1, 0]}, {"embedding": [0, 1, 0]}],
            [{"embedding": [1, 0]}, {"embedding": [float("nan"), 1]}],
            [{"embedding": [1, 0]}, {"embedding": [0, 0]}],
            [{"embedding": "01"}, {"embedding": [0, 1]}],
        ]
        for items in cases:
            with self.subTest(items=items), patch.object(settings, "EMBEDDING_MODEL", "gemini-embedding-001"), \
                 patch("cortex.retrieval._model_request", return_value={"data": items}):
                with self.assertRaises(ModelError):
                    embed(["first", "second"])

    def test_gemini_compatible_upload_and_answer(self):
        auth = self.account()
        def provider(endpoint, payload):
            if endpoint == "/embeddings":
                return {"data": [{"embedding": [1.0, 0.0]} for _ in payload["input"]]}
            self.assertEqual(endpoint, "/chat/completions")
            return {"choices": [{"message": {"content": "Cortex uses PostgreSQL [1]."}}]}
        with patch.object(settings, "EMBEDDING_MODEL", "gemini-embedding-001"), \
             patch.object(settings, "CHAT_MODEL", "gemini-3.1-flash-lite"), \
             patch.object(settings, "MODEL_BASE_URL", "https://generativelanguage.googleapis.com/v1beta/openai"), \
             patch("cortex.retrieval._model_request", side_effect=provider):
            uploaded = self.upload(auth)
            self.assertEqual(uploaded.status_code, 201, uploaded.text)
            answer = self.client.post("/api/ask", headers=auth, json={"query": "Which database is used?"})
            self.assertEqual(answer.status_code, 200, answer.text)
            self.assertEqual(answer.json()["mode"], "generated")
            self.assertEqual(answer.json()["sources"][0]["document_id"], uploaded.json()["id"])

    def test_pdf_and_csv_ingestion(self):
        from pypdf import PdfWriter
        from pypdf.generic import DictionaryObject, NameObject, DecodedStreamObject

        writer = PdfWriter()
        page = writer.add_blank_page(width=612, height=792)
        font = DictionaryObject({
            NameObject("/Type"): NameObject("/Font"),
            NameObject("/Subtype"): NameObject("/Type1"),
            NameObject("/BaseFont"): NameObject("/Helvetica"),
        })
        page[NameObject("/Resources")] = DictionaryObject({
            NameObject("/Font"): DictionaryObject({NameObject("/F1"): font})
        })
        stream = DecodedStreamObject()
        stream.set_data(b"BT /F1 12 Tf 40 700 Td (Cortex indexes PDF document text.) Tj ET")
        page[NameObject("/Contents")] = stream
        buffer = io.BytesIO()
        writer.write(buffer)
        auth = self.account()
        pdf = self.client.post("/api/documents", headers=auth, files={"file": ("notes.pdf", buffer.getvalue(), "application/pdf")})
        self.assertEqual(pdf.status_code, 201, pdf.text)
        result = self.client.post("/api/search", headers=auth, json={"query": "PDF document text", "document_id": pdf.json()["id"]})
        self.assertIn("Cortex indexes PDF", result.json()["sources"][0]["text"])
        csv = self.client.post("/api/documents", headers=auth, files={"file": ("data.csv", b"project,status\nCortex,active", "text/csv")})
        self.assertEqual(csv.status_code, 201, csv.text)
        result = self.client.post("/api/search", headers=auth, json={"query": "Cortex active", "document_id": csv.json()["id"]})
        self.assertIn("Cortex,active", result.json()["sources"][0]["text"])

    def test_docx_extraction(self):
        buffer = io.BytesIO()
        with zipfile.ZipFile(buffer, "w") as archive:
            archive.writestr("word/document.xml",
                '<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">'
                '<w:body><w:p><w:r><w:t>Knowledge from DOCX</w:t></w:r></w:p></w:body></w:document>')
        auth = self.account()
        response = self.client.post("/api/documents", headers=auth, files={"file": ("knowledge.docx", buffer.getvalue())})
        self.assertEqual(response.status_code, 201, response.text)
        result = self.client.post("/api/search", headers=auth, json={"query": "DOCX knowledge"})
        self.assertEqual(result.json()["sources"][0]["text"], "Knowledge from DOCX")

    def test_chunking_and_utf8(self):
        words = ["term" + str(i) for i in range(350)]
        chunks = chunk_text(" ".join(words))
        self.assertEqual(len(chunks), 3)
        self.assertEqual(chunks[0].split()[-30:], chunks[1].split()[:30])
        self.assertEqual(extract_text("note.md", "Cortex — knowledge".encode()), "Cortex — knowledge")
        with self.assertRaises(UnicodeError):
            extract_text("note.txt", b"\xff")
        local = embed(["a useful vector"])[0]
        self.assertAlmostEqual(sum(x * x for x in local), 1.0)


if __name__ == "__main__":
    unittest.main()
