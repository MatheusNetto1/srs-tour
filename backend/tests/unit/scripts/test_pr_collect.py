import pytest

from scripts import pr_collect
from scripts.check_pr_conventions import Commit

LONG_SUBJECT = (
    "feat(frontend): " + "adiciona a seção Cadastur e FNRH Digital " * 2
).strip()
HEAD = "a" * 40


def test_the_regression_subject_really_exceeds_the_limit() -> None:
    assert len(LONG_SUBJECT) > 72


def test_conventions_section_flags_a_subject_over_72_characters() -> None:
    lines = pr_collect.conventions_section(
        None, None, None, [Commit(HEAD, LONG_SUBJECT)], False
    )
    text = "\n".join(lines)

    assert "[ERRO]" in text
    assert f"{len(LONG_SUBJECT)} caracteres" in text
    assert "**OK**" not in text


def test_commits_section_shows_the_full_subject() -> None:
    lines = pr_collect.commits_section([Commit(HEAD, LONG_SUBJECT)])

    assert LONG_SUBJECT.strip() in "\n".join(lines)


def view_commit(headline: str, body: str = "") -> dict:
    return {"oid": HEAD, "messageHeadline": headline, "messageBody": body}


def api_page(message: str) -> list[dict]:
    return [{"sha": HEAD, "commit": {"message": message}}]


def test_pr_commits_use_the_full_message_not_the_truncated_headline(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    truncated = LONG_SUBJECT[:71] + "…"
    monkeypatch.setattr(
        pr_collect, "gh_json", lambda *args: api_page(LONG_SUBJECT + "\n\ncorpo")
    )

    commits, notices = pr_collect.pr_commits(28, [view_commit(truncated)])

    assert [c.subject for c in commits] == [LONG_SUBJECT]
    assert notices == []

    section = "\n".join(
        pr_collect.conventions_section(None, None, None, commits, False)
    )

    assert "[ERRO]" in section


def test_pr_commits_fall_back_with_a_warning_when_the_api_fails(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    monkeypatch.setattr(pr_collect, "gh_json", lambda *args: None)

    commits, notices = pr_collect.pr_commits(28, [view_commit("feat: curto")])

    assert commits[0].subject == "feat: curto"
    assert len(notices) == 1
    assert "não foi verificado" in notices[0]
    assert HEAD[:7] in notices[0]


def test_pr_commits_paginate(monkeypatch: pytest.MonkeyPatch) -> None:
    pages = {
        1: [
            {"sha": f"{i:040d}", "commit": {"message": f"feat: c{i}"}}
            for i in range(pr_collect.COMMITS_PAGE_SIZE)
        ],
        2: api_page("feat: último"),
    }
    calls: list[str] = []

    def fake(*args: str) -> list[dict]:
        calls.append(args[1])

        return pages[int(args[1].rsplit("page=", 1)[1])]

    monkeypatch.setattr(pr_collect, "gh_json", fake)
    view = [view_commit("x"), {**view_commit("y"), "oid": f"{3:040d}"}]

    commits, notices = pr_collect.pr_commits(28, view)

    assert len(calls) == 2
    assert notices == []
    assert [c.subject for c in commits] == ["feat: último", "feat: c3"]


def test_untrusted_block_truncates_only_when_asked() -> None:
    text = "x" * (pr_collect.BODY_LIMIT + 10)

    assert "truncado" in "\n".join(pr_collect.untrusted_block(text))
    assert "truncado" not in "\n".join(pr_collect.untrusted_block(text, limit=None))
