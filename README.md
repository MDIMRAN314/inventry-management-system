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

The root `.env.example` is primarily for local Docker Compose. Production services use platform environment variables:

- Render backend uses `DATABASE_URL`, auth/CORS/trusted-host settings, and business config.
- Vercel frontend uses only `VITE_API_BASE_URL`.
- Supabase database credentials must never be exposed to the frontend.

Start the full stack:

```powershell
docker compose up --build
```

Local URLs:

```txt
Frontend: http://localhost:3000
Backend:  http://localhost:8000
Health:   http://localhost:8000/health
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

## Authentication

- Email/password authentication is implemented by the FastAPI backend.
- Passwords are never stored in plain text; they are salted and hashed with PBKDF2-SHA256.
- Access tokens are standard HS256 JWT bearer tokens.
- The frontend keeps the access token only in Redux memory; it is not persisted in `localStorage`.
- Refresh tokens are opaque random tokens stored as HMAC hashes in PostgreSQL.
- Refresh tokens are delivered as `HttpOnly` cookies and rotated on every refresh.
- Browser reloads restore the user session by calling `/auth/refresh` with the refresh cookie.
- Logout revokes the active refresh token server-side.
- Forgot-password uses a 6-digit OTP. The OTP is hashed in PostgreSQL, expires, and is attempt-limited.
- In local/development/test, the API returns `dev_otp` for testing. In production, configure SMTP so the OTP is emailed.
- Only non-sensitive UI preferences, such as the selected theme, are stored in browser storage.

## Deployment

Production deployment uses:

- Backend: Render web service from Docker Hub image.
- Database: Supabase PostgreSQL.
- Frontend: Vercel.

Backend Render environment variables:

```env
APP_ENV=production
DATABASE_URL=postgresql+psycopg://<supabase-user>:<encoded-password>@<supabase-host>:5432/postgres?sslmode=require
BACKEND_CORS_ORIGINS=https://<vercel-app>.vercel.app
TRUSTED_HOSTS=*.onrender.com
ENABLE_API_DOCS=true
LOW_STOCK_THRESHOLD=5
AUTH_SECRET_KEY=<strong-random-secret>
ACCESS_TOKEN_EXPIRE_MINUTES=120
REFRESH_TOKEN_EXPIRE_DAYS=14
REFRESH_TOKEN_COOKIE_NAME=inventory_refresh_token
REFRESH_TOKEN_COOKIE_SECURE=true
REFRESH_TOKEN_COOKIE_SAMESITE=none
PASSWORD_RESET_OTP_EXPIRE_MINUTES=10
PASSWORD_RESET_OTP_ATTEMPT_LIMIT=5
SMTP_HOST=<smtp-host>
SMTP_PORT=587
SMTP_USERNAME=<smtp-username>
SMTP_PASSWORD=<smtp-password>
SMTP_FROM_EMAIL=<verified-sender-email>
SMTP_FROM_NAME=Inventory
SMTP_USE_TLS=true
SMTP_USE_SSL=false
SMTP_TIMEOUT_SECONDS=10
```

The backend Docker image runs Alembic migrations before starting Gunicorn, so Render should use the image default command.

Frontend Vercel environment variable:

```env
VITE_API_BASE_URL=https://<render-backend>.onrender.com/api/v1
```

Health check path:

```txt
/health
```

Submission links:

```txt
GitHub repository: https://github.com/MDIMRAN314/inventry-management-system
Backend API: https://inventory-backend-latest-hums.onrender.com
Frontend: https://inventry-management-system-two.vercel.app
Docker Hub backend image: https://hub.docker.com/r/<dockerhub-username>/inventory-backend
```
