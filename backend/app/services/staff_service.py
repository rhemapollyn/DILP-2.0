"""Facilitator and administrator services.

Staff routes are guarded with ``require_roles``; these functions assume the
caller has already been authorised and focus on the data rules.
"""

from __future__ import annotations

from datetime import UTC, datetime

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.core.errors import ConflictError, NotFoundError, ValidationFailedError
from app.models.assessment import (
    DECISION_PASS,
    DECISION_REJECT,
    SUBMISSION_PASSED,
    SUBMISSION_REJECTED,
    SUBMISSION_RESUBMIT,
    Project,
    Review,
    Submission,
)
from app.models.certificate import Certificate
from app.models.cohort import Cohort
from app.models.curriculum import Activity, Lesson, Module, Month, Track, Week
from app.models.gamification import Streak, UserAchievement, UserLevel
from app.models.progress import LessonCompletion
from app.models.system import PlatformSetting
from app.models.user import ROLE_ADMIN, ROLE_FACILITATOR, ROLE_LEARNER, Role, User
from app.schemas.learning import (
    AdminOverview,
    AdminUserRow,
    LearnerRow,
    ReviewRequest,
    ReviewResult,
    SubmissionRead,
)
from app.services import gamification_service


def _learner_rows(db: Session, learners: list[User]) -> list[LearnerRow]:
    rows: list[LearnerRow] = []
    for learner in learners:
        level = db.get(UserLevel, learner.id)
        streak = db.get(Streak, learner.id)
        lessons = int(
            db.scalar(
                select(func.count())
                .select_from(LessonCompletion)
                .where(LessonCompletion.user_id == learner.id)
            )
            or 0
        )
        track = db.get(Track, learner.selected_track_id) if learner.selected_track_id else None
        rows.append(
            LearnerRow(
                id=learner.id,
                full_name=learner.full_name,
                email=learner.email,
                track_name=track.name if track else None,
                total_xp=level.total_xp if level else 0,
                level=level.level if level else 1,
                lessons_completed=lessons,
                streak=streak.current_streak if streak else 0,
                last_learning_date=streak.last_learning_date.isoformat()
                if streak and streak.last_learning_date
                else None,
                is_active=learner.is_active,
            )
        )
    return sorted(rows, key=lambda row: row.total_xp, reverse=True)


def list_learners(db: Session, search: str | None = None, limit: int = 100) -> list[LearnerRow]:
    learner_role = db.scalar(select(Role).where(Role.key == ROLE_LEARNER))
    if learner_role is None:
        return []
    statement = (
        select(User)
        .join(User.roles)
        .where(Role.key == ROLE_LEARNER)
        .order_by(User.full_name)
        .limit(limit)
    )
    if search:
        pattern = f"%{search.strip().lower()}%"
        statement = statement.where(
            func.lower(User.full_name).like(pattern) | func.lower(User.email).like(pattern)
        )
    return _learner_rows(db, list(db.scalars(statement).unique().all()))


def _submission_row(db: Session, submission: Submission) -> SubmissionRead:
    project = db.get(Project, submission.project_id)
    learner = db.get(User, submission.user_id)
    review = db.scalar(
        select(Review).where(Review.submission_id == submission.id).order_by(Review.id.desc())
    )
    return SubmissionRead(
        id=submission.id,
        project_id=submission.project_id,
        project_title=project.title if project else "Project",
        learner_name=learner.full_name if learner else "Learner",
        learner_email=learner.email if learner else "",
        attempt_no=submission.attempt_no,
        github_url=submission.github_url,
        live_url=submission.live_url,
        description=submission.description,
        status=submission.status,
        submitted_at=submission.submitted_at.isoformat(),
        score=review.total_score if review else None,
        decision=review.decision if review else None,
        feedback=review.feedback if review else None,
        reviewed_at=review.reviewed_at.isoformat() if review else None,
    )


def list_submissions(db: Session, status: str | None = None, limit: int = 100) -> list[SubmissionRead]:
    statement = select(Submission).order_by(Submission.submitted_at.desc()).limit(limit)
    if status:
        statement = statement.where(Submission.status == status)
    return [_submission_row(db, row) for row in db.scalars(statement).all()]


def review_submission(
    db: Session, reviewer: User, submission_id: int, payload: ReviewRequest
) -> ReviewResult:
    submission = db.get(Submission, submission_id)
    if submission is None:
        raise NotFoundError("That submission does not exist.", code="submission_not_found")

    project = db.get(Project, submission.project_id)
    learner = db.get(User, submission.user_id)
    if project is None or learner is None:
        raise ValidationFailedError("That submission is incomplete.", code="submission_orphaned")

    if payload.decision == DECISION_PASS and payload.total_score < (project.pass_score or 70):
        raise ValidationFailedError(
            f"A passing score is {project.pass_score:.0f}% or higher.",
            code="score_below_pass",
        )

    status = {
        DECISION_PASS: SUBMISSION_PASSED,
        DECISION_REJECT: SUBMISSION_REJECTED,
    }.get(payload.decision, SUBMISSION_RESUBMIT)

    review = Review(
        submission_id=submission.id,
        reviewer_id=reviewer.id,
        rubric_scores=payload.rubric_scores,
        total_score=payload.total_score,
        decision=payload.decision,
        feedback=payload.feedback,
        reviewed_at=datetime.now(UTC),
    )
    db.add(review)
    submission.status = status

    xp_awarded = 0
    if payload.decision == DECISION_PASS:
        passed_before = db.scalar(
            select(func.count())
            .select_from(Submission)
            .where(
                Submission.user_id == learner.id,
                Submission.project_id == project.id,
                Submission.status == SUBMISSION_PASSED,
                Submission.id != submission.id,
            )
        )
        if not passed_before and gamification_service.award_xp(
            db,
            learner.id,
            project.xp_reward,
            "project_reviewed",
            "submission",
            submission.id,
            project.title,
        ):
            xp_awarded = project.xp_reward
        gamification_service.refresh_level(db, learner.id)
        gamification_service.unlock_manual(db, learner, "first_project")
        gamification_service.unlock_manual(db, learner, "first_boss")

    from app.models.system import Notification

    body = f"Score {payload.total_score:.0f}%. " + payload.feedback[:400]
    db.add(
        Notification(
            user_id=learner.id,
            title=f"Project {status.replace('_', ' ')} · {project.title}",
            body=body,
            kind="review",
            link="/projects",
        )
    )
    db.commit()

    return ReviewResult(
        submission_id=submission.id,
        status=status,
        xp_awarded=xp_awarded,
        learner_notified=True,
    )


