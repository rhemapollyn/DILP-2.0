"""Certificates and the configurable requirements that gate them."""

from __future__ import annotations

from datetime import datetime

from sqlalchemy import Boolean, DateTime, Float, ForeignKey, Integer, String, UniqueConstraint, text
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base, TimestampMixin


class Certificate(Base, TimestampMixin):
    __tablename__ = "certificates"
    __table_args__ = (UniqueConstraint("user_id", "track_id", name="uq_certificate_user_track"),)

    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    track_id: Mapped[int] = mapped_column(ForeignKey("tracks.id", ondelete="CASCADE"), index=True)
    serial: Mapped[str] = mapped_column(String(40), unique=True, index=True)
    verification_code: Mapped[str] = mapped_column(String(64), unique=True, index=True)
    learner_name: Mapped[str] = mapped_column(String(160))
    program_name: Mapped[str] = mapped_column(String(200), default="Digital Innovation and Leadership Program")
    issued_at: Mapped[datetime] = mapped_column(server_default=text("now()"))
    issued_by_id: Mapped[int | None] = mapped_column(ForeignKey("users.id", ondelete="SET NULL"))
    revoked_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    revoke_reason: Mapped[str | None] = mapped_column(String(300))


class CertificateRequirement(Base, TimestampMixin):
    __tablename__ = "certificate_requirements"
    __table_args__ = (UniqueConstraint("track_id", "kind", name="uq_requirement_track_kind"),)

    id: Mapped[int] = mapped_column(primary_key=True)
    track_id: Mapped[int] = mapped_column(ForeignKey("tracks.id", ondelete="CASCADE"), index=True)
    kind: Mapped[str] = mapped_column(String(48))  # lessons_completed, assessments_passed, boss_levels_passed, min_xp
    threshold: Mapped[float] = mapped_column(Float, default=100, server_default=text("100"))
    is_required: Mapped[bool] = mapped_column(Boolean, default=True, server_default=text("true"))
    description: Mapped[str | None] = mapped_column(String(255))
    position: Mapped[int] = mapped_column(Integer, default=0, server_default=text("0"))
