"""Test fixtures.

Environment variables are set *before* the app is imported so the test run
talks to ``dilp_test`` and never to the development database.
"""

from __future__ import annotations

import os

os.environ["DATABASE_URL"] = os.environ.get(
    "TEST_DATABASE_URL", "postgresql+pg8000://postgres:12345@127.0.0.1:5432/dilp_test"
)
os.environ["SECRET_KEY"] = "test-secret-not-used-outside-tests"
os.environ["ENVIRONMENT"] = "test"

import pytest  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402
from sqlalchemy import select, text  # noqa: E402

import app.models  # noqa: F401,E402  (registers every table on Base.metadata)
from app.core.security import hash_password  # noqa: E402
from app.db.base import Base  # noqa: E402
from app.db.session import SessionLocal, engine  # noqa: E402
from app.main import app  # noqa: E402
from app.models.user import ROLE_KEYS, Role, User  # noqa: E402


@pytest.fixture(scope="session", autouse=True)
def _schema():
    Base.metadata.drop_all(engine)
    Base.metadata.create_all(engine)
    yield
    Base.metadata.drop_all(engine)


@pytest.fixture(autouse=True)
def clean_db(_schema):
    """A predictable starting point for every test."""
    with engine.begin() as conn:
        conn.execute(text("TRUNCATE TABLE users RESTART IDENTITY CASCADE"))
        conn.execute(text("TRUNCATE TABLE roles RESTART IDENTITY CASCADE"))

    db = SessionLocal()
    for key in ROLE_KEYS:
        db.add(Role(key=key, name=key.title(), description=f"{key} role"))
    db.commit()
    db.close()
    yield


@pytest.fixture
def client() -> TestClient:
    return TestClient(app)


@pytest.fixture
def db():
    session = SessionLocal()
    try:
        yield session
    finally:
        session.close()


@pytest.fixture
def make_user(db):
    def _make(email="learner@example.com", password="Password123", role="learner", active=True):
        user = User(
            email=email,
            full_name="Test Learner",
            password_hash=hash_password(password),
            is_active=active,
        )
        role_row = db.scalar(select(Role).where(Role.key == role))
        if role_row:
            user.roles.append(role_row)
        db.add(user)
        db.commit()
        db.refresh(user)
        return user

    return _make
