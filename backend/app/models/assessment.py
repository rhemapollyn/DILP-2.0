"""Assessments, projects (boss levels), submissions, uploaded files and reviews."""

from __future__ import annotations

from datetime import datetime

from sqlalchemy import (
    Boolean,
    DateTime,
    Float,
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

SUBMISSION_DRAFT = "draft"
SUBMISSION_SUBMITTED = "submitted"
SUBMISSION_UNDER_REVIEW = "under_review"
SUBMISSION_PASSED = "passed"
SUBMISSION_RESUBMIT = "resubmit_requested"
SUBMISSION_REJECTED = "rejected"

DECISION_PASS = "pass"
DECISION_RESUBMIT = "resubmit"
DECISION_REJECT = "reject"


class Assessment(Base, TimestampMixin):
    """Configuration for a weekly assessment activity."""

    __tablename__ = "assessments"

    id: Mapped[int] = mapped_column(primary_key=True)
    activity_id: Mapped[int] = mapped_column(
        ForeignKey("activities.id", ondelete="CASCADE"), unique=True, index=True
    )
    pass_score: Mapped[float] = mapped_column(Float, default=70, server_default=text("70"))
    max_attempts: Mapped[int] = mapped_column(Integer, default=3, server_default=text("3"))
    duration_minutes: Mapped[int | None] = mapped_column(Integer)
    deadline: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    opens_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))


class Project(Base, TimestampMixin):
    """Monthly boss level / practical project brief."""

    __tablename__ = "projects"

    id: Mapped[int] = mapped_column(primary_key=True)
    month_id: Mapped[int] = mapped_column(ForeignKey("months.id", ondelete="CASCADE"), index=True)
    title: Mapped[str] = mapped_column(String(200))
    summary: Mapped[str | None] = mapped_column(Text)
    brief: Mapped[str | None] = mapped_column(Text)
    requirements: Mapped[list | None] = mapped_column(JSONB)
    objectives: Mapped[list | None] = mapped_column(JSONB)
    rubric: Mapped[list | None] = mapped_column(JSONB)
    presentation_on: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    deadline: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    pass_score: Mapped[float] = mapped_column(Float, default=70, server_default=text("70"))
    max_attempts: Mapped[int] = mapped_column(Integer, default=2, server_default=text("2"))
    xp_reward: Mapped[int] = mapped_column(Integer, default=150, server_default=text("150"))
    is_published: Mapped[bool] = mapped_column(Boolean, default=True, server_default=text("true"))
    is_sample: Mapped[bool] = mapped_column(Boolean, default=True, server_default=text("true"))


class Submission(Base, TimestampMixin):
    __tablename__ = "submissions"
    __table_args__ = (UniqueConstraint("user_id", "project_id", "attempt_no", name="uq_submission_attempt"),)

    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    project_id: Mapped[int] = mapped_column(ForeignKey("projects.id", ondelete="CASCADE"), index=True)
    attempt_no: Mapped[int] = mapped_column(Integer, default=1, server_default=text("1"))
    github_url: Mapped[str | None] = mapped_column(String(500))
    live_url: Mapped[str | None] = mapped_column(String(500))
    description: Mapped[str | None] = mapped_column(Text)
    status: Mapped[str] = mapped_column(String(32), default=SUBMISSION_SUBMITTED, server_default=text("'submitted'"), index=True)
    submitted_at: Mapped[datetime] = mapped_column(server_default=text("now()"), index=True)


class SubmissionFile(Base, TimestampMixin):
    __tablename__ = "submission_files"

    id: Mapped[int] = mapped_column(primary_key=True)
    submission_id: Mapped[int] = mapped_column(ForeignKey("submissions.id", ondelete="CASCADE"), index=True)
    filename: Mapped[str] = mapped_column(String(255))
    stored_path: Mapped[str] = mapped_column(String(500))
    size_bytes: Mapped[int] = mapped_column(Integer, default=0, server_default=text("0"))
    mime_type: Mapped[str | None] = mapped_column(String(120))


class Review(Base, TimestampMixin):
    __tablename__ = "reviews"

    id: Mapped[int] = mapped_column(primary_key=True)
    submission_id: Mapped[int] = mapped_column(ForeignKey("submissions.id", ondelete="CASCADE"), index=True)
    reviewer_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="SET NULL"), index=True)
    rubric_scores: Mapped[dict] = mapped_column(JSONB, default=dict)
    total_score: Mapped[float | None] = mapped_column(Float)
    decision: Mapped[str] = mapped_column(String(24), default=DECISION_RESUBMIT, server_default=text("'resubmit'"))
    feedback: Mapped[str | None] = mapped_column(Text)
    reviewed_at: Mapped[datetime] = mapped_column(server_default=text("now()"))
