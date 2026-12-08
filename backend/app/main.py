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
Backend for the DILP Gamified Learning Platform, a student project based on the
Digital Innovation and Leadership Program of Cedars Productivity Centre.

Not an official DILP product. Curriculum content is sample material.
"""


# Serves frontend/dist when it has been built, so one process can host the app
# and the API. FRONTEND_DIST overrides the path (used inside the Docker image).
FRONTEND_DIST = Path(
    os.environ.get("FRONTEND_DIST")
    or (Path(__file__).resolve().parents[2] / "frontend" / "dist")
)


class SPAStaticFiles(StaticFiles):
    """Static files, with unknown routes falling back to index.html."""

    async def get_response(self, path: str, scope):
        try:
            return await super().get_response(path, scope)
        except HTTPException as exc:
            # No extension means it is a React route (/login, /dashboard), so
            # give it the app. Missing assets still 404.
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
        # Nothing built yet, so the root just lists the API.
        @app.get("/", include_in_schema=False)
        def root() -> dict:
            return {
                "name": settings.app_name,
                "version": settings.app_version,
                "docs": "/docs",
                "api": settings.api_v1_prefix,
            }
    else:
        # Mounted last so /api and /docs are matched first.
        app.mount("/", SPAStaticFiles(directory=FRONTEND_DIST, html=True), name="spa")
        logging.getLogger(__name__).info("Serving frontend from %s", FRONTEND_DIST)

    return app


app = create_app()
