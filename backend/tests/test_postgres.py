"""PostgreSQL integration smoke test against an explicitly supplied test database."""
import os
import unittest
import uuid
from unittest.mock import patch

from fastapi.testclient import TestClient

from cortex import settings
from cortex.db import database
from cortex.main import app


@unittest.skipUnless(os.getenv("CORTEX_TEST_POSTGRES_URL"), "PostgreSQL test database not configured")
class PostgresTests(unittest.TestCase):
    def test_account_document_search(self):
        email = f"test-{uuid.uuid4().hex}@example.test"
        with patch.object(settings, "DATABASE_URL", os.environ["CORTEX_TEST_POSTGRES_URL"]), \
             patch.object(settings, "CHAT_MODEL", ""), patch.object(settings, "EMBEDDING_MODEL", ""):
            try:
                with TestClient(app) as client:
                    health = client.get("/api/health").json()
                    self.assertEqual(health["database"], "PostgreSQL")
                    account = client.post("/api/auth/register", json={"email": email, "password": "valid-password"})
                    self.assertEqual(account.status_code, 201, account.text)
                    auth = {"Authorization": "Bearer " + account.json()["token"]}
                    response = client.post("/api/documents", headers=auth, files={"file": ("postgres.txt",
                        b"Cortex stores vectors in PostgreSQL and retrieves evidence using cosine similarity.")})
                    self.assertEqual(response.status_code, 201, response.text)
                    result = client.post("/api/ask", headers=auth, json={"query": "PostgreSQL vectors"})
                    self.assertEqual(result.status_code, 200, result.text)
                    self.assertIn("PostgreSQL", result.json()["answer"])
                    self.assertEqual(client.get("/api/stats", headers=auth).json()["queries"], 1)
            finally:
                with database() as db:
                    db.execute("DELETE FROM users WHERE email = ?", (email,))
