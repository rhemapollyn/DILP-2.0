"""Learning Centre: lesson reading, section progress and completion.

A lesson can only be opened when it is the learner's current node (or already
complete), which keeps the sequential path honest on the server rather than
only in the interface. Completion is idempotent: the unique
``(user, lesson)`` row plus the XP ledger mean a repeated request awards nothing.
"""

from __future__ import annotations

from datetime import UTC, datetime

from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.errors import ForbiddenError, NotFoundError
from app.models.curriculum import Activity, Lesson, LessonSection, Question
from app.models.gamification import Streak, UserLevel, XpTransaction
from app.models.system import Notification
from app.models.progress import ActivityAttempt, LessonCompletion, LessonProgress
from app.models.user import User
from app.schemas.learning import (
    ActivitySummary,
    LessonCompletionResult,
    LessonDetail,
    SectionRead,
)
from app.services import gamification_service


def _total_xp(db: Session, user_id: int) -> int:
    return int(
        db.scalar(
            select(func.coalesce(func.sum(XpTransaction.amount), 0)).where(
                XpTransaction.user_id == user_id
            )
        )
        or 0
    )


def _activity_summaries(db: Session, user: User, lesson_id: int) -> list[ActivitySummary]:
    activities = db.scalars(
        select(Activity)
        .where(Activity.lesson_id == lesson_id, Activity.is_published.is_(True))
        .order_by(Activity.position, Activity.id)
    ).all()

    summaries: list[ActivitySummary] = []
    for activity in activities:
        question_count = int(
            db.scalar(
                select(func.count())
                .select_from(Question)
                .where(Question.activity_id == activity.id)
            )
            or 0
        )
        best = db.scalar(
            select(func.max(ActivityAttempt.score)).where(
                ActivityAttempt.user_id == user.id,
                ActivityAttempt.activity_id == activity.id,
                ActivityAttempt.passed.is_(True),
            )
        )
        passed = (
            db.scalar(
                select(ActivityAttempt.id).where(
                    ActivityAttempt.user_id == user.id,
                    ActivityAttempt.activity_id == activity.id,
                    ActivityAttempt.passed.is_(True),
                )
            )
            is not None
        )
        summaries.append(
            ActivitySummary(
                id=activity.id,
                kind=activity.kind,
                title=activity.title,
                description=activity.description,
                xp_value=activity.xp_value,
                question_count=question_count,
                passed=passed,
                best_score=best,
            )
        )
    return summaries


def get_lesson(db: Session, user: User, lesson_id: int) -> LessonDetail:
    lesson, month, week, module = gamification_service.lesson_context(db, user, lesson_id)
    state = gamification_service.lesson_state(db, user, lesson.id)

    completion = db.scalar(
        select(LessonCompletion).where(
            LessonCompletion.user_id == user.id, LessonCompletion.lesson_id == lesson.id
        )
    )

    sections = db.scalars(
        select(LessonSection)
        .where(LessonSection.lesson_id == lesson.id)
        .order_by(LessonSection.position)
    ).all()

    saved = set(
        db.scalars(
            select(LessonProgress.section_id).where(
                LessonProgress.user_id == user.id, LessonProgress.lesson_id == lesson.id
            )
        ).all()
    )

    ordered = gamification_service.ordered_track_lessons(db, month.track_id)
    index = next((i for i, item in enumerate(ordered) if item.id == lesson.id), None)
    prev_lesson = ordered[index - 1] if index not in (None, 0) else None
    next_lesson = ordered[index + 1] if index is not None and index + 1 < len(ordered) else None

    return LessonDetail(
        id=lesson.id,
        title=lesson.title,
        description=lesson.description,
        objectives=list(lesson.objectives or []),
        xp_value=lesson.xp_value,
        estimated_minutes=lesson.estimated_minutes,
        state=state,
        month_title=month.title,
        month_position=month.position,
        week_title=week.title,
        module_title=module.title,
        position=lesson.position,
        sections=[
            SectionRead(
                id=section.id,
                position=section.position,
                kind=section.kind,
                title=section.title,
                body=section.body or {},
            )
            for section in sections
        ],
        activities=_activity_summaries(db, user, lesson.id),
        completed=completion is not None,
        completed_at=completion.completed_at.isoformat() if completion else None,
        completed_sections=sorted(saved),
        prev_lesson_id=prev_lesson.id if prev_lesson else None,
        next_lesson_id=next_lesson.id if next_lesson else None,
        next_lesson_title=next_lesson.title if next_lesson else None,
    )


