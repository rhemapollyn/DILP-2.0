"""Project Workspace: boss-level briefs, submissions and facilitator reviews."""

from __future__ import annotations

from datetime import UTC, datetime

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.core.errors import ConflictError, NotFoundError, ValidationFailedError
from app.models.assessment import (
    DECISION_PASS,
    SUBMISSION_PASSED,
    SUBMISSION_RESUBMIT,
    Project,
    Review,
    Submission,
)
from app.models.curriculum import Lesson, Module, Month, Week
from app.models.system import Notification
from app.models.user import User
from app.schemas.learning import ProjectRead, SubmissionRequest
from app.services import gamification_service


def _iso(value: datetime | None) -> str | None:
    return value.isoformat() if value else None


def _latest_submission(db: Session, user: User, project: Project) -> Submission | None:
    return db.scalar(
        select(Submission)
        .where(Submission.user_id == user.id, Submission.project_id == project.id)
        .order_by(Submission.attempt_no.desc())
    )


def _latest_review(db: Session, submission: Submission | None) -> Review | None:
    if submission is None:
        return None
    return db.scalar(
        select(Review).where(Review.submission_id == submission.id).order_by(Review.id.desc())
    )


def list_projects(db: Session, user: User) -> list[ProjectRead]:
    if user.selected_track_id is None:
        return []

    rows = db.execute(
        select(Project, Month)
        .join(Month, Month.id == Project.month_id)
        .where(Month.track_id == user.selected_track_id, Project.is_published.is_(True))
        .order_by(Month.position)
    ).all()

    projects: list[ProjectRead] = []
    for project, month in rows:
        submission = _latest_submission(db, user, project)
        review = _latest_review(db, submission)
        projects.append(
            ProjectRead(
                id=project.id,
                month_title=month.title,
                month_position=month.position,
                title=project.title,
                summary=project.summary,
                brief=project.brief,
                requirements=list(project.requirements or []),
                objectives=list(project.objectives or []),
                rubric=list(project.rubric or []),
                deadline=_iso(project.deadline),
                presentation_on=_iso(project.presentation_on),
                xp_reward=project.xp_reward,
                submission_status=submission.status if submission else None,
                submission_id=submission.id if submission else None,
                submitted_at=_iso(submission.submitted_at) if submission else None,
                score=review.total_score if review else None,
                feedback=review.feedback if review else None,
            )
        )
    return projects


def submit_project(db: Session, user: User, project_id: int, payload: SubmissionRequest) -> Submission:
    project = db.get(Project, project_id)
    if project is None or not project.is_published:
        raise NotFoundError("That project does not exist.", code="project_not_found")

    month = db.get(Month, project.month_id)
    if month is None or month.track_id != user.selected_track_id:
        from app.core.errors import ForbiddenError

        raise ForbiddenError("That project belongs to a different track.", code="wrong_track")

    if not (payload.github_url or payload.description):
        raise ValidationFailedError(
            "Add a repository link or a short project description.", code="submission_empty"
        )

    attempts = int(
        db.scalar(
            select(func.count())
            .select_from(Submission)
            .where(Submission.user_id == user.id, Submission.project_id == project.id)
        )
        or 0
    )
    if project.max_attempts and attempts >= project.max_attempts:
        raise ConflictError("You have used every submission attempt.", code="attempts_exhausted")

    latest = _latest_submission(db, user, project)
    if latest is not None and latest.status == SUBMISSION_PASSED:
        raise ConflictError("This project has already been passed.", code="already_passed")

    submission = Submission(
        user_id=user.id,
        project_id=project.id,
        attempt_no=attempts + 1,
        github_url=payload.github_url,
        live_url=payload.live_url,
        description=payload.description,
        status="submitted",
        submitted_at=datetime.now(UTC),
    )
    db.add(submission)
    db.flush()

    gamification_service.unlock_manual(db, user, "first_project")
    db.add(
        Notification(
            user_id=user.id,
            title=f"Submission received · {project.title}",
            body="Your facilitator will review it and leave feedback.",
            kind="project",
            link="/projects",
        )
    )
    db.commit()
    db.refresh(submission)
    return submission


def project_progress(db: Session, user: User) -> list[dict]:
    projects = list_projects(db, user)
    return [
        {
            "id": project.id,
            "title": project.title,
            "month_title": project.month_title,
            "status": project.submission_status or "not_started",
            "score": project.score,
        }
        for project in projects
    ]
