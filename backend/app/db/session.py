"""Engine and session factory.

The engine is created once per process. ``pool_pre_ping`` keeps long-running
dev servers healthy after the database restarts.

Managed Postgres providers (Render, Heroku, ...) hand out URLs that carry an
``sslmode`` query parameter and require TLS. pg8000 does not parse that
parameter itself, so we translate it into a ``ssl_context`` connect arg here
and strip it from the URL before handing it to SQLAlchemy.
"""

from __future__ import annotations

import ssl
from collections.abc import Iterator
from urllib.parse import parse_qs, urlencode, urlparse, urlunparse

from sqlalchemy import create_engine
from sqlalchemy.orm import Session, sessionmaker

from app.core.config import settings


def prepare_database_url(url: str) -> tuple[str, dict]:
    """Return (url, connect_args) with scheme normalised and sslmode handled."""
    url = url.strip()
    if url.startswith("postgres://"):
        url = "postgresql://" + url[len("postgres://"):]
    if "://" in url:
        scheme, rest = url.split("://", 1)
        base = scheme.split("+", 1)[0]
        if base in {"postgresql", "postgres"}:
            url = f"{base}+pg8000://{rest}"
    parsed = urlparse(url)
    params = parse_qs(parsed.query, keep_blank_values=True)
    sslmode_values = params.pop("sslmode", [])
    sslmode = (sslmode_values[0] if sslmode_values else "").lower()

    # Managed-database connection strings carry parameters that libpq knows
    # about but pg8000 does not accept: passing them straight through makes the
    # driver raise ``TypeError: connect() got an unexpected keyword argument``
    # on the very first query. Drop them and rely on the ssl_context below.
    for unsupported in (
        "pgbouncer",
        "connection_limit",
        "connect_timeout",
        "pool_timeout",
        "socket_timeout",
        "ssl",
        "sslaccept",
        "sslrootcert",
        "statement_cache_size",
        "schema",
    ):
        params.pop(unsupported, None)

    # Managed providers (Render, Neon, Heroku) require TLS but do not always put
    # sslmode in the connection string, so default to TLS for any host that is
    # not on this machine.
    host = (parsed.hostname or "").lower()
    if not sslmode and host and host not in {"localhost", "127.0.0.1", "::1", "0.0.0.0"}:
        sslmode = "require"

    new_query = urlencode({k: v[0] if len(v) == 1 else v for k, v in params.items()})
    clean_url = urlunparse(parsed._replace(query=new_query))

    connect_args: dict = {}
    if sslmode in {"require", "prefer", "verify-ca", "verify-full", "true", "1"}:
        if sslmode in {"verify-ca", "verify-full"}:
            context = ssl.create_default_context()
        else:
            # Render/Heroku style: TLS without strict hostname verification,
            # which keeps internal hostnames working.
            context = ssl.create_default_context()
            context.check_hostname = False
            context.verify_mode = ssl.CERT_NONE
        connect_args["ssl_context"] = context

    return clean_url, connect_args


database_url, _connect_args = prepare_database_url(settings.database_url)

engine = create_engine(
    database_url,
    echo=settings.database_echo,
    pool_pre_ping=True,
    future=True,
    connect_args=_connect_args,
)

SessionLocal = sessionmaker(bind=engine, autoflush=False, autocommit=False, expire_on_commit=False)


def get_db() -> Iterator[Session]:
    """FastAPI dependency: one session per request, always closed."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()