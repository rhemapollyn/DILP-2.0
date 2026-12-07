"""Central application configuration.

Every value can be overridden by an environment variable or by backend/.env,
so no secret or machine-specific path is hard-coded in the codebase.
"""

from functools import lru_cache

from pydantic import field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
        case_sensitive=False,
    )

    # --- application ---
    app_name: str = "DILP Learning Platform API"
    app_version: str = "0.1.0"
    environment: str = "development"
    api_v1_prefix: str = "/api/v1"

    # --- security ---
    secret_key: str = "dev-only-secret-change-before-deploying"
    jwt_algorithm: str = "HS256"
    access_token_expire_minutes: int = 60
    refresh_token_expire_days: int = 14

    # --- database ---
    # pg8000 is a pure-Python driver: no compiled libpq/DLL needed on Windows.
    # Credentials never live in source. Put the real DATABASE_URL in backend/.env
    # (git-ignored); see .env.example for the shape.
    # Render (and most managed Postgres providers) hand out URLs such as
    # `postgres://...` or `postgresql://...`. Normalise them to the pg8000
    # driver so the same code runs locally and on Render without edits.
    database_url: str = "postgresql+pg8000://postgres@127.0.0.1:5432/dilp"
    database_echo: bool = False

    @field_validator("database_url", mode="before")
    @classmethod
    def _normalise_database_url(cls, value: object) -> object:
        if not isinstance(value, str):
            return value
        url = value.strip()
        if url.startswith("postgres://"):
            url = "postgresql://" + url[len("postgres://"):]
        if "://" in url:
            scheme, rest = url.split("://", 1)
            base = scheme.split("+", 1)[0]
            if base in {"postgresql", "postgres"}:
                url = f"{base}+pg8000://{rest}"
        return url

    # --- cors ---
    cors_origins: list[str] = [
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ]

    # --- AI tutor ---
    # OpenAI-compatible endpoint. The key is read from the environment (or
    # backend/.env); it is never sent to the browser. Without it the tutor route
    # answers 503 and the frontend uses its lesson-grounded offline answer.
    ai_base_url: str = "https://api.openai.com/v1"
    ai_model: str = "gpt-4o-mini"
    openai_api_key: str = ""

    # --- gamification defaults (overridable per track via platform_settings) ---
    learning_days_per_week: int = 4  # Monday to Thursday
    default_lesson_xp: int = 20
    default_practice_xp: int = 10

    @property
    def is_production(self) -> bool:
        return self.environment.strip().lower() in {"production", "prod"}


@lru_cache
def get_settings() -> Settings:
    """Cached accessor so settings are parsed once per process."""
    return Settings()


settings = get_settings()
