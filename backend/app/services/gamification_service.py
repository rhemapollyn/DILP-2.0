"""Shared gamification rules: XP, levels, streaks, achievements and quests.

Every reward passes through :func:`award_xp`, which writes to the append-only
ledger. The ledger's unique key ``(user, reason, source_type, source_id)`` is
what makes a second submission of the same lesson or exercise award nothing —
even if two requests race.
"""

from __future__ import annotations

from datetime import UTC, date, datetime, time, timedelta

from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.models.curriculum import Lesson, Module, Month, Week
from app.models.gamification import (
    Achievement,
    LearningDay,
    Quest,
    QuestProgress,
    Streak,
    UserAchievement,
    UserLevel,
    XpTransaction,
)
from app.models.progress import ActivityAttempt, LessonCompletion
from app.models.system import Notification
from app.models.user import User

XP_PER_LEVEL = 500


def level_for(total_xp: int) -> int:
    return total_xp // XP_PER_LEVEL + 1


def award_xp(
    db: Session,
    user_id: int,
    amount: int,
    reason: str,
    source_type: str,
    source_id: int,
    description: str | None = None,
) -> bool:
    """Write one ledger row. Returns False when this reward already exists."""
    if amount <= 0:
        return False

    duplicate = db.scalar(
        select(XpTransaction.id).where(
            XpTransaction.user_id == user_id,
            XpTransaction.reason == reason,
            XpTransaction.source_type == source_type,
            XpTransaction.source_id == source_id,
        )
    )
    if duplicate is not None:
        return False

    try:
        with db.begin_nested():
            db.add(
                XpTransaction(
                    user_id=user_id,
                    amount=amount,
                    reason=reason,
                    source_type=source_type,
                    source_id=source_id,
                    description=description,
                )
            )
            db.flush()
    except IntegrityError:
        return False
    return True


def refresh_level(db: Session, user_id: int) -> tuple[int, int]:
    """Recompute the cached level row from the ledger (the source of truth)."""
    total = int(
        db.scalar(
            select(func.coalesce(func.sum(XpTransaction.amount), 0)).where(
                XpTransaction.user_id == user_id
            )
        )
        or 0
    )
    row = db.get(UserLevel, user_id)
    if row is None:
        db.add(UserLevel(user_id=user_id, total_xp=total, level=level_for(total)))
    else:
        row.total_xp = total
        row.level = level_for(total)
    return total, level_for(total)


def record_learning_day(db: Session, user_id: int, xp: int) -> Streak:
    """Mark today as a learning day and advance or reset the streak."""
    today = datetime.now(UTC).date()

    day = db.scalar(select(LearningDay).where(LearningDay.user_id == user_id, LearningDay.day == today))
    if day is None:
        db.add(LearningDay(user_id=user_id, day=today, xp_earned=xp, activities_completed=1))
    else:
        day.xp_earned += xp
        day.activities_completed += 1

    streak = db.get(Streak, user_id)
    if streak is None:
        streak = Streak(user_id=user_id, current_streak=1, longest_streak=1, last_learning_date=today)
        db.add(streak)
        return streak

    if streak.last_learning_date == today:
        return streak

    previous = today - timedelta(days=1)
    if streak.last_learning_date == previous:
        streak.current_streak += 1
    else:
        streak.current_streak = 1
    streak.last_learning_date = today
    streak.longest_streak = max(streak.longest_streak, streak.current_streak)
    return streak


