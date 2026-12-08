# DILP Learning Platform

A gamified learning platform built around the **Digital Innovation and Leadership Program (DILP)** run by **Cedars Productivity Centre**.

This is a student project, not an official DILP product, and it is not endorsed by Cedars. The curriculum in the repo is sample content written for the demo, not the confirmed DILP material.

The aim was to take a program that is taught face to face and put it online: tracks, lessons, practice exercises, weekly assessments, projects, XP and certificates.

---

## Stack

| Layer | Technology |
|---|---|
| Frontend | React 18, TypeScript, Vite, Framer Motion, Lucide React |
| Backend | Python 3.13, FastAPI, Pydantic v2, SQLAlchemy 2 |
| Database | PostgreSQL 18 |
| Migrations | Alembic |
| Auth | Argon2id hashing, JWT access + refresh tokens, role based access |

About the database driver: the project uses `pg8000` (pure Python) instead of `psycopg`. On my Windows machine Application Control blocks psycopg's compiled DLL and the fallback could not find `libpq`, so I switched to `pg8000`, which needs neither.

---

## Repository layout

```
DILP 2.0/
├── DILP.jpeg  cedars.jpeg                      # brand assets from the client, not modified
├── backend/
│   ├── app/
│   │   ├── main.py              # FastAPI app factory
│   │   ├── core/                # config, security, error handling
│   │   ├── db/                  # session, base, seed script
│   │   ├── models/              # SQLAlchemy models (36 tables)
│   │   ├── schemas/             # Pydantic request/response models
│   │   ├── api/v1/              # routers
│   │   ├── services/            # business logic
│   │   └── repositories/        # query layer
│   ├── alembic/                 # migrations
│   ├── tests/                   # pytest suite
│   └── requirements.txt
├── frontend/
│   ├── public/brand/            # logo files used by the app
│   └── src/
│       ├── services/api.ts      # typed API client
│       ├── styles/              # tokens.css + global.css
│       └── App.tsx
├── scripts/derive_brand_assets.py
└── docs/
```

---

## Running it locally (Windows)

### 1. Database

PostgreSQL 18 runs as the `postgresql-x64-18` service. Create the databases once:

```powershell
$env:PGPASSWORD = "12345"
& "C:\Program Files\PostgreSQL\18\bin\psql.exe" -h 127.0.0.1 -U postgres -c "CREATE DATABASE dilp;"
& "C:\Program Files\PostgreSQL\18\bin\psql.exe" -h 127.0.0.1 -U postgres -c "CREATE DATABASE dilp_test;"
```

### 2. Backend

```powershell
cd "C:\Users\LENOVO\Desktop\DILP 2.0\backend"
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements-dev.txt
Copy-Item .env.example .env
.\.venv\Scripts\python.exe -m alembic upgrade head
.\.venv\Scripts\python.exe -m app.db.seed
.\.venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```

API: <http://127.0.0.1:8000> and Swagger docs at <http://127.0.0.1:8000/docs>

### 3. Frontend

```powershell
cd "C:\Users\LENOVO\Desktop\DILP 2.0\frontend"
bun install
bun run dev          # http://127.0.0.1:5173
```

Vite proxies `/api` to `http://127.0.0.1:8000`, so there is no CORS setup needed while developing.

---

## Demo accounts

Created by the seed script. The web app signs in against the API with them, so they work on the deployed site as well as locally.

| Role | Email | Password |
|---|---|---|
| Administrator | `admin@dilp.local` | `DilpDemo123!` |
| Facilitator | `facilitator@dilp.local` | `DilpDemo123!` |
| Learner | `learner@dilp.local` | `DilpDemo123!` |

Change the database password and these accounts before deploying anywhere public.

---

## API

| Method | Path | Purpose |
|---|---|---|
| GET | `/api/v1/health` | Service and database status |
| GET | `/api/v1/tracks` | Active learning tracks |
| POST | `/api/v1/auth/register` | Create a learner account (201) |
| POST | `/api/v1/auth/login` | Sign in, returns user + token pair |
| POST | `/api/v1/auth/refresh` | Exchange a refresh token |
| POST | `/api/v1/auth/logout` | Sign out (204) |
| GET | `/api/v1/users/me` | Current account (bearer token required) |

Errors come back as `{"error": {"code", "message", "details?"}}`.

---

## Database

36 tables in one Alembic revision (`initial_schema`). The main groups:

- **Identity**: `users`, `roles`, `user_roles`, `cohorts`, `enrollments`.
- **Learning**: `tracks → months → weeks → modules → lessons → lesson_sections`, plus `activities`, `questions`, `question_options`, `exercise_tests`.
- **Progress**: `lesson_progress`, `lesson_completions` (unique per user and lesson), `activity_attempts`, `attempt_answers`.
- **Gamification**: `xp_transactions` (append only, unique per user/reason/source), `user_levels`, `streaks`, `learning_days`, `achievements`, `user_achievements`, `quests`, `quest_progress`.
- **Assessment and projects**: `assessments`, `projects`, `submissions`, `submission_files`, `reviews`.
- **Completion**: `certificates`, `certificate_requirements`, `notifications`, `platform_settings`.

Duplicate XP is blocked by a unique constraint in the database, so the API cannot award the same XP twice.

---

## Tests

