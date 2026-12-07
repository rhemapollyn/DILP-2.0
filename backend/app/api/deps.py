"""Reusable FastAPI dependencies.

``CurrentUser`` resolves a bearer token to an active user. ``require_roles``
builds a dependency that rejects anyone without one of the given roles, so
authorisation is declared per route instead of remembered per handler body.
"""

from __future__ import annotations

from collections.abc import Callable

from fastapi import Depends, Request
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.orm import Session

from app.core.errors import ForbiddenError, UnauthorizedError
from app.core.security import decode_token
from app.db.session import get_db
from app.models.user import User

bearer_scheme = HTTPBearer(auto_error=False, description="JWT access token")


def get_current_user(
    request: Request,
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
    db: Session = Depends(get_db),
) -> User:
    if credentials is None or not credentials.credentials:
        raise UnauthorizedError("Sign in to continue.", code="missing_token")

    payload = decode_token(credentials.credentials, expected_type="access")
    try:
        user_id = int(payload["sub"])
    except (KeyError, TypeError, ValueError) as exc:
        raise UnauthorizedError("That sign-in token is not valid.", code="invalid_token") from exc

    user = db.get(User, user_id)
    if user is None:
        raise UnauthorizedError("That account no longer exists.", code="user_missing")
    if not user.is_active:
        raise ForbiddenError("This account has been deactivated.", code="account_inactive")

    request.state.user_id = user.id
    return user


CurrentUser = Depends(get_current_user)


def require_roles(*allowed: str) -> Callable[[User], User]:
    """Dependency factory: allow only the listed role keys."""

    def _guard(user: User = Depends(get_current_user)) -> User:
        if not user.has_role(*allowed):
            raise ForbiddenError(
                "This area is limited to " + ", ".join(allowed) + " accounts.",
                code="role_required",
            )
        return user

    return _guard
