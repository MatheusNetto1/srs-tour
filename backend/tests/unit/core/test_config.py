import re
from pathlib import Path

import pytest
from pydantic import ValidationError

from app.core.config import EXAMPLE_ADMIN_PASSWORD, Settings

DATABASE_URL = "postgresql+psycopg://user:password@localhost/database"
STRONG_SECRET_KEY = "s" * 32
ENV_EXAMPLE = Path(__file__).resolve().parents[3] / ".env.example"


def test_rejects_weak_secret_key_when_app_env_is_missing(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    monkeypatch.delenv("APP_ENV", raising=False)

    with pytest.raises(ValidationError, match="SECRET_KEY deve ter pelo menos"):
        Settings(
            _env_file=None,
            database_url=DATABASE_URL,
            secret_key="change-me",
        )


def test_accepts_weak_secret_key_in_dev() -> None:
    settings = Settings(
        _env_file=None,
        app_env="dev",
        database_url=DATABASE_URL,
        secret_key="change-me",
    )

    assert settings.app_env == "dev"


def test_accepts_strong_secret_key_in_production(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    monkeypatch.delenv("APP_ENV", raising=False)
    monkeypatch.delenv("ACCESS_TOKEN_EXPIRE_MINUTES", raising=False)

    settings = Settings(
        _env_file=None,
        app_env="production",
        database_url=DATABASE_URL,
        secret_key="s" * 32,
    )

    assert settings.access_token_expire_minutes == 480


@pytest.mark.parametrize("admin_password", ["admin-password-123", "short-pass"])
def test_rejects_weak_admin_password_when_app_env_is_missing(
    monkeypatch: pytest.MonkeyPatch,
    admin_password: str,
) -> None:
    monkeypatch.delenv("APP_ENV", raising=False)

    with pytest.raises(ValidationError, match="ADMIN_PASSWORD deve ter pelo menos"):
        Settings(
            _env_file=None,
            database_url=DATABASE_URL,
            secret_key=STRONG_SECRET_KEY,
            admin_password=admin_password,
        )


def test_accepts_example_admin_password_in_dev() -> None:
    settings = Settings(
        _env_file=None,
        app_env="dev",
        database_url=DATABASE_URL,
        secret_key="change-me",
        admin_password="admin-password-123",
    )

    assert settings.admin_password == "admin-password-123"


def test_accepts_strong_admin_password_in_production() -> None:
    settings = Settings(
        _env_file=None,
        app_env="production",
        database_url=DATABASE_URL,
        secret_key=STRONG_SECRET_KEY,
        admin_password="a-strong-password-42",
    )

    assert settings.admin_password == "a-strong-password-42"


def test_example_admin_password_matches_env_example() -> None:
    match = re.search(
        r"^ADMIN_PASSWORD=(.*)$",
        ENV_EXAMPLE.read_text(encoding="utf-8"),
        re.MULTILINE,
    )

    assert match is not None
    assert match.group(1).strip() == EXAMPLE_ADMIN_PASSWORD
