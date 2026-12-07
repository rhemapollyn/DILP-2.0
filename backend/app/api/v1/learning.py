"""Learning Centre, Practice Centre, quest claiming and progress routes."""

from __future__ import annotations

from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.db.session import get_db
from app.models.user import User
from app.schemas.learning import (
    LessonCompletionResult,
    LessonDetail,
    PracticeDetail,
    PracticeSummary,
    ProgressRead,
    QuestClaimResult,
    RunRequest,
    RunResult,
    SubmitRequest,
    SubmitResult,
)
from app.services import gamification_service, learning_service, practice_service, progress_service

router = APIRouter(tags=["learning"])


@router.get("/lessons/{lesson_id}", response_model=LessonDetail, summary="A lesson with its sections")
def read_lesson(
    lesson_id: int,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> LessonDetail:
    return learning_service.get_lesson(db, user, lesson_id)


@router.put(
    "/lessons/{lesson_id}/sections/{section_id}",
    response_model=list[int],
    summary="Save reading progress for one section",
)
def save_section(
    lesson_id: int,
    section_id: int,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[int]:
    return learning_service.save_section(db, user, lesson_id, section_id)


@router.post(
    "/lessons/{lesson_id}/complete",
    response_model=LessonCompletionResult,
    summary="Complete a lesson (idempotent)",
)
def complete_lesson(
    lesson_id: int,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> LessonCompletionResult:
    return learning_service.complete_lesson(db, user, lesson_id)


@router.get("/practice", response_model=list[PracticeSummary], summary="Practice activities in your track")
def read_practice(
    user: User = Depends(get_current_user), db: Session = Depends(get_db)
) -> list[PracticeSummary]:
    return practice_service.list_practice(db, user)


@router.get("/practice/{activity_id}", response_model=PracticeDetail, summary="One practice activity")
def read_activity(
    activity_id: int,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> PracticeDetail:
    return practice_service.get_activity(db, user, activity_id)


@router.post(
    "/practice/{activity_id}/run",
    response_model=RunResult,
    summary="Run code against the exercise tests without submitting",
)
def run_activity(
    activity_id: int,
    payload: RunRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> RunResult:
    return practice_service.run(db, user, activity_id, payload.code)


@router.post(
    "/practice/{activity_id}/submit",
    response_model=SubmitResult,
    status_code=status.HTTP_201_CREATED,
    summary="Submit answers for grading",
)
def submit_activity(
    activity_id: int,
    payload: SubmitRequest,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> SubmitResult:
    return practice_service.submit(db, user, activity_id, payload.answers)


@router.post(
    "/quests/{code}/claim",
    response_model=QuestClaimResult,
    summary="Claim a completed daily quest",
)
def claim_quest(
    code: str,
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> QuestClaimResult:
    _, awarded = gamification_service.claim_quest(db, user, code)
    from app.models.gamification import UserLevel

    level = db.get(UserLevel, user.id)
    return QuestClaimResult(
        quest_code=code,
        claimed=True,
        xp_awarded=awarded,
        total_xp=level.total_xp if level else 0,
    )


@router.get("/progress", response_model=ProgressRead, summary="Charts, assessments and certificate progress")
def read_progress(
    user: User = Depends(get_current_user), db: Session = Depends(get_db)
) -> ProgressRead:
    return progress_service.build_progress(db, user)


@router.get("/notifications", summary="Recent notifications")
def read_notifications(
    limit: int = Query(default=20, ge=1, le=50),
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[dict]:
    from sqlalchemy import select

    from app.models.system import Notification

    rows = db.scalars(
        select(Notification)
        .where(Notification.user_id == user.id)
        .order_by(Notification.created_at.desc())
        .limit(limit)
    ).all()
    return [
        {
            "id": row.id,
            "title": row.title,
            "body": row.body,
            "kind": row.kind,
            "link": row.link,
            "created_at": row.created_at.isoformat(),
            "read": row.read_at is not None,
        }
        for row in rows
    ]