# --- achievement metrics --------------------------------------------------
def learner_metrics(db: Session, user: User) -> dict[str, int]:
    lessons_done = int(
        db.scalar(
            select(func.count())
            .select_from(LessonCompletion)
            .where(LessonCompletion.user_id == user.id)
        )
        or 0
    )
    exercises_passed = int(
        db.scalar(
            select(func.count())
            .select_from(ActivityAttempt)
            .where(ActivityAttempt.user_id == user.id, ActivityAttempt.passed.is_(True))
        )
        or 0
    )
    total_xp = int(
        db.scalar(
            select(func.coalesce(func.sum(XpTransaction.amount), 0)).where(
                XpTransaction.user_id == user.id
            )
        )
        or 0
    )
    streak = db.get(Streak, user.id)
    return {
        "lessons_completed": lessons_done,
        "exercises_completed": exercises_passed,
        "xp_total": total_xp,
        "streak_days": streak.current_streak if streak else 0,
    }


def _criteria_met(criteria_type: str, criteria_value: dict, metrics: dict[str, int]) -> bool:
    threshold = int(criteria_value.get("count", 1))
    actual = metrics.get(criteria_type)
    if actual is None:
        # Projects, assessments and boss levels are counted by their services.
        return False
    return actual >= threshold


def unlock_achievements(db: Session, user: User) -> list[Achievement]:
    """Unlock any achievement whose criteria the learner now satisfies."""
    metrics = learner_metrics(db, user)
    owned = set(
        db.scalars(select(UserAchievement.achievement_id).where(UserAchievement.user_id == user.id)).all()
    )
    candidates = db.scalars(
        select(Achievement).where(Achievement.is_active.is_(True)).order_by(Achievement.id)
    ).all()

    unlocked: list[Achievement] = []
    for achievement in candidates:
        if achievement.id in owned:
            continue
        if not _criteria_met(achievement.criteria_type, achievement.criteria_value or {}, metrics):
            continue
        try:
            with db.begin_nested():
                db.add(
                    UserAchievement(
                        user_id=user.id,
                        achievement_id=achievement.id,
                        unlocked_at=datetime.now(UTC),
                    )
                )
                db.flush()
        except IntegrityError:
            continue
        owned.add(achievement.id)
        unlocked.append(achievement)
        award_xp(
            db,
            user.id,
            achievement.xp_reward,
            "achievement_unlocked",
            "achievement",
            achievement.id,
            achievement.name,
        )
        db.add(
            Notification(
                user_id=user.id,
                title=f"Achievement unlocked: {achievement.name}",
                body=achievement.description,
                kind="achievement",
                link="/achievements",
            )
        )

    return unlocked


def unlock_manual(db: Session, user: User, code: str) -> Achievement | None:
    """Unlock a milestone that only a facilitator review can confirm."""
    achievement = db.scalar(select(Achievement).where(Achievement.code == code))
    if achievement is None:
        return None
    exists = db.scalar(
        select(UserAchievement.id).where(
            UserAchievement.user_id == user.id,
            UserAchievement.achievement_id == achievement.id,
        )
    )
    if exists is not None:
        return None
    db.add(UserAchievement(user_id=user.id, achievement_id=achievement.id, unlocked_at=datetime.now(UTC)))
    award_xp(
        db,
        user.id,
        achievement.xp_reward,
        "achievement_unlocked",
        "achievement",
        achievement.id,
        achievement.name,
    )
    db.add(
        Notification(
            user_id=user.id,
            title=f"Achievement unlocked: {achievement.name}",
            body=achievement.description,
            kind="achievement",
            link="/achievements",
        )
    )
    return achievement


# --- quests ---------------------------------------------------------------
def _day_bounds() -> tuple[datetime, datetime]:
    today = datetime.now(UTC).date()
    start = datetime.combine(today, time.min, tzinfo=UTC)
    return start, start + timedelta(days=1)


