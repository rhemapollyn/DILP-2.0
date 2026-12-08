"""FastAPI application entry point."""

from __future__ import annotations

import logging
import os
from pathlib import Path

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from starlette.exceptions import HTTPException
from starlette.staticfiles import StaticFiles

from app.api.v1.router import api_router
from app.core.config import settings
from app.core.errors import register_exception_handlers

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s %(levelname)s %(name)s %(message)s",
)

DESCRIPTION = """
Backend for the **DILP Gamified Learning Platform** — a proposed digital
learning platform inspired by the Digital Innovation and Leadership Program
(DILP) of Cedars Productivity Centre.

This API is not an official DILP product. Curriculum content is sample
material until official materials are supplied.
"""


# The built React app (frontend/dist) is served by this same process, so a
# single deployment URL shows the site and the API together. Set
# FRONTEND_DIST to override the location (e.g. inside a Docker image).
FRONTEND_DIST = Path(
    os.environ.get("FRONTEND_DIST")
    or (Path(__file__).resolve().parents[2] / "frontend" / "dist")
)


class SPAStaticFiles(StaticFiles):
    """Serve the built SPA, falling back to index.html for client-side routes."""

    async def get_response(self, path: str, scope):
        try:
            return await super().get_response(path, scope)
        except HTTPException as exc:
            # Unknown path without a file extension is a React route (/login,
            # /dashboard/...), so hand it to the app. Missing assets stay 404.
            if exc.status_code == 404 and "." not in Path(path).name:
                return await super().get_response("index.html", scope)
            raise


def create_app() -> FastAPI:
    app = FastAPI(
        title=settings.app_name,
        version=settings.app_version,
        description=DESCRIPTION,
        docs_url="/docs",
        redoc_url="/redoc",
        openapi_url="/openapi.json",
    )

    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origins,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    register_exception_handlers(app)
    app.include_router(api_router, prefix=settings.api_v1_prefix)

    if not FRONTEND_DIST.is_dir():
        # No built frontend available: keep the root as an API index.
        @app.get("/", include_in_schema=False)
        def root() -> dict:
            return {
                "name": settings.app_name,
                "version": settings.app_version,
                "docs": "/docs",
                "api": settings.api_v1_prefix,
            }
    else:
        # Mounted last so /api and /docs keep priority over the static files.
        app.mount("/", SPAStaticFiles(directory=FRONTEND_DIST, html=True), name="spa")
        logging.getLogger(__name__).info("Serving frontend from %s", FRONTEND_DIST)

    return app


app = create_app()
