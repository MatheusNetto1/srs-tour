from contextlib import nullcontext

import pytest
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.core.config import settings
from app.indicators.models import Indicator, IndicatorStatus
from app.reports.models import Report, ReportStatus
from scripts import seed
from scripts.seed_admin import seed_admin_user
from scripts.seed_content import INDICATORS, REPORTS, seed_indicators, seed_reports


@pytest.fixture(autouse=True)
def dev_environment(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setattr(settings, "app_env", "dev")
    monkeypatch.setattr(settings, "admin_email", None)
    monkeypatch.setattr(settings, "admin_password", None)


def _count(session: Session, model, **filters) -> int:
    stmt = select(func.count()).select_from(model)

    for column, value in filters.items():
        stmt = stmt.where(getattr(model, column) == value)

    return session.scalar(stmt)


def test_seed_indicators_creates_published_and_draft_rows(
    db_session: Session,
) -> None:
    seed_indicators(db_session)

    expected_published = sum(1 for item in INDICATORS if item["status"] == "published")
    expected_drafts = sum(1 for item in INDICATORS if item["status"] == "draft")

    assert (
        _count(db_session, Indicator, status=IndicatorStatus.PUBLISHED)
        == expected_published
    )
    assert (
        _count(db_session, Indicator, status=IndicatorStatus.DRAFT) == expected_drafts
    )


def test_seed_indicators_creates_series_with_slug_and_integer_period(
    db_session: Session,
) -> None:
    seed_indicators(db_session)

    indicator = db_session.scalar(
        select(Indicator).where(
            Indicator.slug == "meios-de-hospedagem",
            Indicator.period == 2026,
        )
    )

    assert indicator is not None
    assert indicator.status == IndicatorStatus.PUBLISHED
    assert _count(db_session, Indicator, slug="meios-de-hospedagem") == 3


def test_seed_indicators_is_idempotent(db_session: Session) -> None:
    seed_indicators(db_session)
    seed_indicators(db_session)

    assert _count(db_session, Indicator) == len(INDICATORS)


def test_seed_reports_creates_published_and_draft_rows(db_session: Session) -> None:
    seed_reports(db_session)

    expected_published = sum(1 for item in REPORTS if item["status"] == "published")
    expected_drafts = sum(1 for item in REPORTS if item["status"] == "draft")

    assert (
        _count(db_session, Report, status=ReportStatus.PUBLISHED.value)
        == expected_published
    )
    assert (
        _count(db_session, Report, status=ReportStatus.DRAFT.value) == expected_drafts
    )


def test_seed_reports_is_idempotent(db_session: Session) -> None:
    seed_reports(db_session)
    seed_reports(db_session)

    assert _count(db_session, Report) == len(REPORTS)


def test_select_seeders_includes_content_only_in_dev(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    assert seed.select_seeders() == [
        seed_admin_user,
        seed_indicators,
        seed_reports,
    ]

    monkeypatch.setattr(settings, "app_env", "production")

    assert seed.select_seeders() == [seed_admin_user]


def test_main_creates_content_in_dev(
    db_session: Session,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    monkeypatch.setattr(seed, "SessionLocal", lambda: nullcontext(db_session))

    seed.main()

    assert _count(db_session, Indicator) == len(INDICATORS)
    assert _count(db_session, Report) == len(REPORTS)


def test_main_skips_content_outside_dev_and_logs_it(
    db_session: Session,
    monkeypatch: pytest.MonkeyPatch,
    capsys: pytest.CaptureFixture[str],
) -> None:
    monkeypatch.setattr(settings, "app_env", "production")
    monkeypatch.setattr(seed, "SessionLocal", lambda: nullcontext(db_session))

    seed.main()

    assert _count(db_session, Indicator) == 0
    assert _count(db_session, Report) == 0
    assert "Seeders de conteúdo ignorados" in capsys.readouterr().out