def save_section(db: Session, user: User, lesson_id: int, section_id: int) -> list[int]:
    lesson, _, _, _ = gamification_service.lesson_context(db, user, lesson_id)
    section = db.get(LessonSection, section_id)
    if section is None or section.lesson_id != lesson.id:
        raise NotFoundError("That lesson section does not exist.", code="section_not_found")

    row = db.scalar(
        select(LessonProgress).where(
            LessonProgress.user_id == user.id,
            LessonProgress.lesson_id == lesson.id,
            LessonProgress.section_id == section.id,
        )
    )
    if row is None:
        db.add(
            LessonProgress(
                user_id=user.id,
                lesson_id=lesson.id,
                section_id=section.id,
                completed_at=datetime.now(UTC),
                seconds_spent=0,
            )
        )
    else:
        row.completed_at = datetime.now(UTC)
    db.commit()

    return sorted(
        db.scalars(
            select(LessonProgress.section_id).where(
                LessonProgress.user_id == user.id, LessonProgress.lesson_id == lesson.id
            )
        ).all()
    )


def _upcoming(db: Session, track_id: int, user: User) -> tuple[int | None, str | None]:
    completed = set(
        db.scalars(select(LessonCompletion.lesson_id).where(LessonCompletion.user_id == user.id)).all()
    )
    for lesson in gamification_service.ordered_track_lessons(db, track_id):
        if lesson.id not in completed:
            return lesson.id, lesson.title
    return None, None


def complete_lesson(db: Session, user: User, lesson_id: int) -> LessonCompletionResult:
    lesson, month, _, _ = gamification_service.lesson_context(db, user, lesson_id)
    state = gamification_service.lesson_state(db, user, lesson.id)

    existing = db.scalar(
        select(LessonCompletion).where(
            LessonCompletion.user_id == user.id, LessonCompletion.lesson_id == lesson.id
        )
    )
    next_id, next_title = _upcoming(db, month.track_id, user)

    if existing is not None:
        level_row = db.get(UserLevel, user.id)
        streak = db.get(Streak, user.id)
        return LessonCompletionResult(
            lesson_id=lesson.id,
            already_completed=True,
            xp_awarded=0,
            total_xp=level_row.total_xp if level_row else 0,
            level=level_row.level if level_row else 1,
            level_up=False,
            streak=streak.current_streak if streak else 0,
            next_lesson_id=next_id,
            next_lesson_title=next_title,
        )

    if state == "locked":
        raise ForbiddenError(
            "Finish the lesson before this one to unlock it.", code="lesson_locked"
        )

    previous_total = _total_xp(db, user.id)

    try:
        with db.begin_nested():
            db.add(
                LessonCompletion(
                    user_id=user.id,
                    lesson_id=lesson.id,
                    score=100.0,
                    xp_awarded=lesson.xp_value,
                    completed_at=datetime.now(UTC),
                )
            )
            db.flush()
    except IntegrityError:
        # Raced with another request: the first one owns the reward.
        db.commit()
        return LessonCompletionResult(
            lesson_id=lesson.id,
            already_completed=True,
            xp_awarded=0,
            total_xp=previous_total,
            level=gamification_service.level_for(previous_total),
            level_up=False,
            streak=0,
        )

    gamification_service.award_xp(
        db,
        user.id,
        lesson.xp_value,
        "lesson_completed",
        "lesson",
        lesson.id,
        lesson.title,
    )
    total_xp, level = gamification_service.refresh_level(db, user.id)
    streak = gamification_service.record_learning_day(db, user.id, lesson.xp_value)
    achievements = gamification_service.unlock_achievements(db, user)

    db.add(
        Notification(
            user_id=user.id,
            title=f"Lesson complete · {lesson.title}",
            body=f"+{lesson.xp_value} XP. {month.title} is moving forward.",
            kind="lesson",
            link=f"/learn/lesson/{lesson.id}",
        )
    )
    db.commit()
    db.refresh(streak)

    next_id, next_title = _upcoming(db, month.track_id, user)
    return LessonCompletionResult(
        lesson_id=lesson.id,
        already_completed=False,
        xp_awarded=lesson.xp_value,
        total_xp=total_xp,
        level=level,
        level_up=total_xp // gamification_service.XP_PER_LEVEL
        > previous_total // gamification_service.XP_PER_LEVEL,
        streak=streak.current_streak,
        achievements=[a.name for a in achievements],
        next_lesson_id=next_id,
        next_lesson_title=next_title,
    )
