"""Project Workspace routes."""

from __future__ import annotations

from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.db.session import get_db
from app.models.user import User
from app.schemas.learning import ProjectRead, SubmissionRead, SubmissionRequest
from app.services import project_service, staff_service

router = APIRouter(prefix="/projects", tags=["projects"])


@router.get("", response_model=list[ProjectRead], summary="Project briefs for your track")
def read_projects(
    user: User = Depends(get_current_user), db: Session = Depends(get_db)
) -> list[ProjectRead]:
    return project_service.list_projects(db, user)


@router.post(
    "/{project_id}/submissions",
    response_model=SubmissionRead,
    status_code=status.HTTP_201_CREATED,
    summary="Submit a project",
)
def submit_project(
    project_id: int,
    payload: SubmissionRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> SubmissionRead:
    submission = project_service.submit_project(db, user, project_id, payload)
    return staff_service._submission_row(db, submission)  # noqa: SLF001 - shared serialiser
