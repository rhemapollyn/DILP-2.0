"""The shared learning engine: tracks, months, weeks, modules, lessons,
sections, activities and graded questions.

Every track uses these same tables — there is no per-track schema. Content is
flagged ``is_sample`` so demonstration material is never presented as official
DILP curriculum.
"""

from __future__ import annotations

from datetime import datetime

from sqlalchemy import (
    Boolean,
    DateTime,
    ForeignKey,
    Integer,
    String,
    Text,
    UniqueConstraint,
    text,
)
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base, TimestampMixin

# --- activity kinds -------------------------------------------------------
ACTIVITY_KNOWLEDGE_CHECK = "knowledge_check"
ACTIVITY_PRACTICE = "practice"
ACTIVITY_CHALLENGE = "challenge"
ACTIVITY_WEEKLY_ASSESSMENT = "weekly_assessment"
ACTIVITY_BOSS_LEVEL = "boss_level"
ACTIVITY_KINDS = (
    ACTIVITY_KNOWLEDGE_CHECK,
    ACTIVITY_PRACTICE,
    ACTIVITY_CHALLENGE,
    ACTIVITY_WEEKLY_ASSESSMENT,
    ACTIVITY_BOSS_LEVEL,
)

# --- question kinds -------------------------------------------------------
QUESTION_MCQ = "mcq"
QUESTION_TRUE_FALSE = "true_false"
QUESTION_FILL_BLANK = "fill_blank"
QUESTION_MATCH = "match"
QUESTION_CODE = "code"
QUESTION_PREDICT_OUTPUT = "predict_output"
QUESTION_SCENARIO = "scenario"
QUESTION_KINDS = (
    QUESTION_MCQ,
    QUESTION_TRUE_FALSE,
    QUESTION_FILL_BLANK,
    QUESTION_MATCH,
    QUESTION_CODE,
    QUESTION_PREDICT_OUTPUT,
    QUESTION_SCENARIO,
)

# --- lesson section kinds -------------------------------------------------
SECTION_TEXT = "text"
SECTION_OBJECTIVES = "objectives"
SECTION_DIAGRAM = "diagram"
SECTION_IMAGE = "image"
SECTION_VIDEO = "video"
SECTION_CODE = "code"
SECTION_CALLOUT = "callout"
SECTION_SUMMARY = "summary"
SECTION_KINDS = (
    SECTION_OBJECTIVES,
    SECTION_TEXT,
    SECTION_DIAGRAM,
    SECTION_IMAGE,
    SECTION_VIDEO,
    SECTION_CODE,
    SECTION_CALLOUT,
    SECTION_SUMMARY,
)


class Track(Base, TimestampMixin):
    __tablename__ = "tracks"

    id: Mapped[int] = mapped_column(primary_key=True)
    slug: Mapped[str] = mapped_column(String(64), unique=True, index=True)
    name: Mapped[str] = mapped_column(String(120))
    tagline: Mapped[str | None] = mapped_column(String(200))
    description: Mapped[str | None] = mapped_column(Text)
    icon: Mapped[str | None] = mapped_column(String(64))
    accent_color: Mapped[str | None] = mapped_column(String(16))
    position: Mapped[int] = mapped_column(Integer, default=0, server_default=text("0"))
    is_primary: Mapped[bool] = mapped_column(Boolean, default=False, server_default=text("false"))
    is_sample: Mapped[bool] = mapped_column(Boolean, default=True, server_default=text("true"))
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, server_default=text("true"))


class Month(Base, TimestampMixin):
    __tablename__ = "months"
    __table_args__ = (UniqueConstraint("track_id", "position", name="uq_month_track_position"),)

    id: Mapped[int] = mapped_column(primary_key=True)
    track_id: Mapped[int] = mapped_column(ForeignKey("tracks.id", ondelete="CASCADE"), index=True)
    position: Mapped[int] = mapped_column(Integer)
    title: Mapped[str] = mapped_column(String(120))
    subtitle: Mapped[str | None] = mapped_column(String(200))
    description: Mapped[str | None] = mapped_column(Text)
    is_sample: Mapped[bool] = mapped_column(Boolean, default=True, server_default=text("true"))


class Week(Base, TimestampMixin):
    __tablename__ = "weeks"
    __table_args__ = (UniqueConstraint("month_id", "position", name="uq_week_month_position"),)

    id: Mapped[int] = mapped_column(primary_key=True)
    month_id: Mapped[int] = mapped_column(ForeignKey("months.id", ondelete="CASCADE"), index=True)
    position: Mapped[int] = mapped_column(Integer)
    title: Mapped[str] = mapped_column(String(160))
    description: Mapped[str | None] = mapped_column(Text)
    is_sample: Mapped[bool] = mapped_column(Boolean, default=True, server_default=text("true"))


class Module(Base, TimestampMixin):
    __tablename__ = "modules"
    __table_args__ = (UniqueConstraint("week_id", "position", name="uq_module_week_position"),)

    id: Mapped[int] = mapped_column(primary_key=True)
    week_id: Mapped[int] = mapped_column(ForeignKey("weeks.id", ondelete="CASCADE"), index=True)
    position: Mapped[int] = mapped_column(Integer)
    title: Mapped[str] = mapped_column(String(160))
    description: Mapped[str | None] = mapped_column(Text)