def admin_overview(db: Session) -> AdminOverview:
    total_users = int(db.scalar(select(func.count()).select_from(User)) or 0)
    total_learners = int(
        db.scalar(
            select(func.count(func.distinct(User.id))).select_from(User).join(User.roles).where(Role.key == ROLE_LEARNER)
        )
        or 0
    )
    total_facilitators = int(
        db.scalar(
            select(func.count(func.distinct(User.id)))
            .select_from(User)
            .join(User.roles)
            .where(Role.key == ROLE_FACILITATOR)
        )
        or 0
    )
    total_lessons = int(db.scalar(select(func.count()).select_from(Lesson)) or 0)
    pending = int(
        db.scalar(
            select(func.count()).select_from(Submission).where(Submission.status == "submitted")
        )
        or 0
    )
    certificates = int(db.scalar(select(func.count()).select_from(Certificate)) or 0)
    completions = int(db.scalar(select(func.count()).select_from(LessonCompletion)) or 0)
    platform_xp = int(
        db.scalar(select(func.coalesce(func.sum(UserLevel.total_xp), 0))) or 0
    )

    track_rows = db.execute(
        select(Track.name, func.count(User.id))
        .join(User, User.selected_track_id == Track.id)
        .group_by(Track.name)
        .order_by(func.count(User.id).desc())
    ).all()

    recent = db.scalars(select(User).order_by(User.created_at.desc()).limit(6)).all()
    settings = db.scalars(select(PlatformSetting).order_by(PlatformSetting.key)).all()

    return AdminOverview(
        totals={
            "users": total_users,
            "learners": total_learners,
            "facilitators": total_facilitators,
            "lessons": total_lessons,
            "cohorts": int(db.scalar(select(func.count()).select_from(Cohort)) or 0),
            "certificates": certificates,
            "lesson_completions": completions,
            "achievements_awarded": int(
                db.scalar(select(func.count()).select_from(UserAchievement)) or 0
            ),
        },
        xp_earned_platform=platform_xp,
        track_distribution=[
            {"name": name, "learners": learners} for name, learners in track_rows
        ],
        recent_learners=_learner_rows(db, list(recent)),
        pending_reviews=pending,
        settings=[
            {"key": setting.key, "value": setting.value, "description": setting.description}
            for setting in settings
        ],
    )


def admin_users(db: Session, search: str | None = None, limit: int = 200) -> list[AdminUserRow]:
    statement = select(User).order_by(User.created_at.desc()).limit(limit)
    if search:
        pattern = f"%{search.strip().lower()}%"
        statement = select(User).where(
            func.lower(User.full_name).like(pattern) | func.lower(User.email).like(pattern)
        ).order_by(User.created_at.desc()).limit(limit)

    rows: list[AdminUserRow] = []
    for user in db.scalars(statement).all():
        level = db.get(UserLevel, user.id)
        track = db.get(Track, user.selected_track_id) if user.selected_track_id else None
        rows.append(
            AdminUserRow(
                id=user.id,
                full_name=user.full_name,
                email=user.email,
                roles=sorted(user.role_keys),
                track_name=track.name if track else None,
                total_xp=level.total_xp if level else 0,
                is_active=user.is_active,
                created_at=user.created_at.isoformat(),
            )
        )
    return rows


def update_user(db: Session, actor: User, user_id: int, is_active: bool | None, roles: list[str] | None) -> AdminUserRow:
    if actor.id == user_id and is_active is False:
        raise ConflictError("You cannot deactivate your own account.", code="self_deactivation")

    user = db.get(User, user_id)
    if user is None:
        raise NotFoundError("That account does not exist.", code="user_not_found")

    if is_active is not None:
        user.is_active = is_active

    if roles is not None:
        valid = set(db.scalars(select(Role.key)).all())
        unknown = [role for role in roles if role not in valid]
        if unknown:
            raise ValidationFailedError(
                f"Unknown role(s): {', '.join(unknown)}", code="invalid_roles"
            )
        if not roles:
            raise ValidationFailedError("An account needs at least one role.", code="roles_empty")
        user.roles = list(db.scalars(select(Role).where(Role.key.in_(roles))).all())

    db.commit()
    db.refresh(user)
    level = db.get(UserLevel, user.id)
    track = db.get(Track, user.selected_track_id) if user.selected_track_id else None
    return AdminUserRow(
        id=user.id,
        full_name=user.full_name,
        email=user.email,
        roles=sorted(user.role_keys),
        track_name=track.name if track else None,
        total_xp=level.total_xp if level else 0,
        is_active=user.is_active,
        created_at=user.created_at.isoformat(),
    )
