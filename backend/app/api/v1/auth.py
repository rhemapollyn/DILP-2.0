"""Authentication routes: register, login, refresh, logout."""

from __future__ import annotations

from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.core.security import decode_token
from app.db.session import get_db
from app.models.user import User
from app.schemas.auth import (
    AuthResponse,
    ForgotPasswordRequest,
    ForgotPasswordResponse,
    LoginRequest,
    LogoutRequest,
    RefreshRequest,
    RegisterRequest,
    ResetPasswordRequest,
    UserRead,
)
from app.services import auth_service

router = APIRouter(prefix="/auth", tags=["auth"])


@router.post(
    "/register",
    response_model=AuthResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Create a learner account",
)
def register(payload: RegisterRequest, db: Session = Depends(get_db)) -> AuthResponse:
    user, tokens = auth_service.register_user(db, payload)
    return AuthResponse(user=UserRead.from_user(user), tokens=tokens)


@router.post("/login", response_model=AuthResponse, summary="Sign in with email and password")
def login(payload: LoginRequest, db: Session = Depends(get_db)) -> AuthResponse:
    user, tokens = auth_service.authenticate(db, payload.email, payload.password)
    return AuthResponse(user=UserRead.from_user(user), tokens=tokens)


@router.post("/refresh", response_model=AuthResponse, summary="Exchange a refresh token")
def refresh(payload: RefreshRequest, db: Session = Depends(get_db)) -> AuthResponse:
    claims = decode_token(payload.refresh_token, expected_type="refresh")
    user, tokens = auth_service.refresh_session(db, int(claims["sub"]))
    return AuthResponse(user=UserRead.from_user(user), tokens=tokens)


@router.post(
    "/forgot-password",
    response_model=ForgotPasswordResponse,
    summary="Request a password reset link",
)
def forgot_password(
    payload: ForgotPasswordRequest, db: Session = Depends(get_db)
) -> ForgotPasswordResponse:
    token = auth_service.request_password_reset(db, payload.email)
    return ForgotPasswordResponse(
        message="If that address has an account, a reset link has been issued. It expires in 30 minutes.",
        dev_token=token,
    )


@router.post("/reset-password", status_code=status.HTTP_204_NO_CONTENT, summary="Set a new password")
def reset_password(payload: ResetPasswordRequest, db: Session = Depends(get_db)) -> None:
    auth_service.reset_password(db, payload.token, payload.password)


@router.post("/logout", status_code=status.HTTP_204_NO_CONTENT, summary="Sign out")
def logout(_: LogoutRequest | None = None, user: User = Depends(get_current_user)) -> None:
    """Tokens are stateless, so logout is a client-side discard.

    The endpoint exists so the frontend has one place to call, and so a future
    token-denylist can be added without changing the client contract.
    """
    return None