class Lesson(Base, TimestampMixin):
    __tablename__ = "lessons"
    __table_args__ = (UniqueConstraint("module_id", "position", name="uq_lesson_module_position"),)

    id: Mapped[int] = mapped_column(primary_key=True)
    module_id: Mapped[int] = mapped_column(ForeignKey("modules.id", ondelete="CASCADE"), index=True)
    position: Mapped[int] = mapped_column(Integer)
    title: Mapped[str] = mapped_column(String(200))
    description: Mapped[str | None] = mapped_column(Text)
    objectives: Mapped[list | None] = mapped_column(JSONB)
    estimated_minutes: Mapped[int] = mapped_column(Integer, default=15, server_default=text("15"))
    xp_value: Mapped[int] = mapped_column(Integer, default=20, server_default=text("20"))
    is_published: Mapped[bool] = mapped_column(Boolean, default=True, server_default=text("true"))
    is_sample: Mapped[bool] = mapped_column(Boolean, default=True, server_default=text("true"))


class LessonSection(Base, TimestampMixin):
    __tablename__ = "lesson_sections"
    __table_args__ = (UniqueConstraint("lesson_id", "position", name="uq_section_lesson_position"),)

    id: Mapped[int] = mapped_column(primary_key=True)
    lesson_id: Mapped[int] = mapped_column(ForeignKey("lessons.id", ondelete="CASCADE"), index=True)
    position: Mapped[int] = mapped_column(Integer)
    kind: Mapped[str] = mapped_column(String(24), default=SECTION_TEXT, server_default=text("'text'"))
    title: Mapped[str | None] = mapped_column(String(200))
    body: Mapped[dict] = mapped_column(JSONB, default=dict)


class Activity(Base, TimestampMixin):
    """Anything a learner does. Exactly one of the parent FKs is set."""

    __tablename__ = "activities"

    id: Mapped[int] = mapped_column(primary_key=True)
    kind: Mapped[str] = mapped_column(String(32), index=True)
    title: Mapped[str] = mapped_column(String(200))
    description: Mapped[str | None] = mapped_column(Text)
    lesson_id: Mapped[int | None] = mapped_column(ForeignKey("lessons.id", ondelete="CASCADE"), index=True)
    week_id: Mapped[int | None] = mapped_column(ForeignKey("weeks.id", ondelete="CASCADE"), index=True)
    month_id: Mapped[int | None] = mapped_column(ForeignKey("months.id", ondelete="CASCADE"), index=True)
    position: Mapped[int] = mapped_column(Integer, default=0, server_default=text("0"))
    xp_value: Mapped[int] = mapped_column(Integer, default=10, server_default=text("10"))
    pass_score: Mapped[int | None] = mapped_column(Integer)
    max_attempts: Mapped[int | None] = mapped_column(Integer)
    duration_minutes: Mapped[int | None] = mapped_column(Integer)
    deadline: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    instructions: Mapped[str | None] = mapped_column(Text)
    config: Mapped[dict] = mapped_column(JSONB, default=dict)
    is_published: Mapped[bool] = mapped_column(Boolean, default=True, server_default=text("true"))


class Question(Base, TimestampMixin):
    __tablename__ = "questions"
    __table_args__ = (UniqueConstraint("activity_id", "position", name="uq_question_activity_position"),)

    id: Mapped[int] = mapped_column(primary_key=True)
    activity_id: Mapped[int] = mapped_column(ForeignKey("activities.id", ondelete="CASCADE"), index=True)
    position: Mapped[int] = mapped_column(Integer)
    kind: Mapped[str] = mapped_column(String(24), default=QUESTION_MCQ, server_default=text("'mcq'"))
    prompt: Mapped[str] = mapped_column(Text)
    payload: Mapped[dict] = mapped_column(JSONB, default=dict)  # blanks, starter code, pairs, hints...
    points: Mapped[int] = mapped_column(Integer, default=1, server_default=text("1"))
    explanation: Mapped[str | None] = mapped_column(Text)


class QuestionOption(Base, TimestampMixin):
    __tablename__ = "question_options"
    __table_args__ = (UniqueConstraint("question_id", "position", name="uq_option_question_position"),)

    id: Mapped[int] = mapped_column(primary_key=True)
    question_id: Mapped[int] = mapped_column(ForeignKey("questions.id", ondelete="CASCADE"), index=True)
    position: Mapped[int] = mapped_column(Integer)
    label: Mapped[str] = mapped_column(Text)
    is_correct: Mapped[bool] = mapped_column(Boolean, default=False, server_default=text("false"))
    match_key: Mapped[str | None] = mapped_column(String(64))


class ExerciseTest(Base, TimestampMixin):
    """Server-side record of the tests a code exercise must pass."""

    __tablename__ = "exercise_tests"
    __table_args__ = (UniqueConstraint("question_id", "position", name="uq_test_question_position"),)

    id: Mapped[int] = mapped_column(primary_key=True)
    question_id: Mapped[int] = mapped_column(ForeignKey("questions.id", ondelete="CASCADE"), index=True)
    position: Mapped[int] = mapped_column(Integer)
    stdin: Mapped[str | None] = mapped_column(Text)
    expected_stdout: Mapped[str] = mapped_column(Text)
    is_hidden: Mapped[bool] = mapped_column(Boolean, default=False, server_default=text("false"))
    points: Mapped[int] = mapped_column(Integer, default=1, server_default=text("1"))
