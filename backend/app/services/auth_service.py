"""Authentication logic.

Routes only deal with HTTP. The rules live here: unique email, role assignment,
cohort joining and the same error message for every failed login.
"""

from __future__ import annotations

from datetime import UTC, datetime

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.errors import ConflictError, ForbiddenError, UnauthorizedError, ValidationFailedError
from app.core.security import (
    create_access_token,
    create_refresh_token,
    hash_password,
    needs_rehash,
    verify_password,
)
from app.models.cohort import Cohort, Enrollment
from app.models.curriculum import Track
from app.models.gamification import Streak, UserLevel
from app.models.user import ROLE_LEARNER, Role, User
from app.schemas.auth import RegisterRequest, TokenPair


def _issue_tokens(user: User) -> TokenPair:
    return TokenPair(
        access_token=create_access_token(user.id),
        refresh_token=create_refresh_token(user.id),
        expires_in=settings.access_token_expire_minutes * 60,
    )


def _role(db: Session, key: str) -> Role:
    role = db.scalar(select(Role).where(Role.key == key))
    if role is None:
        # Roles come from the seed script.
        raise ValidationFailedError(
            "Platform roles are missing. Run the seed script before registering.",
            code="roles_not_seeded",
        )
    return role


def register_user(db: Session, payload: RegisterRequest) -> tuple[User, TokenPair]:
    email = payload.email.lower().strip()

    if db.scalar(select(User.id).where(User.email == email)) is not None:
        raise ConflictError("An account with that email already exists.", code="email_taken")

    cohort: Cohort | None = None
    if payload.cohort_join_code:
        cohort = db.scalar(
            select(Cohort).where(Cohort.join_code == payload.cohort_join_code.upper().strip())
        )
        if cohort is None or not cohort.is_active:
            raise ValidationFailedError(
                "That cohort code was not recognised.", code="invalid_join_code"
            )

    track_id = cohort.track_id if cohort else None
    if payload.selected_track_slug:
        track = db.scalar(select(Track).where(Track.slug == payload.selected_track_slug))
        if track is None or not track.is_active:
            raise ValidationFailedError("That learning track was not found.", code="invalid_track")
        track_id = track.id

    user = User(
        email=email,
        full_name=payload.full_name,
        password_hash=hash_password(payload.password),
        selected_track_id=track_id,
        track_selected_at=datetime.now(UTC) if track_id is not None else None,
    )
    user.roles.append(_role(db, ROLE_LEARNER))
    db.add(user)
    db.flush()

    # Level and streak rows exist from day one so reads never have to special-case
    # a brand new learner.
    db.add(UserLevel(user_id=user.id, total_xp=0, level=1))
    db.add(Streak(user_id=user.id, current_streak=0, longest_streak=0))

    if cohort is not None:
        db.add(
            Enrollment(
                user_id=user.id,
                cohort_id=cohort.id,
                selected_track_id=track_id,
            )
        )

    db.commit()
    db.refresh(user)
    return user, _issue_tokens(user)


def select_track(db: Session, user: User, track_slug: str) -> User:
    """Persist the learner's chosen track.

    Changing track keeps completed lessons intact — progress is stored per
    lesson, so switching back later restores the previous state.
    """
    track = db.scalar(select(Track).where(Track.slug == track_slug.strip().lower()))
    if track is None or not track.is_active:
        raise ValidationFailedError("That learning track was not found.", code="invalid_track")

    user.selected_track_id = track.id
    user.track_selected_at = datetime.now(UTC)
    db.commit()
    db.refresh(user)
    return user


