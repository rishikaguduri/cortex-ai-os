import os
from pathlib import Path

DATABASE_URL = os.getenv("DATABASE_URL", "")
DATABASE_PATH = Path(os.getenv("CORTEX_DB_PATH", "data/cortex.db"))
MODEL_BASE_URL = os.getenv("MODEL_BASE_URL", "").rstrip("/")
MODEL_API_KEY = os.getenv("MODEL_API_KEY", "")
EMBEDDING_MODEL = os.getenv("EMBEDDING_MODEL", "")
CHAT_MODEL = os.getenv("CHAT_MODEL", "")
STATIC_DIR = os.getenv("CORTEX_STATIC_DIR", "")
SESSION_SECONDS = 24 * 60 * 60
MAX_UPLOAD_BYTES = 10 * 1024 * 1024
MAX_EXTRACTED_CHARS = 200_000
MAX_DOCUMENTS = 50
MAX_CHUNKS = 160
