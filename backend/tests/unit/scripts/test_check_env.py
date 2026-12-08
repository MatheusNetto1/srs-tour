import ast
from pathlib import Path

import pytest

from scripts import check_env

EXAMPLE = (
    "APP_ENV=dev\n"
    "DATABASE_URL=postgresql+psycopg://u:p@localhost:5432/db\n"
    "TEST_DATABASE_URL=postgresql+psycopg://u:p@localhost:5432/db_test\n"
    "SECRET_KEY=change-me\n"
    "ADMIN_EMAIL=admin@example.com\n"
    "ADMIN_PASSWORD=admin-password-123\n"
)
CONFIG = check_env.BACKEND_DIR / "app" / "core" / "config.py"


def write(path: Path, text: str) -> Path:
    path.write_text(text, encoding="utf-8")

    return path


def run(tmp_path: Path, env_text: str | None) -> tuple[list[str], list[str]]:
    example = write(tmp_path / ".env.example", EXAMPLE)
    env = tmp_path / ".env"

    if env_text is not None:
        write(env, env_text)

    return check_env.missing_env_messages(env, example)


def test_complete_env_has_no_messages(tmp_path: Path) -> None:
    assert run(tmp_path, EXAMPLE) == ([], [])


def test_clean_clone_without_env_keeps_current_behavior(tmp_path: Path) -> None:
    assert run(tmp_path, None) == ([], [])


def test_missing_app_env_is_an_error_with_the_line_to_add(tmp_path: Path) -> None:
    env_text = EXAMPLE.replace("APP_ENV=dev\n", "")

    errors, warnings = run(tmp_path, env_text)

    assert warnings == []
    assert len(errors) == 1
    assert "APP_ENV" in errors[0]
    assert "production" in errors[0]
    assert errors[0].endswith("Acrescente a linha: APP_ENV=dev")


def test_missing_variables_without_a_default_are_errors(tmp_path: Path) -> None:
    env_text = "APP_ENV=dev\nTEST_DATABASE_URL=x\n"

    errors, _ = run(tmp_path, env_text)

    assert [
        name
        for name in ("DATABASE_URL", "SECRET_KEY")
        if any(name in e for e in errors)
    ] == [
        "DATABASE_URL",
        "SECRET_KEY",
    ]


def test_secret_key_hint_never_suggests_the_example_value(tmp_path: Path) -> None:
    errors, _ = run(tmp_path, "APP_ENV=dev\nDATABASE_URL=x\n")

    assert len(errors) == 1
    assert "change-me" not in errors[0]
    assert "token_urlsafe" in errors[0]


def test_missing_optional_variables_only_warn(tmp_path: Path) -> None:
    env_text = "APP_ENV=dev\nDATABASE_URL=x\nSECRET_KEY=" + "k" * 40 + "\n"

    errors, warnings = run(tmp_path, env_text)

    assert errors == []
    assert len(warnings) == 3
    assert any("TEST_DATABASE_URL" in w and "make test" in w for w in warnings)
    assert any("ADMIN_EMAIL=admin@example.com" in w for w in warnings)
    assert any("ADMIN_PASSWORD=admin-password-123" in w for w in warnings)


def test_comments_blank_lines_export_and_spaces_are_parsed(tmp_path: Path) -> None:
    env_text = (
        "# comentário\n\nexport APP_ENV = dev\n"
        "#DATABASE_URL=comentada\n"
        "SECRET_KEY=abc\n"
    )

    errors, _ = run(tmp_path, env_text)

    assert not any("APP_ENV" in e for e in errors)
    assert not any("SECRET_KEY" in e for e in errors)
    assert any("DATABASE_URL" in e for e in errors)


def test_env_with_bom_keeps_the_first_variable(tmp_path: Path) -> None:
    env_text = "\N{ZERO WIDTH NO-BREAK SPACE}" + EXAMPLE

    assert run(tmp_path, env_text) == ([], [])


def test_required_env_follows_config() -> None:
    """REQUIRED_ENV = campos sem padrão do Settings + APP_ENV (padrão `production`)."""
    tree = ast.parse(CONFIG.read_text(encoding="utf-8"))
    settings = next(
        node
        for node in ast.walk(tree)
        if isinstance(node, ast.ClassDef) and node.name == "Settings"
    )
    fields = {
        node.target.id: node.value
        for node in settings.body
        if isinstance(node, ast.AnnAssign) and isinstance(node.target, ast.Name)
    }
    without_default = {name.upper() for name, value in fields.items() if value is None}

    assert without_default <= set(check_env.REQUIRED_ENV)
    assert set(check_env.REQUIRED_ENV) - without_default == {"APP_ENV"}
    assert isinstance(fields["app_env"], ast.Constant)
    assert fields["app_env"].value == "production"


def test_real_example_and_requirements_agree() -> None:
    example = check_env.read_env_lines(check_env.EXAMPLE_FILE)

    assert set(check_env.REQUIRED_ENV) <= set(example)
    assert set(example) <= set(check_env.ENV_REASONS) | {
        "APP_NAME",
        "APP_VERSION",
        "ALGORITHM",
        "ACCESS_TOKEN_EXPIRE_MINUTES",
    }


@pytest.mark.parametrize("name", check_env.REQUIRED_ENV)
def test_every_required_variable_has_a_reason(name: str) -> None:
    assert name in check_env.ENV_REASONS


def point_at(monkeypatch: pytest.MonkeyPatch, tmp_path: Path, env_text: str) -> None:
    monkeypatch.setattr(check_env, "ENV_FILE", write(tmp_path / ".env", env_text))
    monkeypatch.setattr(
        check_env, "EXAMPLE_FILE", write(tmp_path / ".env.example", EXAMPLE)
    )


def test_env_only_blocks_on_error_without_checking_tools(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch, capsys: pytest.CaptureFixture
) -> None:
    point_at(monkeypatch, tmp_path, "DATABASE_URL=x\nSECRET_KEY=y\n")
    monkeypatch.setattr(check_env.sys, "argv", ["check_env.py", "--env-only"])
    monkeypatch.setattr(check_env, "build_tools", lambda: pytest.fail("checou tools"))

    assert check_env.main() == 1
    assert "[ERRO] backend/.env sem APP_ENV" in capsys.readouterr().out


def test_env_only_does_not_block_on_warnings(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch, capsys: pytest.CaptureFixture
) -> None:
    point_at(
        monkeypatch,
        tmp_path,
        "APP_ENV=dev\nDATABASE_URL=x\nSECRET_KEY=y\n",
    )
    monkeypatch.setattr(check_env.sys, "argv", ["check_env.py", "--env-only"])

    assert check_env.main() == 0
    assert "[aviso] backend/.env sem ADMIN_EMAIL" in capsys.readouterr().out
