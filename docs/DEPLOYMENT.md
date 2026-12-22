# Deployment guide

## Public GitHub Pages demo

The Pages build is an interactive, browser-only showcase, not the hosted FastAPI API. It uses the actual local lexical retrieval algorithm and sample text in the visitor's browser. No credentials, model calls, or remote database are required. Sessions and uploaded data reset when the page refreshes. It supports TXT, Markdown and CSV, while the full-stack app also supports PDF and DOCX.

The built files are published on the `gh-pages` branch. To enable the public site:

1. Open the repository's [Settings → Pages](https://github.com/rishikaguduri/cortex-ai-os/settings/pages).
2. Under **Build and deployment**, select **Deploy from a branch**.
3. Select **gh-pages** and **/ (root)**, then **Save**.
4. Wait for GitHub's Pages deployment to finish. The site address appears in Pages settings.

The expected project URL is [https://rishikaguduri.github.io/cortex-ai-os/](https://rishikaguduri.github.io/cortex-ai-os/). It is available only after successful publication.

To build the demo again locally:

```bash
cd frontend
npm ci
npm test
npm run build:pages
```

The output is `frontend/dist-pages`. The `gh-pages` branch should contain the built assets, `index.html`, and an empty `.nojekyll` file (not the Python source or API secrets).

## Full-stack deployment and a public API

GitHub Pages hosts static assets, not Python processes or databases. Host the full stack on a server or container service that runs Python and PostgreSQL.

The included Dockerfile compiles the standard React build and serves the resulting assets from FastAPI, avoiding cross-origin API requests. The Compose setup starts PostgreSQL and serves the app on localhost port 8000:

```bash
docker compose up --build
```

For a public hosting environment, build the Dockerfile, configure a persistent PostgreSQL connection via `DATABASE_URL`, use a secret store for provider credentials, and expose the application through HTTPS. Limit registration and document-processing resources, enforce rate limits, and configure backups and monitoring. If you choose a hosted model API, do not put its credentials in the client or Git repository.

See [model setup](MODEL_SETUP.md) for a local model option. No cloud provider or paid resources are provisioned by the repository itself.

Reference: [GitHub Pages documentation](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site).
