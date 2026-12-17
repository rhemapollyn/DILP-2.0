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

## Deploying

The frontend and the backend are hosted separately.

- **Frontend**: Vercel, from its own repo (`DILP-2.0-frontend`), built from the `frontend/` folder.
- **Backend**: Render, from this repo, built from the `backend/` folder.

`vercel.json` is in `frontend/`, and `render.yaml` describes the database and the API. The frontend calls the API through `VITE_API_BASE_URL`, so the backend must allow the Vercel address in `CORS_ORIGINS`.

### 1. Frontend on Vercel

The `frontend/` folder works as a repo on its own. The local branch `frontend-standalone` contains only that folder:

1. Create an empty repo on GitHub, `DILP-2.0-frontend`.
2. Push the branch to it:
   ```
   git push https://github.com/rhemapollyn/DILP-2.0-frontend.git frontend-standalone:main
   ```
3. On vercel.com: **Add New → Project**, pick the new repo.
4. Framework preset **Vite**. Build command `npm run build`. Output directory `dist`. Root directory is the repo root.
5. Add environment variables:
   - `VITE_API_BASE_URL` = `https://dilp-api.onrender.com`
   - `VITE_GOOGLE_CLIENT_ID` = your Google OAuth client ID
   - `VITE_ADMIN_EMAIL`, `VITE_ADMIN_PASSWORD` if the admin area needs them
6. Deploy. `vercel.json` already rewrites every route to `index.html`, so opening `/login` directly works.
7. Add the Vercel address to Google Cloud console → OAuth client → Authorized JavaScript origins.
8. After any change in `frontend/`, rebuild the branch with `git subtree split --prefix=frontend -b frontend-standalone` and push again.

### 2. Backend on Render

1. **New → Postgres**, free plan, name `dilp-db`. Copy the Internal Database URL.
2. **New → Web Service**, connect this repo. **Root Directory** `backend`, **Build Command** `pip install -r requirements.txt`, **Start Command** `alembic upgrade head && python -m app.db.seed && uvicorn app.main:app --host 0.0.0.0 --port $PORT`.
3. Environment variables:
   - `DATABASE_URL` from step 1
   - `SECRET_KEY` a long random string
   - `ENVIRONMENT` `production`
   - `CORS_ORIGINS` = `["https://your-site.vercel.app"]` (JSON; the quotes matter)
   - `FRONTEND_URL` = `https://your-site.vercel.app`
   - `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` for Google sign-in
   - `SMTP_USERNAME`, `SMTP_PASSWORD`, `EMAIL_FROM` for password reset email
   - `OPENAI_API_KEY`, optional, turns on the AI tutor
4. Health check path `/api/v1/health`.
5. Deploy. Startup runs the migrations and the seed before serving.

The same variables work in `render.yaml`: **New → Blueprint → pick this repo** creates the database and the API, and asks for the values marked `sync: false`.

### 3. Check that it works

```
backend\.venv\Scripts\python.exe scripts\verify_deploy.py https://your-backend.onrender.com
```

It checks the API root, `/docs`, database health, the seeded tracks and a demo login, and says what failed.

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
