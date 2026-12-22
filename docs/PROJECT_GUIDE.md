# Cortex AI OS — Project guide

## Problem and scope

Important information is often distributed across notes, PDFs, spreadsheets and documents. Cortex turns those files into searchable knowledge excerpts and returns evidence-linked responses so that a reader can inspect the original context rather than relying on an unsupported AI answer.

The full application is a working single-user-per-account knowledge workspace. It offers isolated document libraries, retrieval, summarization, history, and optional LLM integration. It is not an operating system kernel, a production enterprise collaboration system, or a model trained from scratch.

## System architecture

```mermaid
flowchart TD
    U[User] --> UI[React workspace]
    UI --> API[FastAPI REST endpoints]
    API --> AUTH[Authentication and user scoping]
    API --> ING[Text extraction and chunking]
    ING --> EMB[Embedding provider or lexical vectors]
    EMB --> DB[(SQLite or PostgreSQL)]
    API --> RET[Exact cosine similarity retrieval]
    DB --> RET
    RET --> GEN[Evidence excerpts or configured chat model]
    GEN --> API
    API --> UI
```

The **GitHub Pages demo** is a separate build of the frontend. It performs lexical-vector retrieval directly in the browser over a bundled sample or imported text files. It has no server sessions, database, model provider, or permanent data storage. The full-stack version uses the architecture above.

## Data model

```mermaid
erDiagram
    USERS ||--o{ SESSIONS : authenticates
    USERS ||--o{ DOCUMENTS : owns
    DOCUMENTS ||--o{ CHUNKS : consists_of
    USERS ||--o{ QUERIES : records
    USERS {
        text id PK
        text email UK
        text password_hash
        text created_at
    }
    SESSIONS {
        text token_hash PK
        text user_id FK
        bigint expires_at
    }
    DOCUMENTS {
        text id PK
        text user_id FK
        text name
        text sha256
        int chunk_count
        text embedding_key
    }
    CHUNKS {
        text id PK
        text document_id FK
        int position
        text content
        text embedding
    }
    QUERIES {
        text id PK
        text user_id FK
        text question
        text answer
        text sources
        text mode
    }
```

A document is associated with its owning user. Chunks persist their text and normalized vector values. Queries retain the evidence that was available at answer time, which is why clearing history is a separate action from deleting indexed documents. Sessions contain only a hash of a random bearer token and expire after 24 hours.

## Retrieval and answer workflow

1. **Ingestion:** Extract UTF-8 text or text from PDF/DOCX. Reject unsupported, empty, encrypted or overly large documents.
2. **Chunking:** Split into 160-word excerpts with 30-word overlap. The overlap prevents context from disappearing at a boundary.
3. **Embedding:** The offline mode maps normalized words and bigrams into a 2,048-dimensional signed hashing vector. The optional semantic mode calls an OpenAI-compatible embedding endpoint.
4. **Storage:** Save the document, its embedding configuration, and vectors to SQLite or PostgreSQL. The document content hash prevents duplicate uploads.
5. **Query:** Convert the search phrase to a compatible vector, filter by ownership and optional document selection, and rank candidate chunks with cosine similarity.
6. **Answer:** Local mode returns directly extracted sentences with numbered references. Model mode supplies the highest-ranked excerpts and question to a configured chat model. Source excerpts are displayed independently so the user can check claims.
7. **History:** Store each answer, selected sources and observed processing time.

Cosine similarity is the dot product of normalized vectors, rather than an accuracy percentage. The application uses exact, linear scanning within a bounded document library; it does not require pgvector or claim large-scale index benchmarks.

## Try a demonstration

1. Start the full application using the root README, or open the public browser demo after Pages is enabled.
2. Add `examples/cortex-notes.txt` to the local application. The demo loads equivalent sample content automatically.
3. Ask: “How does Cortex retrieve evidence?”
4. Expand the source excerpt to inspect the original passage.
5. Search for “PostgreSQL” and narrow the query to a specific document.
6. Summarize a file, then view the saved research history.
7. In the full application, create a second account to confirm that it cannot see the first account's files.

## Verification

- Backend tests cover registration, authentication, session invalidation, document parsing, duplicate rejection, user isolation, retrieval, source-backed answers, summaries, history, provider responses and errors, and PostgreSQL.
- Frontend tests check the independent browser-only retrieval engine, source scoping, normalization, chunk overlap and validation.
- Browser smoke scripts exercise both builds, including the responsive workspace and representative upload/search/summary interactions.
- GitHub Actions runs backend tests with a PostgreSQL service and frontend tests, lint and both production builds.

See [Actions](https://github.com/rishikaguduri/cortex-ai-os/actions) for the latest test execution. Model tests use controlled responses; actual LLM quality and runtime depend on the configured provider.

## Engineering trade-offs and next steps

- Local lexical retrieval keeps the first run free of external providers. It does not understand synonyms as a neural embedding model would.
- Semantic and generative mode can run with a local model or hosted API; neither is required for the local extractive demo.
- As an intentional small-library prototype, this application performs exact vector scans and stores vectors as JSON, rather than introducing an approximate vector database.
- Future improvements include OCR, pgvector, per-workspace roles, multi-user collaboration, model-assisted evaluation, and task/agent orchestration.
- A public full-stack deployment needs HTTPS, request limits, safe untrusted-document handling, abuse controls, backups, and external security review. GitHub Pages cannot run the Python service or PostgreSQL database.
