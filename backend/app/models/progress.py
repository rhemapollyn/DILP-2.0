"""Learner evidence: resume state, completions and graded attempts.

``lesson_completions`` and ``activity_attempts`` are the source of truth for
progression. Cached aggregates (XP, levels, streaks) are derived from them, so
progress can always be rebuilt from facts.
"""

from __future__ import annotations

from datetime import datetime

from sqlalchemy import (
    Boolean,
    DateTime,
    Float,
    ForeignKey,
    Integer,
    String,
    UniqueConstraint,
    text,
)
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base, TimestampMixin

ATTEMPT_IN_PROGRESS = "in_progress"
ATTEMPT_SUBMITTED = "submitted"
ATTEMPT_GRADED = "graded"


class LessonProgress(Base, TimestampMixin):
    """Per-section resume markers so a learner can leave and come back."""

    __tablename__ = "lesson_progress"
    __table_args__ = (UniqueConstraint("user_id", "section_id", name="uq_progress_user_section"),)

    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    lesson_id: Mapped[int] = mapped_column(ForeignKey("lessons.id", ondelete="CASCADE"), index=True)
    section_id: Mapped[int] = mapped_column(ForeignKey("lesson_sections.id", ondelete="CASCADE"))
    completed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    seconds_spent: Mapped[int] = mapped_column(Integer, default=0, server_default=text("0"))


class LessonCompletion(Base, TimestampMixin):
    """One row per learner per lesson — the duplicate-XP guard."""

    __tablename__ = "lesson_completions"
    __table_args__ = (UniqueConstraint("user_id", "lesson_id", name="uq_completion_user_lesson"),)

    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    lesson_id: Mapped[int] = mapped_column(ForeignKey("lessons.id", ondelete="CASCADE"), index=True)
    score: Mapped[float | None] = mapped_column(Float)
    xp_awarded: Mapped[int] = mapped_column(Integer, default=0, server_default=text("0"))
    completed_at: Mapped[datetime] = mapped_column(server_default=text("now()"), index=True)


class ActivityAttempt(Base, TimestampMixin):
    __tablename__ = "activity_attempts"
    __table_args__ = (
        UniqueConstraint("user_id", "activity_id", "attempt_no", name="uq_attempt_user_activity_no"),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    activity_id: Mapped[int] = mapped_column(ForeignKey("activities.id", ondelete="CASCADE"), index=True)
    attempt_no: Mapped[int] = mapped_column(Integer, default=1, server_default=text("1"))
    status: Mapped[str] = mapped_column(String(24), default=ATTEMPT_IN_PROGRESS, server_default=text("'in_progress'"))
    score: Mapped[float | None] = mapped_column(Float)
    max_score: Mapped[float | None] = mapped_column(Float)
    passed: Mapped[bool | None] = mapped_column(Boolean)
    started_at: Mapped[datetime] = mapped_column(server_default=text("now()"))
    submitted_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    duration_seconds: Mapped[int | None] = mapped_column(Integer)


class AttemptAnswer(Base, TimestampMixin):
    __tablename__ = "attempt_answers"
    __table_args__ = (UniqueConstraint("attempt_id", "question_id", name="uq_answer_attempt_question"),)

    id: Mapped[int] = mapped_column(primary_key=True)
    attempt_id: Mapped[int] = mapped_column(ForeignKey("activity_attempts.id", ondelete="CASCADE"), index=True)
    question_id: Mapped[int] = mapped_column(ForeignKey("questions.id", ondelete="CASCADE"), index=True)
    response: Mapped[dict] = mapped_column(JSONB, default=dict)
    is_correct: Mapped[bool | None] = mapped_column(Boolean)
    points_awarded: Mapped[float] = mapped_column(Float, default=0, server_default=text("0"))
    feedback: Mapped[str | None] = mapped_column(String(500))
