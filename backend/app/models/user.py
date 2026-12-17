"""Accounts, roles and role assignment.

Roles are many-to-many so one person can be, for example, a facilitator and an
administrator without duplicating accounts. Authorisation helpers resolve the
role *keys* into a set and check membership.

A learner's chosen track is stored on the account (``selected_track_id``) so the
selection survives sign-out and is available the moment they sign back in.
"""

from __future__ import annotations

from datetime import datetime

from sqlalchemy import Boolean, Column, DateTime, ForeignKey, String, Table, func, text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base, TimestampMixin

ROLE_LEARNER = "learner"
ROLE_FACILITATOR = "facilitator"
ROLE_ADMIN = "admin"
ROLE_KEYS = (ROLE_LEARNER, ROLE_FACILITATOR, ROLE_ADMIN)

user_roles = Table(
    "user_roles",
    Base.metadata,
    Column("user_id", ForeignKey("users.id", ondelete="CASCADE"), primary_key=True),
    Column("role_id", ForeignKey("roles.id", ondelete="CASCADE"), primary_key=True),
)


class Role(Base, TimestampMixin):
    __tablename__ = "roles"

    id: Mapped[int] = mapped_column(primary_key=True)
    key: Mapped[str] = mapped_column(String(32), unique=True, index=True)
    name: Mapped[str] = mapped_column(String(64))
    description: Mapped[str | None] = mapped_column(String(255))

    users: Mapped[list["User"]] = relationship(
        secondary=user_roles, back_populates="roles", lazy="selectin"
    )

    def __repr__(self) -> str:  # pragma: no cover - debugging aid
        return f"<Role {self.key}>"


class User(Base, TimestampMixin):
    __tablename__ = "users"

    id: Mapped[int] = mapped_column(primary_key=True)
    email: Mapped[str] = mapped_column(String(255), unique=True, index=True)
    password_hash: Mapped[str] = mapped_column(String(255))
    full_name: Mapped[str] = mapped_column(String(120))
    headline: Mapped[str | None] = mapped_column(String(160))
    avatar_url: Mapped[str | None] = mapped_column(String(500))
    timezone: Mapped[str] = mapped_column(String(64), default="Africa/Nairobi", server_default=text("'Africa/Nairobi'"))
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, server_default=text("true"))
    is_sample: Mapped[bool] = mapped_column(Boolean, default=False, server_default=text("false"))
    last_login_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    email_verified_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    google_sub: Mapped[str | None] = mapped_column(String(255), unique=True, index=True)

    # --- chosen learning track -------------------------------------------
    selected_track_id: Mapped[int | None] = mapped_column(
        ForeignKey("tracks.id", ondelete="SET NULL"), index=True
    )
    track_selected_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))

    roles: Mapped[list[Role]] = relationship(
        secondary=user_roles, back_populates="users", lazy="selectin"
    )
    selected_track: Mapped["Track | None"] = relationship(  # noqa: F821
        "Track", lazy="joined"
    )

    # --- convenience helpers (never persist these) ---
    @property
    def role_keys(self) -> set[str]:
        return {role.key for role in self.roles}

    def has_role(self, *keys: str) -> bool:
        return bool(self.role_keys.intersection(keys))

    @property
    def is_staff(self) -> bool:
        return self.has_role(ROLE_FACILITATOR, ROLE_ADMIN)

    def __repr__(self) -> str:  # pragma: no cover
        return f"<User {self.id} {self.email}>"
