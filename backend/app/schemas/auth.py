"""Authentication and user payload schemas.

Validation lives here so route handlers stay thin and every endpoint rejects
bad input with a consistent 422.
"""

from __future__ import annotations

import re
from datetime import datetime

from email_validator import EmailNotValidError, validate_email
from pydantic import BaseModel, ConfigDict, Field, field_validator

_LOCAL_PART = re.compile(r"[a-z0-9._%+-]+")
_LOCAL_DOMAIN = re.compile(r"[a-z0-9-]+(\.[a-z0-9-]+)*\.local")


def normalise_email(value: str) -> str:
    """Validate and lowercase an address.

    Standard addresses go through email-validator. Addresses on ``.local`` are
    accepted because the seeded demonstration accounts use them; they are
    intended for local development only.
    """
    email = value.strip().lower()
    if len(email) > 254 or " " in email:
        raise ValueError("Enter a valid email address.")

    local, _, domain = email.partition("@")
    if not local or not domain:
        raise ValueError("Enter a valid email address.")

    if domain.endswith(".local"):
        if not _LOCAL_PART.fullmatch(local) or not _LOCAL_DOMAIN.fullmatch(domain):
            raise ValueError("Enter a valid email address.")
        return email

    try:
        return validate_email(email, check_deliverability=False).normalized
    except EmailNotValidError as exc:
        raise ValueError("Enter a valid email address.") from exc


class RegisterRequest(BaseModel):
    email: str = Field(min_length=3, max_length=254)
    full_name: str = Field(min_length=2, max_length=120)
    password: str = Field(min_length=8, max_length=128)
    cohort_join_code: str | None = Field(default=None, max_length=16)
    selected_track_slug: str | None = Field(default=None, max_length=64)

    @field_validator("email")
    @classmethod
    def _clean_email(cls, value: str) -> str:
        return normalise_email(value)

    @field_validator("full_name")
    @classmethod
    def _clean_name(cls, value: str) -> str:
        cleaned = " ".join(value.split())
        if len(cleaned) < 2:
            raise ValueError("Please provide your full name.")
        return cleaned

    @field_validator("password")
    @classmethod
    def _password_strength(cls, value: str) -> str:
        if not any(ch.isalpha() for ch in value):
            raise ValueError("Password must include at least one letter.")
        if not any(ch.isdigit() for ch in value):
            raise ValueError("Password must include at least one number.")
        return value


class LoginRequest(BaseModel):
    email: str = Field(min_length=3, max_length=254)
    password: str = Field(min_length=1, max_length=128)

    @field_validator("email")
    @classmethod
    def _clean_email(cls, value: str) -> str:
        return normalise_email(value)


class RefreshRequest(BaseModel):
    refresh_token: str = Field(min_length=10)


class ForgotPasswordRequest(BaseModel):
    email: str = Field(min_length=3, max_length=254)

    @field_validator("email")
    @classmethod
    def _clean_email(cls, value: str) -> str:
        return normalise_email(value)


class ForgotPasswordResponse(BaseModel):
    message: str
    # Development delivery only: no mail service is configured, so the reset
    # link is returned here. A production deployment must deliver it by email
    # and never include it in the response.
    dev_token: str | None = None


class ResetPasswordRequest(BaseModel):
    token: str = Field(min_length=16, max_length=200)
    password: str = Field(min_length=8, max_length=128)

    @field_validator("password")
    @classmethod
    def _password_strength(cls, value: str) -> str:
        if not any(ch.isalpha() for ch in value):
            raise ValueError("Password must include at least one letter.")
        if not any(ch.isdigit() for ch in value):
            raise ValueError("Password must include at least one number.")
        return value


class LogoutRequest(BaseModel):
    """Logout is stateless: the client discards its tokens."""

    refresh_token: str | None = None


class UserRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    email: str
    full_name: str
    headline: str | None = None
    avatar_url: str | None = None
    timezone: str
    is_active: bool
    roles: list[str] = []
    selected_track_id: int | None = None
    selected_track_slug: str | None = None
    selected_track_name: str | None = None
    created_at: datetime

    @classmethod
    def from_user(cls, user) -> "UserRead":
        track = getattr(user, "selected_track", None)
        return cls(
            id=user.id,
            email=user.email,
            full_name=user.full_name,
            headline=user.headline,
            avatar_url=user.avatar_url,
            timezone=user.timezone,
            is_active=user.is_active,
            roles=sorted(user.role_keys),
            selected_track_id=user.selected_track_id,
            selected_track_slug=track.slug if track is not None else None,
            selected_track_name=track.name if track is not None else None,
            created_at=user.created_at,
        )


class TokenPair(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = "bearer"
    expires_in: int


class AuthResponse(BaseModel):
    user: UserRead
    tokens: TokenPair
