# DILP Learning Platform

A **proposed** gamified digital learning platform inspired by the **Digital Innovation and Leadership Program (DILP)** of **Cedars Productivity Centre**.

> This is not an official DILP product and is not endorsed by Cedars Productivity Centre. Curriculum content in this repository is clearly labelled **sample** material and is not the confirmed DILP curriculum.

The goal is to demonstrate how DILP's physically delivered digital-skills training can become an accessible online learning experience: structured tracks, real lessons, practice, assessments, projects, gamified progression and certificates.

---

## Stack

| Layer | Technology |
|---|---|
| Frontend | React 18, TypeScript, Vite, Framer Motion, Lucide React |
| Backend | Python 3.13, FastAPI, Pydantic v2, SQLAlchemy 2 |
| Database | PostgreSQL 18 |
| Migrations | Alembic |
| Auth | Argon2id password hashing, JWT access + refresh tokens, role-based access control |

**Database driver note:** the project uses `pg8000` (pure Python) rather than `psycopg`.
On this machine Windows Application Control blocks psycopg's compiled DLL, and the
pure-Python fallback cannot locate `libpq`. `pg8000` needs neither, so the stack runs
without PATH tweaks or extra installs.

---

## Repository layout

```
DILP 2.0/
├── DILP.jpeg  cedars.jpeg  reference.png   # supplied brand assets (originals, untouched)
├── backend/
│   ├── app/
│   │   ├── main.py              # FastAPI app factory
│   │   ├── core/                # config, security, error handling
│   │   ├── db/                  # session, declarative base, seed script
│   │   ├── models/              # SQLAlchemy models (35 tables)
│   │   ├── schemas/             # Pydantic request/response models
│   │   ├── api/v1/              # routers
│   │   ├── services/            # business logic
│   │   └── repositories/        # query layer (grows per phase)
│   ├── alembic/                 # migrations
│   ├── tests/                   # pytest suite
│   └── requirements.txt
├── frontend/
│   ├── public/brand/            # derived logo assets (generated)
│   └── src/
│       ├── services/api.ts      # typed API client
│       ├── styles/              # tokens.css + global.css
│       └── App.tsx              # Phase 1 foundation screen
├── scripts/derive_brand_assets.py
└── docs/
```

---

## First-time setup (Windows PowerShell)

### 1. Database

PostgreSQL 18 runs as the `postgresql-x64-18` service. Create the two databases once:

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
Copy-Item .env.example .env      # only if .env is missing
.\.venv\Scripts\python.exe -m alembic upgrade head
.\.venv\Scripts\python.exe -m app.db.seed
.\.venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```

API: <http://127.0.0.1:8000> · Interactive docs: <http://127.0.0.1:8000/docs>

### 3. Frontend

```powershell
cd "C:\Users\LENOVO\Desktop\DILP 2.0\frontend"
bun install          # Node is not installed on this machine; Bun already is
bun run dev          # http://127.0.0.1:5173
```

Vite proxies `/api` to `http://127.0.0.1:8000`, so the frontend needs no CORS setup during development.

---

## Demo accounts (seeded, local only)

| Role | Email | Password |
|---|---|---|
| Administrator | `admin@dilp.local` | `DilpDemo123!` |
| Facilitator | `facilitator@dilp.local` | `DilpDemo123!` |
| Learner | `learner@dilp.local` | `DilpDemo123!` |

These are demonstration accounts with sample data. Change the database password and these
credentials before any deployment.

---

## API (Phase 1)

| Method | Path | Purpose |
|---|---|---|
| GET | `/api/v1/health` | Service and database status |
| GET | `/api/v1/tracks` | Active learning tracks |
| POST | `/api/v1/auth/register` | Create a learner account (201) |
| POST | `/api/v1/auth/login` | Sign in, returns user + token pair |
| POST | `/api/v1/auth/refresh` | Exchange a refresh token |
| POST | `/api/v1/auth/logout` | Sign out (204) |
| GET | `/api/v1/users/me` | Current account (bearer token required) |

Errors always return `{"error": {"code", "message", "details?"}}`.

---

## Database design (Phase 1)

36 tables, one Alembic revision (`initial_schema`). Key structures:

- **Identity** — `users`, `roles`, `user_roles`, `cohorts`, `enrollments`.
- **Learning engine** — `tracks → months → weeks → modules → lessons → lesson_sections`, with `activities` (knowledge check, practice, weekly assessment, boss level) and `questions`, `question_options`, `exercise_tests`.
- **Evidence** — `lesson_progress`, `lesson_completions` (unique per user+lesson), `activity_attempts`, `attempt_answers`.
- **Gamification** — `xp_transactions` (append-only, unique per user+reason+source), `user_levels`, `streaks`, `learning_days`, `achievements`, `user_achievements`, `quests`, `quest_progress`.
- **Assessment & projects** — `assessments`, `projects`, `submissions`, `submission_files`, `reviews`.
- **Completion** — `certificates`, `certificate_requirements`, `notifications`, `platform_settings`.

Duplicate XP is prevented by a database constraint, not by hoping the client behaves.

---

## Testing

```powershell
cd backend
.\.venv\Scripts\python.exe -m pytest
```

Expected: **13 passed**. The suite covers health, registration, duplicate email, weak
password, hashed storage, login success/failure, inactive accounts, token guards,
refresh-token misuse and role guards. Tests run against `dilp_test` and drop/recreate
their own schema, so the development database is never touched.

