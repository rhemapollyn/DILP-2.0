# Single-image deployment for the DILP platform.
#
# Stage 1 builds the React frontend; stage 2 installs the Python backend and
# copies the built site into it. FastAPI serves both, so one URL shows the app
# and /api/v1/* serves the API.
#
# Build:  docker build -t dilp .
# Run:    docker run -p 8000:8000 -e DATABASE_URL=... -e SECRET_KEY=... dilp

FROM node:20-alpine AS web
WORKDIR /app/frontend
COPY frontend/package.json ./
RUN npm install --no-audit --no-fund
COPY frontend/ ./
# Empty API base keeps requests same-origin (the backend serves the frontend).
ENV VITE_API_BASE_URL=""
RUN npm run build


FROM python:3.12-slim AS api
ENV PYTHONUNBUFFERED=1 \
    PYTHONDONTWRITEBYTECODE=1 \
    PORT=8000

WORKDIR /app
COPY backend/requirements.txt ./backend/requirements.txt
RUN pip install --no-cache-dir -r backend/requirements.txt

COPY backend/ ./backend/
COPY --from=web /app/frontend/dist ./frontend/dist

ENV FRONTEND_DIST=/app/frontend/dist
WORKDIR /app/backend

# Migrate and seed before serving (both are idempotent).
CMD alembic upgrade head && python -m app.db.seed && uvicorn app.main:app --host 0.0.0.0 --port ${PORT}