```powershell
cd backend
.\.venv\Scripts\python.exe -m pytest
```

The suite covers health, registration, duplicate email, weak password, password hashing, login success and failure, inactive accounts, token guards, refresh token misuse and role guards. It runs against `dilp_test` and recreates its own schema, so the development database is left alone.

---

## Deploying on Render

Three resources: a Postgres database, a Python web service for the API, and a static site for the React build. The backend serves `/api/v1/*`, `/docs` and `/openapi.json`. The frontend is static files and reaches the backend through `VITE_API_BASE_URL`.

`render.yaml` describes all three, so **New → Blueprint → pick this repo** creates them together. Doing it by hand:

### 1. Database

1. **New → Postgres**, free plan, name `dilp-db`.
2. When it is ready, copy the **Internal Database URL** (keep the same region as the backend). It looks like `postgresql://dilp:...@dpg-xxxxxxxx-a.oregon-postgres.render.com/dilp`.
3. Paste it into `DATABASE_URL` on the backend service. The app adds the `pg8000` driver, enables TLS for non-local hosts and removes parameters the driver does not accept, so the string can be used as it is.

### 2. Backend web service

1. **New → Web Service**, connect the repo.
2. Language **Python 3**, **Root Directory** `backend`, **Build Command** `pip install -r requirements.txt`, **Start Command** `alembic upgrade head && python -m app.db.seed && uvicorn app.main:app --host 0.0.0.0 --port $PORT`.
3. Environment variables:
   - `DATABASE_URL` from step 1
   - `SECRET_KEY` a long random string
   - `ENVIRONMENT` set to `production`
   - `CORS_ORIGINS` set to `["https://your-frontend.onrender.com"]` (this is JSON, the quotes matter)
   - `OPENAI_API_KEY`, optional, turns on the AI tutor
4. Health check path `/api/v1/health`.
5. Deploy. Startup runs the migrations and the seed before serving.
6. Check `https://your-backend.onrender.com/docs` and `/api/v1/health`, which should report `"database": "ok"`.

### 3. Frontend static site

1. **New → Static Site**, same repo.
2. **Root Directory** `frontend`, **Build Command** `npm install && npm run build`, **Publish Directory** `dist`.
3. Environment variable `VITE_API_BASE_URL` set to `https://your-backend.onrender.com`. It is compiled into the bundle, so set it before building. If it is missing, the app falls back to `https://dilp-api.onrender.com` when it is served from an `onrender.com` host.
4. Redirect/rewrite `/*` to `/index.html` with action **Rewrite**, otherwise opening `/login` directly gives a 404.
5. Deploy and open the site. The app loads and calls the backend cross origin, which is what `CORS_ORIGINS` is for.

### 4. Check that it works

```
backend\.venv\Scripts\python.exe scripts\verify_deploy.py https://your-backend.onrender.com
```

It checks the API root, `/docs`, database health, the seeded tracks and a demo login, and says what failed. Add `--frontend https://your-frontend.onrender.com` to check the static site as well.

### One service instead

The `Dockerfile` builds the frontend and serves it from FastAPI on one URL, so there is no CORS and no `VITE_API_BASE_URL`. Any Docker host works:

```
docker build -t dilp .
docker run -p 8000:8000 -e DATABASE_URL=... -e SECRET_KEY=... dilp
```

---

## Brand assets

The two files at the repo root are kept as they were supplied. The web versions in `frontend/public/brand/` are produced by:

```powershell
backend\.venv\Scripts\python.exe scripts\derive_brand_assets.py
```

- `dilp-mark.png` transparent wordmark
- `dilp-tile.png` and `favicon-192.png` square logo tile
- `cedars-logo.png` transparent Cedars lock-up

Colours are in `frontend/src/styles/tokens.css`. `--dilp-blue` is `#0650E7`, taken from the logo.

---

## Roadmap

| Phase | Scope | Status |
|---|---|---|
| 1 | Repo, FastAPI, PostgreSQL, Alembic, auth, RBAC, models, seed, React scaffold | Done |
| 2 | Dashboard, sidebar, learning path, node states | Done |
| 3 | Learning centre and knowledge checks | Done |
| 4 | Practice centre (7 exercise types, Pyodide) | Done |
| 5 | Gamification (XP, streaks, achievements, quests, leaderboards) | Done |
| 6 | Weekly assessments, boss levels, submissions, reviews | Done |
| 7 | Facilitator and admin dashboards, certificates | Done |
| 8 | Tests, security review, deployment | In progress |

---

## Common problems

| Symptom | Cause | Fix |
|---|---|---|
| `no pq wrapper available` | psycopg's DLL is blocked by Application Control | Keep the `pg8000` URLs, do not switch back to psycopg on this machine |
| `psql: command not found` | PostgreSQL `bin` is not on PATH | Use the full path, or add `C:\Program Files\PostgreSQL\18\bin` |
| `roles_not_seeded` on register | Database migrated but not seeded | Run `.\.venv\Scripts\python.exe -m app.db.seed` |
| `bun: command not found` | Bun is not on PATH in a plain shell | Use the bundled path, or install Node LTS with `winget install OpenJS.NodeJS.LTS` |
| 401 on every request | Missing or expired access token | Sign in again, access tokens last 60 minutes |
| Frontend shows "API unreachable" | Backend is not running | Start uvicorn on port 8000 |