---

## Deployment on Render (backend and frontend as two services)

Three resources: a Postgres database, a Python web service for the API, and a
static site for the React build. The backend owns `/api/v1/*`, `/docs` and
`/openapi.json`; the frontend is plain static files and talks to the backend
through `VITE_API_BASE_URL`.

`render.yaml` describes all three, so **New → Blueprint → select this repo**
creates them in one go. The manual equivalent is below.

### 1. Database

1. Render dashboard → **New → Postgres**, free plan, name `dilp-db`.
2. After it is available, copy its **Internal Database URL** (same region as the
   backend). It looks like
   `postgresql://dilp:...@dpg-xxxxxxxx-a.oregon-postgres.render.com/dilp`.
3. Paste it as `DATABASE_URL` on the backend service. The app adds the `pg8000`
   driver, enables TLS for any non-local host and strips parameters the driver
   cannot accept, so no edits to the string are needed.

### 2. Backend service (API + Swagger)

1. **New → Web Service** → connect this repo.
2. Language **Python 3**, **Root Directory** `backend`,
   **Build Command** `pip install -r requirements.txt`,
   **Start Command**
   `alembic upgrade head && python -m app.db.seed && uvicorn app.main:app --host 0.0.0.0 --port $PORT`.
3. **Environment** variables:
   - `DATABASE_URL` — the database URL from step 1
   - `SECRET_KEY` — a long random string (or let the blueprint generate one)
   - `ENVIRONMENT` — `production`
   - `CORS_ORIGINS` — `["https://your-frontend.onrender.com"]`
   - `OPENAI_API_KEY` — optional, enables the AI tutor
4. **Health Check Path** `/api/v1/health`.
5. Deploy. Startup runs the migrations and the idempotent seed before serving.
6. Verify: `https://your-backend.onrender.com/docs` is the Swagger UI and
   `/api/v1/health` reports `"database": "ok"`.

### 3. Frontend static site

1. **New → Static Site** → same repo.
2. **Root Directory** `frontend`, **Build Command** `npm install && npm run build`,
   **Publish Directory** `dist`.
3. **Environment**: `VITE_API_BASE_URL` = `https://your-backend.onrender.com`.
   It is compiled into the bundle, so it must be set before the build.
4. **Redirects/Rewrites**: source `/*` → destination `/index.html`, action
   **Rewrite**. Without it, opening `/login` directly returns 404.
5. Deploy, then open the static site URL. The React app loads and calls the
   backend cross-origin (this is what `CORS_ORIGINS` covers).

### 4. Check the deployment

```
backend\.venv\Scripts\python.exe scripts\verify_deploy.py https://your-backend.onrender.com
```

It checks the API root, `/docs`, database health, the seeded tracks and a demo
login, and prints what is wrong when a step fails. Add `--frontend
https://your-frontend.onrender.com` to check the static site too.

### One-service alternative

`Dockerfile` builds the frontend and serves it from FastAPI on a single URL
(no CORS, no `VITE_API_BASE_URL`). Any Docker host works:
`docker build -t dilp .` then
`docker run -p 8000:8000 -e DATABASE_URL=... -e SECRET_KEY=... dilp`.

---

## Brand assets

The three supplied files at the repository root are never modified. Web-ready
derivatives are generated into `frontend/public/brand/`:

```powershell
backend\.venv\Scripts\python.exe scripts\derive_brand_assets.py
```

- `dilp-mark.png` — transparent wordmark (background keyed from the flat logo blue)
- `dilp-tile.png` / `favicon-192.png` — square logo tile
- `cedars-logo.png` — transparent Cedars lock-up
- `reference.png` — design reference only; never served by the app

Colours live in `frontend/src/styles/tokens.css`. `--dilp-blue` is sampled from the
logo (`#0650E7`) rather than guessed.

---

## Phase status

| Phase | Scope | Status |
|---|---|---|
| 1 | Foundation: repo, FastAPI, PostgreSQL, Alembic, auth, RBAC, models, seed, React scaffold | **Complete** |
| 2 | Dashboard, sidebar, learning path, node states | Next |
| 3 | Learning centre and knowledge checks | Planned |
| 4 | Practice centre (7 exercise types, Pyodide) | Planned |
| 5 | Gamification (XP, streaks, achievements, quests, leaderboards) | Planned |
| 6 | Weekly assessments, boss levels, submissions, reviews | Planned |
| 7 | Facilitator and admin dashboards, certificates | Planned |
| 8 | Test coverage, security review, deployment prep | Planned |

---

## Troubleshooting

| Symptom | Cause | Fix |
|---|---|---|
| `no pq wrapper available` | psycopg's DLL blocked by Application Control | Use the `pg8000` URLs already configured; do not switch back to psycopg on this machine |
| `psql: command not found` | PostgreSQL `bin` not on PATH | Use the full path, or add `C:\Program Files\PostgreSQL\18\bin` |
| `roles_not_seeded` on register | Database migrated but not seeded | Run `.\.venv\Scripts\python.exe -m app.db.seed` |
| `bun: command not found` in a plain shell | Bun is bundled with the desktop app | Use the bundled path, or install Node LTS with `winget install OpenJS.NodeJS.LTS` |
| 401 on every request | Missing/expired access token | Sign in again; access tokens last 60 minutes |
| Frontend shows "API unreachable" | Backend not running | Start uvicorn on port 8000 |
