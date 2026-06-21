# Inventory and Order Management System

Production-ready full-stack inventory and order management system built with React, FastAPI, PostgreSQL, and Docker Compose.

## Stack

- Frontend: React, Vite, Redux Toolkit, RTK Query, React Hook Form, Zod, SCSS Modules
- Backend: FastAPI, SQLAlchemy, Alembic, Pydantic
- Database: PostgreSQL
- Runtime: Docker and Docker Compose

## Environment Setup

Copy the example environment file and replace every `<set-...>` placeholder with real local or deployment values:

```powershell
Copy-Item .env.example .env
```

Never commit `.env`. It is ignored by Git and Docker build contexts.

Start the full stack:

```powershell
docker compose up --build
```

Local URLs:

```txt
Frontend: http://localhost:3000
Backend:  http://127.0.0.1:8000
Health:   http://127.0.0.1:8000/health
```

API docs are disabled when `ENABLE_API_DOCS=false`. Set `ENABLE_API_DOCS=true` only for local review/debugging.

For backend local development and tests, install development dependencies:

```powershell
.\.venv\Scripts\python.exe -m pip install -r backend\requirements-dev.txt
```

## Production Build Security

- Frontend is built with Vite into minified static assets.
- Frontend source maps are disabled and `.map` files are blocked by Nginx.
- Frontend Docker image serves only the built `dist` bundle from an unprivileged Nginx container.
- Backend Docker image runs Gunicorn/Uvicorn as a non-root user.
- Backend Docker image installs only runtime dependencies, not test tooling.
- Backend production mode disables OpenAPI docs by default.
- Backend production mode rejects placeholder database URLs, wildcard CORS origins, wildcard trusted hosts, and weak/default auth secrets.
- `.env`, local caches, tests, `node_modules`, and build outputs are excluded from Docker build contexts.

## Project Status

The repository currently contains the architecture documents and initialized project scaffold. Feature implementation will follow the approved LLD.