def quest_metric_value(db: Session, user_id: int, metric: str) -> int:
    start, end = _day_bounds()
    if metric in {"lessons_completed", "lessons_reviewed"}:
        return int(
            db.scalar(
                select(func.count())
                .select_from(LessonCompletion)
                .where(
                    LessonCompletion.user_id == user_id,
                    LessonCompletion.completed_at >= start,
                    LessonCompletion.completed_at < end,
                )
            )
            or 0
        )
    if metric == "exercises_completed":
        return int(
            db.scalar(
                select(func.count())
                .select_from(ActivityAttempt)
                .where(
                    ActivityAttempt.user_id == user_id,
                    ActivityAttempt.passed.is_(True),
                    ActivityAttempt.submitted_at >= start,
                    ActivityAttempt.submitted_at < end,
                )
            )
            or 0
        )
    if metric == "xp_earned":
        return int(
            db.scalar(
                select(func.coalesce(func.sum(XpTransaction.amount), 0)).where(
                    XpTransaction.user_id == user_id,
                    XpTransaction.created_at >= start,
                    XpTransaction.created_at < end,
                )
            )
            or 0
        )
    return 0


def claim_quest(db: Session, user: User, code: str) -> tuple[QuestProgress, int]:
    """Claim today's reward once. Returns the row and the XP awarded."""
    from app.core.errors import ConflictError, NotFoundError

    quest = db.scalar(select(Quest).where(Quest.code == code, Quest.is_active.is_(True)))
    if quest is None:
        raise NotFoundError("That quest does not exist.", code="quest_not_found")

    today = date.today()
    progress = quest_metric_value(db, user.id, quest.metric)
    if progress < quest.target:
        raise ConflictError("Finish the quest before claiming its reward.", code="quest_incomplete")

    row = db.scalar(
        select(QuestProgress).where(
            QuestProgress.user_id == user.id,
            QuestProgress.quest_id == quest.id,
            QuestProgress.quest_date == today,
        )
    )
    if row is None:
        row = QuestProgress(
            user_id=user.id,
            quest_id=quest.id,
            quest_date=today,
            progress=progress,
            target=quest.target,
        )
        db.add(row)
        db.flush()

    if row.claimed_at is not None:
        raise ConflictError("That quest reward has already been claimed.", code="quest_claimed")

    row.claimed_at = datetime.now(UTC)
    awarded = quest.xp_reward if award_xp(
        db, user.id, quest.xp_reward, "quest_claimed", "quest", quest.id, quest.title
    ) else 0
    refresh_level(db, user.id)
    db.commit()
    db.refresh(row)
    return row, awarded


# --- curriculum helpers ---------------------------------------------------
def ordered_track_lessons(db: Session, track_id: int) -> list[Lesson]:
    return list(
        db.scalars(
            select(Lesson)
            .join(Module, Module.id == Lesson.module_id)
            .join(Week, Week.id == Module.week_id)
            .join(Month, Month.id == Week.month_id)
            .where(Month.track_id == track_id, Lesson.is_published.is_(True))
            .order_by(Month.position, Week.position, Module.position, Lesson.position)
        ).all()
    )


def lesson_context(db: Session, user: User, lesson_id: int) -> tuple[Lesson, Month, Week, Module]:
    from app.core.errors import ForbiddenError, NotFoundError

    lesson = db.get(Lesson, lesson_id)
    if lesson is None:
        raise NotFoundError("That lesson does not exist.", code="lesson_not_found")

    module = db.get(Module, lesson.module_id)
    week = db.get(Week, module.week_id) if module else None
    month = db.get(Month, week.month_id) if week else None
    if module is None or week is None or month is None:
        raise NotFoundError("That lesson is not attached to a curriculum.", code="lesson_orphaned")
    if user.selected_track_id != month.track_id:
        raise ForbiddenError("That lesson belongs to a different track.", code="wrong_track")
    return lesson, month, week, module


def lesson_state(db: Session, user: User, lesson_id: int) -> str:
    completed = set(
        db.scalars(select(LessonCompletion.lesson_id).where(LessonCompletion.user_id == user.id)).all()
    )
    if lesson_id in completed:
        return "complete"
    lessons = ordered_track_lessons(db, user.selected_track_id or 0)
    for lesson in lessons:
        if lesson.id in completed:
            continue
        return "current" if lesson.id == lesson_id else "locked"
    return "locked"
