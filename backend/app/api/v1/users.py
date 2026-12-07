"""Current user profile and track selection."""

from __future__ import annotations

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.db.session import get_db
from app.models.user import User
from app.schemas.auth import UserRead
from app.schemas.dashboard import TrackSelectionRequest
from app.services import auth_service

router = APIRouter(prefix="/users", tags=["users"])


@router.get("/me", response_model=UserRead, summary="The signed-in account")
def read_me(user: User = Depends(get_current_user)) -> UserRead:
    return UserRead.from_user(user)


@router.put("/me/track", response_model=UserRead, summary="Choose or change the learning track")
def choose_track(
    payload: TrackSelectionRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> UserRead:
    updated = auth_service.select_track(db, user, payload.track_slug)
    return UserRead.from_user(updated)
