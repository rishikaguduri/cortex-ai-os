# Enable actual semantic retrieval and generated answers

Cortex supports an optional OpenAI-compatible model server. The default local extraction mode is ready immediately, so there is no API key requirement. To enable a real semantic embedding model and LLM without purchasing API credits, you can run a compatible model server locally.

## Option 1: Ollama on Windows

1. Install [Ollama](https://ollama.com/download) and ensure it is running.
2. In a terminal, download an embedding model and a small chat model:

   ```powershell
   ollama pull nomic-embed-text
   ollama pull llama3.2:1b
   ```

   These models need disk space, RAM and initial network downloads. Larger chat models may produce better answers but require more resources. Neither Cortex nor these local model downloads requires a paid API key.

3. In the backend terminal (from the backend directory), set:

   ```powershell
   $env:MODEL_BASE_URL = "http://127.0.0.1:11434/v1"
   $env:EMBEDDING_MODEL = "nomic-embed-text"
   $env:CHAT_MODEL = "llama3.2:1b"
   $env:MODEL_API_KEY = ""
   .\.venv\Scripts\python.exe -m uvicorn cortex.main:app --reload
   ```

4. Start the frontend as usual. The health endpoint `/api/health` and workspace should show the configured semantic and generated-answer modes.
5. Delete and re-upload earlier documents, or create a new library, so all stored vectors use the selected model. Retrieve a sample excerpt and ask a question. Confirm the evidence and numbered references.

See the official [Ollama embedding API](https://docs.ollama.com/api/openai-embeddings), [embedding model](https://ollama.com/library/nomic-embed-text) and [chat model](https://ollama.com/library/llama3.2) for provider details.

If your model server is unable to respond, Cortex reports a provider error rather than pretending that a generated answer succeeded. Keep the server running, check its logs and restart the backend if configuration changes.

## Option 2: Hosted OpenAI-compatible API

Set `MODEL_BASE_URL`, `MODEL_API_KEY`, `EMBEDDING_MODEL` and `CHAT_MODEL` to the provider's documented values. Only send documents to a hosted service when you have permission and understand its data and billing terms. Keep the API key out of Git, the frontend bundle and screenshots.

## Docker setup

For Docker Desktop on Windows, Ollama running outside the container may be reachable through `http://host.docker.internal:11434/v1`; the model server must be reachable from the app container. Put the model variables in the repository's private `.env` file and use `docker compose up --build`. Do not expose an unauthenticated model server to the public internet.

## How to tell that the actual model is configured

- `GET /api/health` reports the model names.
- New uploads are indexed using the configured embedding model.
- A successful question returns the `generated` mode and its supporting sources.
- Review the answer with the source excerpt: model-generated text is not guaranteed to be correct.

The provider API contract is automatically tested with controlled responses. A live model is not bundled with Cortex, and performance cannot be guaranteed without testing on your hardware/provider.
