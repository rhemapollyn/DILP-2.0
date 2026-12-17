"""Phase 1 exit tests: registration, login, tokens, guards and hashing."""

from __future__ import annotations

from sqlalchemy import select

from app.models.user import User

REGISTER = {
    "email": "amina@example.com",
    "full_name": "Amina Yusuf",
    "password": "Learning123",
}


def _register(client, **overrides):
    payload = {**REGISTER, **overrides}
    return client.post("/api/v1/auth/register", json=payload)


def test_health_reports_database(client):
    response = client.get("/api/v1/health")
    assert response.status_code == 200
    body = response.json()
    assert body["status"] == "ok"
    assert body["database"] == "ok"


def test_register_returns_user_and_tokens(client):
    response = _register(client)
    assert response.status_code == 201, response.text

    body = response.json()
    assert body["user"]["email"] == "amina@example.com"
    assert body["user"]["full_name"] == "Amina Yusuf"
    assert body["user"]["roles"] == ["learner"]
    assert body["tokens"]["access_token"]
    assert body["tokens"]["refresh_token"]
    assert body["tokens"]["token_type"] == "bearer"
    # credentials must never come back
    assert "password" not in response.text.lower()


def test_register_rejects_duplicate_email(client):
    assert _register(client).status_code == 201

    response = _register(client, email="AMINA@example.com")  # case-insensitive duplicate
    assert response.status_code == 409
    assert response.json()["error"]["code"] == "email_taken"


def test_register_rejects_weak_password(client):
    response = _register(client, password="passwordonly")
    assert response.status_code == 422
    assert response.json()["error"]["code"] == "validation_failed"


def test_password_is_hashed_in_database(client, db):
    _register(client)
    user = db.scalar(select(User).where(User.email == "amina@example.com"))
    assert user is not None
    assert user.password_hash != REGISTER["password"]
    assert user.password_hash.startswith("$argon2")


def test_login_success_and_failure(client):
    _register(client)

    ok = client.post("/api/v1/auth/login", json={"email": "amina@example.com", "password": "Learning123"})
    assert ok.status_code == 200
    assert ok.json()["user"]["email"] == "amina@example.com"

    wrong = client.post("/api/v1/auth/login", json={"email": "amina@example.com", "password": "WrongPass123"})
    assert wrong.status_code == 401
    assert wrong.json()["error"]["code"] == "invalid_credentials"

    unknown = client.post("/api/v1/auth/login", json={"email": "nobody@example.com", "password": "Learning123"})
    assert unknown.status_code == 401
    # identical message: the endpoint must not reveal which accounts exist
    assert unknown.json()["error"]["message"] == wrong.json()["error"]["message"]


def test_inactive_account_cannot_sign_in(client, make_user):
    make_user(active=False)
    response = client.post("/api/v1/auth/login", json={"email": "learner@example.com", "password": "Password123"})
    assert response.status_code == 403
    assert response.json()["error"]["code"] == "account_inactive"


def test_me_requires_and_accepts_token(client):
    tokens = _register(client).json()["tokens"]

    anonymous = client.get("/api/v1/users/me")
    assert anonymous.status_code == 401
    assert anonymous.json()["error"]["code"] == "missing_token"

    authorised = client.get("/api/v1/users/me", headers={"Authorization": f"Bearer {tokens['access_token']}"})
    assert authorised.status_code == 200
    assert authorised.json()["email"] == "amina@example.com"


def test_garbage_token_is_rejected(client):
    response = client.get("/api/v1/users/me", headers={"Authorization": "Bearer not-a-real-token"})
    assert response.status_code == 401
    assert response.json()["error"]["code"] == "invalid_token"


def test_refresh_token_cannot_be_used_as_access_token(client):
    tokens = _register(client).json()["tokens"]
    response = client.get("/api/v1/users/me", headers={"Authorization": f"Bearer {tokens['refresh_token']}"})
    assert response.status_code == 401
    assert response.json()["error"]["code"] == "invalid_token_type"


def test_refresh_issues_new_tokens(client):
    tokens = _register(client).json()["tokens"]
    response = client.post("/api/v1/auth/refresh", json={"refresh_token": tokens["refresh_token"]})
    assert response.status_code == 200
    body = response.json()
    assert body["tokens"]["access_token"]
    assert body["user"]["email"] == "amina@example.com"


