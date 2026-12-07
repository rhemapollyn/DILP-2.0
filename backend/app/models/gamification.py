"""Gamification: XP ledger, levels, streaks, achievements and daily quests.

The XP ledger is append-only and unique per (user, reason, source). That single
constraint is what makes duplicate rewards impossible even under a double
submit or a retried request.
"""

from __future__ import annotations

from datetime import date, datetime

from sqlalchemy import (
    Boolean,
    Date,
    DateTime,
    ForeignKey,
    Integer,
    String,
    UniqueConstraint,
    text,
)
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base, TimestampMixin

XP_LESSON_COMPLETED = "lesson_completed"
XP_ACTIVITY_PASSED = "activity_passed"
XP_ACHIEVEMENT = "achievement_unlocked"
XP_QUEST = "quest_claimed"
XP_PROJECT_REVIEWED = "project_reviewed"


class XpTransaction(Base, TimestampMixin):
    __tablename__ = "xp_transactions"
    __table_args__ = (
        UniqueConstraint("user_id", "reason", "source_type", "source_id", name="uq_xp_source"),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    amount: Mapped[int] = mapped_column(Integer)
    reason: Mapped[str] = mapped_column(String(48))
    source_type: Mapped[str] = mapped_column(String(32))
    source_id: Mapped[int] = mapped_column(Integer)
    description: Mapped[str | None] = mapped_column(String(200))


class UserLevel(Base, TimestampMixin):
    __tablename__ = "user_levels"

    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), primary_key=True)
    total_xp: Mapped[int] = mapped_column(Integer, default=0, server_default=text("0"))
    level: Mapped[int] = mapped_column(Integer, default=1, server_default=text("1"))


class Streak(Base, TimestampMixin):
    __tablename__ = "streaks"

    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), primary_key=True)
    current_streak: Mapped[int] = mapped_column(Integer, default=0, server_default=text("0"))
    longest_streak: Mapped[int] = mapped_column(Integer, default=0, server_default=text("0"))
    last_learning_date: Mapped[date | None] = mapped_column(Date)


class LearningDay(Base, TimestampMixin):
    """One row per learner per calendar day with any learning activity."""

    __tablename__ = "learning_days"
    __table_args__ = (UniqueConstraint("user_id", "day", name="uq_learning_day"),)

    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    day: Mapped[date] = mapped_column(Date, index=True)
    xp_earned: Mapped[int] = mapped_column(Integer, default=0, server_default=text("0"))
    activities_completed: Mapped[int] = mapped_column(Integer, default=0, server_default=text("0"))


class Achievement(Base, TimestampMixin):
    __tablename__ = "achievements"

    id: Mapped[int] = mapped_column(primary_key=True)
    code: Mapped[str] = mapped_column(String(64), unique=True, index=True)
    name: Mapped[str] = mapped_column(String(120))
    description: Mapped[str] = mapped_column(String(300))
    icon: Mapped[str | None] = mapped_column(String(64))
    criteria_type: Mapped[str] = mapped_column(String(48))
    criteria_value: Mapped[dict] = mapped_column(JSONB, default=dict)
    xp_reward: Mapped[int] = mapped_column(Integer, default=0, server_default=text("0"))
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, server_default=text("true"))


class UserAchievement(Base, TimestampMixin):
    __tablename__ = "user_achievements"
    __table_args__ = (UniqueConstraint("user_id", "achievement_id", name="uq_user_achievement"),)

    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    achievement_id: Mapped[int] = mapped_column(ForeignKey("achievements.id", ondelete="CASCADE"))
    unlocked_at: Mapped[datetime] = mapped_column(server_default=text("now()"))


class Quest(Base, TimestampMixin):
    __tablename__ = "quests"

    id: Mapped[int] = mapped_column(primary_key=True)
    code: Mapped[str] = mapped_column(String(64), unique=True, index=True)
    title: Mapped[str] = mapped_column(String(160))
    description: Mapped[str | None] = mapped_column(String(300))
    metric: Mapped[str] = mapped_column(String(48))  # lessons_completed, xp_earned, exercises_completed...
    target: Mapped[int] = mapped_column(Integer, default=1, server_default=text("1"))
    xp_reward: Mapped[int] = mapped_column(Integer, default=0, server_default=text("0"))
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, server_default=text("true"))


class QuestProgress(Base, TimestampMixin):
    __tablename__ = "quest_progress"
    __table_args__ = (UniqueConstraint("user_id", "quest_id", "quest_date", name="uq_quest_progress"),)

    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    quest_id: Mapped[int] = mapped_column(ForeignKey("quests.id", ondelete="CASCADE"))
    quest_date: Mapped[date] = mapped_column(Date, index=True)
    progress: Mapped[int] = mapped_column(Integer, default=0, server_default=text("0"))
    target: Mapped[int] = mapped_column(Integer, default=1, server_default=text("1"))
    claimed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
