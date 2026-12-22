# Cortex AI OS

Cortex is a document knowledge workspace for indexing files, finding relevant evidence and answering questions about personal or organizational knowledge. It combines the existing React landing page with an authenticated, persistent research workspace.

## Features

- Private accounts and expiring sessions; separate document libraries and research history.
- Index PDF (text-based), DOCX, TXT, Markdown and CSV documents, with overlapping text chunks.
- Rank document excerpts using normalized vectors and exact cosine similarity.
- Optional model-based semantic embeddings and retrieval-augmented answer generation (RAG).
- Evidence links showing the source document, excerpt and vector similarity.
- Document summaries, search, deletion, saved research and real workspace metrics.
- Local SQLite development database or PostgreSQL for the Docker deployment.
- Interactive FastAPI documentation, container setup and automated backend tests.

Cortex runs without any paid API key in **local retrieval mode**. That mode uses deterministic hashed lexical vectors and returns relevant source passages, not generated LLM answers or neural semantic embeddings. Configure an embedding model and chat model to enable full RAG.

## Try Cortex

- **[Live AI application](https://cortex-ai-os.onrender.com/)** — hosted React + FastAPI application with PostgreSQL, Gemini embeddings and generated answers with citations. Create a separate account to try it with a sample document. Free hosting may take a minute to wake up; model usage is subject to provider quotas. Do not upload confidential documents.
- **[Public browser demo](https://rishikaguduri.github.io/cortex-ai-os/)** — no account required; browser-only lexical retrieval.
- **[Full-stack setup](#quick-start-with-docker)** — run the application locally with Docker.
- **[Project guide and architecture](docs/PROJECT_GUIDE.md)** · [Model setup](docs/MODEL_SETUP.md) · [Deployment guide](docs/DEPLOYMENT.md).

The public demo uses the same style of lexical vector search locally in the browser. It does not run the Python backend, save accounts or call an LLM. Use the full application for persistent data and model integration.

## Workspace preview

![Cortex workspace with a retrieved answer and evidence](docs/workspace.png)

[View mobile research history](docs/workspace-mobile.png). Screenshots show the working local application with the bundled example document. [View the public browser demo screenshot](docs/pages-demo.png).

## Architecture

```text
React / Vite / Tailwind / custom workspace CSS
               |
          FastAPI REST API
       /auth /documents /search /ask
               |
  Extract text -> overlap chunks -> embed
               |
      SQLite or PostgreSQL
      users, sessions, documents,
      chunks, vectors, saved queries
               |
    Query vector -> cosine ranking
               |
  Cited passages OR configured chat model
```

The backend stores normalized vectors as JSON arrays and performs exact cosine search over the signed-in user's indexed chunks. This is intentionally a small-library implementation, not an approximate-nearest-neighbor cluster or pgvector index.

## Quick start with Docker

Prerequisites: Docker Desktop or Docker Engine with Compose.

```bash
git clone https://github.com/rishikaguduri/cortex-ai-os.git
cd cortex-ai-os
docker compose up --build
```

Open **http://localhost:8000**. Select **Launch Workspace**, create an account, and upload the sample document in `examples/cortex-notes.txt` or your own document. Ask “How does Cortex retrieve evidence?” to see the source excerpts.

Compose uses PostgreSQL and a persistent named volume. The app is bound to localhost by default. To stop it without deleting your data, run `docker compose down`. The command `docker compose down -v` deletes the database volume.

## Run locally without Docker (Windows / VS Code)

Install Python 3.12+ and Node.js 24 (the frontend uses Vite 8). Open the repository root in VS Code.

**Terminal 1 — backend**

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\activate
python -m pip install -r requirements.txt
python -m uvicorn cortex.main:app --reload
```

**Terminal 2 — frontend**

```powershell
cd frontend
npm ci
npm run dev
```

Open **http://localhost:5173**. The Vite proxy sends API requests to port 8000. Local data is stored in `backend/data/cortex.db` unless `CORTEX_DB_PATH` or `DATABASE_URL` is set.

For macOS/Linux, activate the environment with `source .venv/bin/activate`.

## Configure a real embedding and chat model

The backend supports an OpenAI-compatible HTTP service that provides `/embeddings` and `/chat/completions`. You may use a compatible local server (for example Ollama with models installed) or a hosted provider. Model downloads and provider charges are separate from Cortex.

For a free local model option, follow the [Ollama model setup guide](docs/MODEL_SETUP.md). Copy `.env.example` to `.env` for Docker, then fill the settings with values supported by your provider. For local development, export/set those environment variables in Terminal 1 before starting the backend.

| Environment variable | Purpose |
|---|---|
| `MODEL_BASE_URL` | Provider's API base, including its `/v1` path if required |
| `MODEL_API_KEY` | API credential, if the provider requires one |
| `EMBEDDING_MODEL` | Model identifier for semantic embeddings |
| `CHAT_MODEL` | Model identifier for answer generation |
| `DATABASE_URL` | PostgreSQL connection string; leave unset for SQLite |
| `CORTEX_DB_PATH` | SQLite file location |
| `CORTEX_STATIC_DIR` | Built frontend directory for same-origin hosting |

For local model servers accessed from Docker Desktop, the host is usually `host.docker.internal` rather than `localhost`. Restart the backend after changing configuration. Remove and re-upload documents after changing the embedding provider or model; vectors from different models are not directly comparable.

**Privacy:** When an external model is configured, document chunks may be sent to the embedding provider during indexing, and retrieved passages/questions to the chat provider. Local mode does not send document content to a model service. Never commit credentials or sensitive documents.

## API

Interactive documentation: **http://localhost:8000/docs**.

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/health` | Database and model configuration |
| POST | `/api/auth/register` | New account |
| POST | `/api/auth/login` | Sign in |
| GET | `/api/auth/me` | Current account |
| POST | `/api/auth/logout` | Revoke session |
| POST / GET | `/api/documents` | Upload / list files |
| DELETE | `/api/documents/{id}` | Delete indexed document |
| POST | `/api/search` | Retrieve ranked excerpts |
| POST | `/api/ask` | Grounded answer with sources |
| POST | `/api/documents/{id}/summary` | Summary from selected excerpts |
| GET / DELETE | `/api/history` | View / clear saved answers |
| GET | `/api/stats` | Workspace data and measured response time |

Protected endpoints use bearer sessions. Passwords are salted and hashed with PBKDF2-HMAC-SHA256; tokens are stored as hashes. Deleting an indexed document does not remove excerpts previously stored in query history; clear history to remove those copies.

## Testing

```bash
cd backend
python -m unittest discover -s tests -v
```

Tests cover authentication, session invalidation, document validation, duplicates, vector ranking, answer/summary history, tenant isolation, and mocked model responses/errors. They use a temporary SQLite database and no external model. GitHub Actions also runs a PostgreSQL integration smoke test against a dedicated test database. Set `CORTEX_TEST_POSTGRES_URL` to run that test locally.

```bash
cd frontend
npm ci
npm test
npm run lint
npm run build
npm run build:pages
```

To verify the browser workflow locally, build the frontend first, then install Playwright in the backend environment and run the smoke script from the repository root:

```bash
python -m pip install playwright
python -m playwright install chromium
python scripts/browser_smoke.py
```

It starts a temporary backend with a fresh local database, registers a test account, uploads the example, checks retrieval and history, and verifies the mobile viewport. No real account or model API key is required. For the browser-only Pages build, run `python scripts/browser_pages_smoke.py` after `npm run build:pages`.

## Scope and limitations

This is a functional portfolio MVP, not a production enterprise OS. Indexes and query history are persistent; individual questions are answered independently rather than using conversational memory. Summaries use a bounded selection of passages and may omit details. Scanned PDFs, OCR, collaborative workspaces, agent orchestration, knowledge graphs and approximate-nearest-neighbor search are future extensions. Generated answers can be incomplete or incorrect: check evidence. The default upload limits are 10 MB, 50 indexed files per account, and 160 excerpts per document.

Before a public internet deployment, add HTTPS, rate limiting and upload resource isolation, backups, monitoring, registration restrictions, dependency scanning, and a security review. Do not deploy the demonstration database credentials. The Docker Compose configuration is a local deployment starting point.

## Repository layout

```text
frontend/               React application and existing visual design
backend/cortex/         FastAPI, ingestion, security, storage and retrieval
backend/tests/          Automated API and unit tests
examples/               Example knowledge file
Dockerfile              Build frontend and serve it with FastAPI
compose.yaml            Local PostgreSQL and app services
```

## Author

Rishika Guduri