def test_role_guard_blocks_learner_from_admin_area(client):
    """`require_roles` must reject a learner on a facilitator/admin route."""
    from fastapi import Depends, FastAPI
    from fastapi.testclient import TestClient

    from app.api.deps import require_roles
    from app.core.errors import register_exception_handlers

    probe = FastAPI()
    register_exception_handlers(probe)
    probe.add_api_route(
        "/staff-only",
        lambda user=Depends(require_roles("facilitator", "admin")): {"ok": True},
        methods=["GET"],
    )

    tokens = _register(client).json()["tokens"]
    headers = {"Authorization": f"Bearer {tokens['access_token']}"}

    with TestClient(probe) as probe_client:
        denied = probe_client.get("/staff-only", headers=headers)

    assert denied.status_code == 403
    assert denied.json()["error"]["code"] == "role_required"


def test_demo_local_domain_can_register_and_sign_in(client):
    """Seeded demo accounts use @dilp.local, so the API must accept it."""
    created = _register(client, email="demo.learner@dilp.local")
    assert created.status_code == 201, created.text

    login = client.post(
        "/api/v1/auth/login",
        json={"email": "Demo.Learner@DILP.local", "password": REGISTER["password"]},
    )
    assert login.status_code == 200, login.text
    assert login.json()["user"]["email"] == "demo.learner@dilp.local"


def test_invalid_email_is_rejected(client):
    response = _register(client, email="not-an-email")
    assert response.status_code == 422


def test_google_sign_in_creates_then_reuses_account(client, monkeypatch):
    from app.services import google_auth

    claims = {
        "sub": "google-123",
        "email": "ada@gmail.com",
        "email_verified": "true",
        "name": "Ada Lovelace",
    }
    monkeypatch.setattr(google_auth, "verify_google_id_token", lambda token: claims)

    first = client.post("/api/v1/auth/google", json={"id_token": "x" * 30})
    assert first.status_code == 200, first.text
    assert first.json()["user"]["email"] == "ada@gmail.com"
    assert first.json()["user"]["full_name"] == "Ada Lovelace"

    second = client.post("/api/v1/auth/google", json={"id_token": "y" * 30})
    assert second.status_code == 200
    assert second.json()["user"]["id"] == first.json()["user"]["id"]


def test_google_sign_in_links_existing_email(client, monkeypatch):
    from app.services import google_auth

    _register(client, email="amina@example.com")
    claims = {"sub": "google-999", "email": "amina@example.com", "email_verified": "true"}
    monkeypatch.setattr(google_auth, "verify_google_id_token", lambda token: claims)

    response = client.post("/api/v1/auth/google", json={"id_token": "z" * 30})
    assert response.status_code == 200, response.text
    assert response.json()["user"]["email"] == "amina@example.com"


def test_google_sign_in_rejects_bad_token(client, monkeypatch):
    from app.core.errors import UnauthorizedError
    from app.services import google_auth

    def reject(token):
        raise UnauthorizedError("Google sign-in could not be verified.", code="google_token_invalid")

    monkeypatch.setattr(google_auth, "verify_google_id_token", reject)
    response = client.post("/api/v1/auth/google", json={"id_token": "x" * 30})
    assert response.status_code == 401
    assert response.json()["error"]["code"] == "google_token_invalid"


def test_forgot_password_sends_email_when_configured(client, monkeypatch, make_user):
    from app.core.config import settings
    from app.services import email_service

    sent = {}
    monkeypatch.setattr(settings, "smtp_username", "mailer@example.com")
    monkeypatch.setattr(settings, "smtp_password", "app-password")
    monkeypatch.setattr(
        email_service, "send_email", lambda to, subject, body: sent.update(to=to, body=body) or True
    )
    make_user()

    known = client.post("/api/v1/auth/forgot-password", json={"email": "learner@example.com"})
    unknown = client.post("/api/v1/auth/forgot-password", json={"email": "nobody@example.com"})
    assert known.status_code == 200 and unknown.status_code == 200
    assert known.json()["message"] == unknown.json()["message"]
    # With email delivery on, the link must never come back in the response.
    assert known.json()["dev_token"] is None
    assert unknown.json()["dev_token"] is None


def test_tracks_endpoint_lists_seeded_tracks(client, db):
    from app.models.curriculum import Track

    db.add(Track(slug="backend-development", name="Backend Development", position=1))
    db.commit()

    response = client.get("/api/v1/tracks")
    assert response.status_code == 200
    assert [t["slug"] for t in response.json()] == ["backend-development"]
