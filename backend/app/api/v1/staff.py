"""Facilitator and administrator routes.

Every route here is protected by ``require_roles``: a learner token gets a 403
regardless of what the client sends.
"""

from __future__ import annotations

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.api.deps import require_roles
from app.db.session import get_db
from app.models.user import ROLE_ADMIN, ROLE_FACILITATOR, User
from app.schemas.learning import (
    AdminOverview,
    AdminUserRow,
    LearnerRow,
    ReviewRequest,
    ReviewResult,
    SubmissionRead,
    UserUpdateRequest,
)
from app.services import staff_service

facilitator_router = APIRouter(prefix="/facilitator", tags=["facilitator"])
admin_router = APIRouter(prefix="/admin", tags=["administrator"])

StaffUser = Depends(require_roles(ROLE_FACILITATOR, ROLE_ADMIN))
AdminUser = Depends(require_roles(ROLE_ADMIN))


@facilitator_router.get("/learners", response_model=list[LearnerRow], summary="Learners and their progress")
def read_learners(
    search: str | None = Query(default=None, max_length=120),
    _: User = StaffUser,
    db: Session = Depends(get_db),
) -> list[LearnerRow]:
    return staff_service.list_learners(db, search)


@facilitator_router.get("/submissions", response_model=list[SubmissionRead], summary="Submission queue")
def read_submissions(
    status_filter: str | None = Query(default=None, alias="status"),
    _: User = StaffUser,
    db: Session = Depends(get_db),
) -> list[SubmissionRead]:
    return staff_service.list_submissions(db, status_filter)


@facilitator_router.post(
    "/submissions/{submission_id}/review",
    response_model=ReviewResult,
    summary="Review a submission and release XP",
)
def review_submission(
    submission_id: int,
    payload: ReviewRequest,
    reviewer: User = StaffUser,
    db: Session = Depends(get_db),
) -> ReviewResult:
    return staff_service.review_submission(db, reviewer, submission_id, payload)


@admin_router.get("/overview", response_model=AdminOverview, summary="Platform analytics")
def read_overview(_: User = AdminUser, db: Session = Depends(get_db)) -> AdminOverview:
    return staff_service.admin_overview(db)


@admin_router.get("/users", response_model=list[AdminUserRow], summary="Manage accounts")
def read_users(
    search: str | None = Query(default=None, max_length=120),
    _: User = AdminUser,
    db: Session = Depends(get_db),
) -> list[AdminUserRow]:
    return staff_service.admin_users(db, search)


@admin_router.patch("/users/{user_id}", response_model=AdminUserRow, summary="Activate, deactivate or re-role an account")
def update_user(
    user_id: int,
    payload: UserUpdateRequest,
    actor: User = AdminUser,
    db: Session = Depends(get_db),
) -> AdminUserRow:
    return staff_service.update_user(db, actor, user_id, payload.is_active, payload.roles)
