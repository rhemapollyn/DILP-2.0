"""Health check and learning-track discovery used by the frontend shell."""

from __future__ import annotations

from fastapi import APIRouter, Depends
from sqlalchemy import select, text
from sqlalchemy.orm import Session

from app.core.config import settings
from app.db.session import get_db
from app.models.curriculum import Track

router = APIRouter(tags=["meta"])


@router.get("/health", summary="Service and database health")
def health(db: Session = Depends(get_db)) -> dict:
    try:
        db.execute(text("SELECT 1"))
        database = "ok"
    except Exception:  # pragma: no cover - reported, never raised
        database = "unavailable"
    return {
        "status": "ok" if database == "ok" else "degraded",
        "app": settings.app_name,
        "version": settings.app_version,
        "environment": settings.environment,
        "database": database,
    }


@router.get("/tracks", summary="Active learning tracks")
def list_tracks(db: Session = Depends(get_db)) -> list[dict]:
    tracks = db.scalars(
        select(Track).where(Track.is_active.is_(True)).order_by(Track.position, Track.id)
    ).all()
    return [
        {
            "id": t.id,
            "slug": t.slug,
            "name": t.name,
            "tagline": t.tagline,
            "description": t.description,
            "icon": t.icon,
            "accent_color": t.accent_color,
            "is_primary": t.is_primary,
            "is_sample": t.is_sample,
        }
        for t in tracks
    ]
