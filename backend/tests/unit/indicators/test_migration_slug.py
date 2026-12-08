import importlib.util
from pathlib import Path

from app.indicators.slug import slugify

MIGRATION = (
    Path(__file__).resolve().parents[3]
    / "alembic"
    / "versions"
    / "0006_indicators_contract.py"
)


def load_migration():
    spec = importlib.util.spec_from_file_location("indicators_contract", MIGRATION)

    assert spec is not None and spec.loader is not None

    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)

    return module


def test_migration_slugify_matches_the_application_slugify() -> None:
    migration = load_migration()
    names = [
        "Meios de hospedagem",
        "Serviços turísticos",
        "  Fluxo - estimado!! de visitantes  ",
        "x" * 255,
        ("palavra " * 40).strip(),
    ]

    for name in names:
        assert migration._slugify(name) == slugify(name)


def test_migration_slugify_truncates_to_the_slug_column_limit() -> None:
    slug = load_migration()._slugify("x" * 255)

    assert slug == "x" * 100