def authenticate(db: Session, email: str, password: str) -> tuple[User, TokenPair]:
    user = db.scalar(select(User).where(User.email == email.lower().strip()))

    # Same message whether the email or the password was wrong, so the endpoint
    # cannot be used to discover which accounts exist.
    if user is None or not verify_password(password, user.password_hash):
        raise UnauthorizedError("Email or password is incorrect.", code="invalid_credentials")

    if not user.is_active:
        raise ForbiddenError("This account has been deactivated.", code="account_inactive")

    if needs_rehash(user.password_hash):
        user.password_hash = hash_password(password)

    user.last_login_at = datetime.now(UTC)
    db.commit()
    db.refresh(user)
    return user, _issue_tokens(user)


def request_password_reset(db: Session, email: str) -> str | None:
    """Issue a single-use reset token, or return None for an unknown address.

    The caller always answers with the same message, so this endpoint cannot be
    used to enumerate accounts. Only the token's digest is stored.
    """
    import hashlib
    import secrets
    from datetime import timedelta

    from app.models.system import PasswordResetToken

    user = db.scalar(select(User).where(User.email == email.lower().strip()))
    if user is None or not user.is_active:
        return None

    raw = secrets.token_urlsafe(32)
    db.add(
        PasswordResetToken(
            user_id=user.id,
            token_hash=hashlib.sha256(raw.encode()).hexdigest(),
            expires_at=datetime.now(UTC) + timedelta(minutes=15),
        )
    )
    db.commit()
    return raw


def reset_password(db: Session, token: str, password: str) -> None:
    import hashlib

    from app.models.system import PasswordResetToken

    digest = hashlib.sha256(token.strip().encode()).hexdigest()
    row = db.scalar(select(PasswordResetToken).where(PasswordResetToken.token_hash == digest))
    if (
        row is None
        or row.used_at is not None
        or row.expires_at < datetime.now(UTC)
    ):
        raise ValidationFailedError(
            "That reset link is invalid or has expired.", code="reset_token_invalid"
        )

    user = db.get(User, row.user_id)
    if user is None or not user.is_active:
        raise ValidationFailedError(
            "That reset link is invalid or has expired.", code="reset_token_invalid"
        )

    user.password_hash = hash_password(password)
    row.used_at = datetime.now(UTC)
    db.commit()


def refresh_session(db: Session, user_id: int) -> tuple[User, TokenPair]:
    user = db.get(User, user_id)
    if user is None or not user.is_active:
        raise UnauthorizedError("Your session is no longer valid.", code="session_invalid")
    return user, _issue_tokens(user)


def google_sign_in(db: Session, claims: dict) -> tuple[User, TokenPair]:
    """Sign in with a verified Google account, creating or linking as needed.

    An existing email account is linked to the Google id the first time it is
    used. The link is permanent while that Google account keeps the address.
    """
    import secrets

    sub = str(claims["sub"])
    email = str(claims["email"]).lower().strip()

    user = db.scalar(select(User).where(User.google_sub == sub))
    if user is None:
        user = db.scalar(select(User).where(User.email == email))
        if user is not None:
            if user.google_sub and user.google_sub != sub:
                raise ConflictError(
                    "That email is linked to a different Google account.", code="google_account_mismatch"
                )
            user.google_sub = sub
        else:
            full_name = (claims.get("name") or email.split("@", 1)[0]).strip()[:120]
            user = User(
                email=email,
                full_name=full_name,
                # Random password nobody knows: this account signs in with Google.
                password_hash=hash_password(secrets.token_urlsafe(32)),
                avatar_url=(claims.get("picture") or None),
                google_sub=sub,
                email_verified_at=datetime.now(UTC),
            )
            user.roles.append(_role(db, ROLE_LEARNER))
            db.add(user)
            db.flush()
            db.add(UserLevel(user_id=user.id, total_xp=0, level=1))
            db.add(Streak(user_id=user.id, current_streak=0, longest_streak=0))

    if not user.is_active:
        raise ForbiddenError("This account has been deactivated.", code="account_inactive")

    if user.email_verified_at is None:
        user.email_verified_at = datetime.now(UTC)
    user.last_login_at = datetime.now(UTC)
    db.commit()
    db.refresh(user)
    return user, _issue_tokens(user)
