import argparse
import subprocess
from pathlib import Path

import pytest

from scripts import pr_publish
from scripts.check_pr_conventions import TYPE_MAP, Commit

TITLE = "[Infra] [Feature] Adiciona a skill publicar-pr"
BRANCH = "mn/feat/skill-publicar-pr"
CLEAN_BODY = "## O que muda\n\n- Adiciona a skill.\n"
REMOTE = "https://github.com/MatheusNetto1/srs-tour.git"
PR_URL = "https://github.com/MatheusNetto1/srs-tour/pull/31"


def test_type_map_matches_types_and_commit_types() -> None:
    assert TYPE_MAP["Feature"] == "feat"
    assert TYPE_MAP["CI"] == "ci"
    assert len(TYPE_MAP) == 7


def test_parse_status_reads_staged_unstaged_untracked_and_renames() -> None:
    text = (
        " M backend/app/core/errors.py\n"
        "A  backend/tests/new.py\n"
        "MM Makefile\n"
        "R  old/name.md -> docs/new.md\n"
        "?? backend/scripts/novo.py\n"
        " D removido.txt\n"
    )

    entries = {e.path: e for e in pr_publish.parse_status(text)}

    assert entries["backend/app/core/errors.py"].unstaged == "M"
    assert entries["backend/app/core/errors.py"].staged == ""
    assert entries["backend/tests/new.py"].staged == "A"
    assert entries["Makefile"].staged == "M"
    assert entries["Makefile"].unstaged == "M"
    assert "docs/new.md" in entries
    assert entries["backend/scripts/novo.py"].untracked
    assert entries["removido.txt"].unstaged == "D"


def test_flag_files_marks_what_should_not_be_pushed() -> None:
    entries = pr_publish.parse_status(
        "?? backend/.env\n"
        "?? backend/.env.example\n"
        "?? frontend/src/api/schema.d.ts\n"
        " M frontend/package-lock.json\n"
        "?? frontend/dist/index.js\n"
        "?? .dev/notas.md\n"
        " M backend/app/core/errors.py\n"
        "?? chaves/id_rsa\n"
    )

    flags = pr_publish.flag_files(entries)

    assert "backend/.env" in flags
    assert "backend/.env.example" not in flags
    assert "frontend/src/api/schema.d.ts" in flags
    assert any("lockfile" in r for r in flags["frontend/package-lock.json"])
    assert "frontend/dist/index.js" in flags
    assert ".dev/notas.md" in flags
    assert "chaves/id_rsa" in flags
    assert "backend/app/core/errors.py" not in flags


def test_lockfile_with_its_manifest_is_not_flagged() -> None:
    entries = pr_publish.parse_status(
        " M frontend/package-lock.json\n M frontend/package.json\n"
    )

    assert pr_publish.flag_files(entries) == {}


@pytest.mark.parametrize(
    ("paths", "expected"),
    [
        ([], None),
        (["backend/app/reports/router.py", "backend/tests/x.py"], "Backend"),
        (["frontend/src/App.tsx"], "Frontend"),
        (["backend/app/a.py", "frontend/src/b.tsx"], "Fullstack"),
        (["README.md", "CONTRIBUTING.md"], "Docs"),
        ([".github/workflows/x.yml", "Makefile", "backend/scripts/a.py"], "Infra"),
        (["AGENTS.md", "Makefile"], "Infra"),
        (
            [
                "backend/scripts/pr_publish.py",
                "backend/tests/unit/scripts/test_pr_publish.py",
                ".agents/skills/publicar-pr/SKILL.md",
                "AGENTS.md",
                "CONTRIBUTING.md",
            ],
            "Infra",
        ),
        (["backend/tests/unit/scripts/test_x.py"], "Infra"),
        (["backend/tests/unit/scripts/test_x.py", "backend/app/a.py"], "Backend"),
        (["backend/tests/unit/core/test_security.py"], "Backend"),
        (["backend/tests/integration/tourism/test_x.py"], "Backend"),
    ],
)
def test_suggest_area(paths: list[str], expected: str | None) -> None:
    assert pr_publish.suggest_area(paths) == expected


def test_suggest_tests_points_to_test_scripts_for_repository_scripts() -> None:
    scripts = ["backend/scripts/pr_publish.py", "AGENTS.md"]
    docs_only = ["AGENTS.md", "Makefile"]
    product = ["backend/scripts/a.py", "backend/app/a.py"]

    assert pr_publish.suggest_tests(scripts, "Infra") == "make test-scripts"
    assert pr_publish.suggest_tests(docs_only, "Infra") is None
    assert pr_publish.suggest_tests(product, "Backend") is None
    assert pr_publish.suggest_tests([], None) is None


def test_suggest_type_from_commit_types() -> None:
    kind, counts = pr_publish.suggest_type(["feat(a): x", "feat: y"])

    assert kind == "Feature"
    assert counts == {"Feature": 2}

    kind, counts = pr_publish.suggest_type(["feat(a): x", "test(a): y", "lixo"])

    assert kind is None
    assert counts == {"Feature": 1, "Test": 1}
    assert pr_publish.suggest_type([]) == (None, {})


def test_type_warnings_when_title_and_branch_types_differ() -> None:
    assert pr_publish.type_warnings(TITLE, BRANCH) == []
    assert pr_publish.type_warnings(TITLE, "mn/fix/skill-publicar-pr")
    assert pr_publish.type_warnings(None, BRANCH) == []
    assert pr_publish.type_warnings("título inválido", BRANCH) == []


@pytest.mark.parametrize(
    "url",
    [
        "https://github.com/MatheusNetto1/srs-tour.git",
        "https://github.com/MatheusNetto1/srs-tour",
        "git@github.com:MatheusNetto1/srs-tour.git",
    ],
)
def test_repo_slug(url: str) -> None:
    assert pr_publish.repo_slug(url) == "MatheusNetto1/srs-tour"


def test_repo_slug_of_non_github_remote_is_none() -> None:
    assert pr_publish.repo_slug("https://gitlab.com/a/b.git") is None


def test_body_path_problem(tmp_path: Path) -> None:
    ok = tmp_path / "body.md"
    ok.write_text("Descrição com acentuação: ação.", encoding="utf-8")
    bad = tmp_path / "latin.md"
    bad.write_bytes("ação".encode("latin-1"))
    inside = pr_publish.ROOT_DIR / "README.md"

    assert pr_publish.body_path_problem(ok) is None
    assert "não existe" in (pr_publish.body_path_problem(tmp_path / "x.md") or "")
    assert "UTF-8" in (pr_publish.body_path_problem(bad) or "")
    assert "fora do repositório" in (pr_publish.body_path_problem(inside) or "")


def test_commands_never_force_and_support_draft(tmp_path: Path) -> None:
    body_file = tmp_path / "b.md"
    push = pr_publish.push_command(BRANCH)
    create = pr_publish.create_command("develop", BRANCH, TITLE, body_file, True)
    plain = pr_publish.create_command("develop", BRANCH, TITLE, body_file, False)

    assert push == ["git", "push", "-u", "origin", BRANCH]
    flags = [part for part in push + create if part.startswith("-")]

    assert not any("force" in flag or flag == "-f" for flag in flags)
    assert create[:3] == ["gh", "pr", "create"]
    assert "--draft" in create
    assert "--draft" not in plain


def test_show_quotes_titles_with_spaces_and_accents() -> None:
    shown = pr_publish.show(["gh", "--title", "[A] [B] Título com ação"])

    assert shown == 'gh --title "[A] [B] Título com ação"'


# ------------------------------------------
# publish (sem rede, sem git de verdade)
# ------------------------------------------


class Env:
    """Substitui git, gh e subprocess; registra o que seria executado."""

    def __init__(self) -> None:
        self.ran: list[list[str]] = []
        self.push_code = 0
        self.create_code = 0
        self.gh_ok = True
        self.existing_pr: dict | None = None


@pytest.fixture
def env(monkeypatch: pytest.MonkeyPatch) -> Env:
    state = Env()
    commits = [Commit("a" * 40, "feat(skills): adiciona a skill publicar-pr")]
    conventions, collect = pr_publish.conventions, pr_publish.collect

    monkeypatch.setattr(conventions, "current_branch", lambda: BRANCH)
    monkeypatch.setattr(conventions, "resolve_base", lambda base: f"origin/{base}")
    monkeypatch.setattr(conventions, "read_commits", lambda _range: commits)
    monkeypatch.setattr(collect, "gh_ready", lambda: (state.gh_ok, "sem gh"))
    monkeypatch.setattr(collect, "git_out", lambda *args: REMOTE)
    monkeypatch.setattr(collect, "gh_json", lambda *args: state.existing_pr)

    def fake_run(command: list[str]) -> subprocess.CompletedProcess[str]:
        state.ran.append(command)
        is_push = command[0] == "git"
        code = state.push_code if is_push else state.create_code
        out = "" if is_push else PR_URL + "\n"

        return subprocess.CompletedProcess(command, code, out, "")

    monkeypatch.setattr(pr_publish, "run", fake_run)

    return state


def publish_args(body_file: Path, **overrides: object) -> argparse.Namespace:
    values = {
        "base": "develop",
        "title": TITLE,
        "body_file": str(body_file),
        "draft": False,
        "dry_run": False,
        "head": None,
        "update_existing": False,
    }

    return argparse.Namespace(**{**values, **overrides})


@pytest.fixture
def body(tmp_path: Path) -> Path:
    path = tmp_path / "pr-body.md"
    path.write_text(CLEAN_BODY, encoding="utf-8")

    return path


def test_publish_pushes_then_creates_pr_and_removes_body(
    env: Env, body: Path, capsys: pytest.CaptureFixture[str]
) -> None:
    code = pr_publish.publish(publish_args(body))

    assert code == 0
    assert [c[:2] for c in env.ran] == [["git", "push"], ["gh", "pr"]]
    assert env.ran[0] == ["git", "push", "-u", "origin", BRANCH]
    assert f"PR criado: {PR_URL}" in capsys.readouterr().out
    assert not body.exists()


def test_publish_dry_run_executes_nothing(
    env: Env, body: Path, capsys: pytest.CaptureFixture[str]
) -> None:
    code = pr_publish.publish(publish_args(body, dry_run=True, draft=True))
    output = capsys.readouterr().out

    assert code == 0
    assert env.ran == []
    assert f"git push -u origin {BRANCH}" in output
    assert "gh pr create" in output
    assert "--draft" in output
    assert "compare/develop..." in output
    assert body.exists()


def test_publish_without_gh_only_prints_commands(
    env: Env, body: Path, capsys: pytest.CaptureFixture[str]
) -> None:
    env.gh_ok = False

    assert pr_publish.publish(publish_args(body)) == 0
    assert env.ran == []
    assert "gh pr create" in capsys.readouterr().out


def test_publish_with_existing_pr_only_pushes(
    env: Env, body: Path, capsys: pytest.CaptureFixture[str]
) -> None:
    env.existing_pr = {"number": 31, "state": "OPEN", "url": PR_URL}

    assert pr_publish.publish(publish_args(body)) == 0
    assert [c[0] for c in env.ran] == ["git"]
    assert "já existe" in capsys.readouterr().out


def open_pr(title: str = "[Infra] [Feature] Título antigo", text: str = "Corpo antigo"):
    return {"number": 31, "state": "OPEN", "url": PR_URL, "title": title, "body": text}


def test_publish_with_existing_pr_says_what_differs_and_does_not_edit(
    env: Env, body: Path, capsys: pytest.CaptureFixture[str]
) -> None:
    env.existing_pr = open_pr()

    assert pr_publish.publish(publish_args(body)) == 0

    output = capsys.readouterr().out
    assert [c[:2] for c in env.ran] == [["git", "push"]]
    assert "o título e o corpo difere(m)" in output
    assert "--update-existing" in output


def test_publish_with_existing_pr_already_equal_says_so(
    env: Env, body: Path, capsys: pytest.CaptureFixture[str]
) -> None:
    env.existing_pr = open_pr(TITLE, CLEAN_BODY.replace("\n", "\r\n"))

    assert pr_publish.publish(publish_args(body)) == 0
    assert "já estão iguais" in capsys.readouterr().out


def test_update_existing_edits_title_and_body_without_pushing(
    env: Env, body: Path, capsys: pytest.CaptureFixture[str]
) -> None:
    env.existing_pr = open_pr()

    assert pr_publish.publish(publish_args(body, update_existing=True)) == 0
    assert env.ran == [
        ["gh", "pr", "edit", "31", "--title", TITLE, "--body-file", str(body)]
    ]
    assert "PR atualizado" in capsys.readouterr().out
    assert not body.exists()


def test_update_existing_without_changes_edits_nothing(
    env: Env, body: Path, capsys: pytest.CaptureFixture[str]
) -> None:
    env.existing_pr = open_pr(TITLE, CLEAN_BODY)

    assert pr_publish.publish(publish_args(body, update_existing=True)) == 0
    assert env.ran == []
    assert "já está atualizado" in capsys.readouterr().out


@pytest.mark.parametrize("existing", [None, {"number": 3, "state": "MERGED"}])
def test_update_existing_fails_without_an_open_pr(
    env: Env, body: Path, existing: dict | None
) -> None:
    env.existing_pr = existing

    assert pr_publish.publish(publish_args(body, update_existing=True)) == 1
    assert env.ran == []


def test_update_existing_dry_run_and_no_gh_only_print_the_command(
    env: Env, body: Path, capsys: pytest.CaptureFixture[str]
) -> None:
    assert (
        pr_publish.publish(publish_args(body, update_existing=True, dry_run=True)) == 0
    )
    env.gh_ok = False
    assert pr_publish.publish(publish_args(body, update_existing=True)) == 0

    output = capsys.readouterr().out
    assert env.ran == []
    assert output.count(f"gh pr edit {BRANCH} --title") == 2
    assert "git push" not in output


def test_update_existing_validates_like_publish(env: Env, body: Path) -> None:
    env.existing_pr = open_pr()
    body.write_text(CLEAN_BODY + "\nGenerated with Claude Code\n", encoding="utf-8")

    assert pr_publish.publish(publish_args(body, update_existing=True)) == 1
    assert pr_publish.publish(publish_args(body, update_existing=True, title="x")) == 1
    assert env.ran == []


def test_update_existing_rejects_draft(env: Env, body: Path) -> None:
    env.existing_pr = open_pr()

    assert pr_publish.publish(publish_args(body, update_existing=True, draft=True)) == 1
    assert env.ran == []


def test_edit_command_never_forces_or_touches_commits(tmp_path: Path) -> None:
    command = pr_publish.edit_command("31", TITLE, tmp_path / "b.md")

    assert command[:3] == ["gh", "pr", "edit"]
    assert not any("force" in part for part in command if part.startswith("-"))


def test_state_shows_the_current_title_and_full_body_of_the_open_pr(
    env: Env,
    monkeypatch: pytest.MonkeyPatch,
    capsys: pytest.CaptureFixture[str],
) -> None:
    long_body = "linha\n" * 1500 + "Depois do merge: rodar `make seed`."
    env.existing_pr = {
        **open_pr(text=long_body),
        "isDraft": False,
        "baseRefName": "develop",
    }
    monkeypatch.setattr(
        pr_publish.conventions,
        "git",
        lambda *args: subprocess.CompletedProcess(args, 0, "", ""),
    )
    monkeypatch.setattr(pr_publish, "stack_candidates", lambda *_args: [])
    monkeypatch.setattr(
        pr_publish.collect,
        "git_out",
        lambda *args: (
            "0 1"
            if args[0] == "rev-list" and "--left-right" in args
            else (REMOTE if args[0] == "remote" else None)
        ),
    )

    assert pr_publish.state(argparse.Namespace(base="develop", head=None)) == 0

    output = capsys.readouterr().out
    assert "Título atual: `[Infra] [Feature] Título antigo`" in output
    assert "Depois do merge: rodar `make seed`." in output
    assert "truncado" not in output
    assert "--update-existing" in output


def test_publish_stops_when_push_fails(env: Env, body: Path) -> None:
    env.push_code = 1

    assert pr_publish.publish(publish_args(body)) == 1
    assert [c[0] for c in env.ran] == ["git"]


def test_publish_reports_failed_create_after_push(
    env: Env, body: Path, capsys: pytest.CaptureFixture[str]
) -> None:
    env.create_code = 1

    assert pr_publish.publish(publish_args(body)) == 1
    assert "O push foi feito" in capsys.readouterr().out
    assert body.exists()


@pytest.mark.parametrize(
    "title",
    [
        "feat: título de commit no lugar do de PR",
        TITLE + " ",
    ],
)
def test_publish_refuses_invalid_title_before_any_command(
    env: Env, body: Path, title: str
) -> None:
    assert pr_publish.publish(publish_args(body, title=title)) == 1
    assert env.ran == []


def test_publish_refuses_ai_attribution_in_body(env: Env, body: Path) -> None:
    body.write_text(CLEAN_BODY + "\nGenerated with Claude Code\n", encoding="utf-8")

    assert pr_publish.publish(publish_args(body)) == 1
    assert env.ran == []


@pytest.mark.parametrize("branch", ["develop", "main", "feature/errada"])
def test_publish_refuses_protected_or_invalid_branch(
    env: Env, body: Path, monkeypatch: pytest.MonkeyPatch, branch: str
) -> None:
    monkeypatch.setattr(pr_publish.conventions, "current_branch", lambda: branch)

    assert pr_publish.publish(publish_args(body)) == 1
    assert env.ran == []


def test_publish_refuses_body_inside_repository(env: Env) -> None:
    inside = pr_publish.ROOT_DIR / "README.md"

    assert pr_publish.publish(publish_args(inside)) == 1
    assert env.ran == []


def test_publish_refuses_commit_with_ai_attribution(
    env: Env, body: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    message = "feat(x): y\n\nCo-Authored-By: Claude <noreply@anthropic.com>"
    bad = [Commit("b" * 40, message)]
    monkeypatch.setattr(pr_publish.conventions, "read_commits", lambda _range: bad)

    assert pr_publish.publish(publish_args(body)) == 1
    assert env.ran == []


def test_publish_refuses_when_there_are_no_commits(
    env: Env, body: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    monkeypatch.setattr(pr_publish.conventions, "read_commits", lambda _range: [])

    assert pr_publish.publish(publish_args(body)) == 1
    assert env.ran == []


OTHER = "mn/feat/skill-revisar-pr"


def refs(monkeypatch: pytest.MonkeyPatch, *existing: str) -> None:
    monkeypatch.setattr(pr_publish, "has_ref", lambda ref: ref in existing)


def test_resolve_head_defaults_to_current_branch(env: Env) -> None:
    head = pr_publish.resolve_head(None)

    assert head == pr_publish.Head(BRANCH, "HEAD", True, True)
    assert pr_publish.resolve_head(BRANCH) == head


def test_resolve_head_prefers_local_then_origin_then_none(
    env: Env, monkeypatch: pytest.MonkeyPatch
) -> None:
    refs(monkeypatch, f"refs/heads/{OTHER}", f"refs/remotes/origin/{OTHER}")
    assert pr_publish.resolve_head(OTHER) == pr_publish.Head(
        OTHER, f"refs/heads/{OTHER}", False, True
    )

    refs(monkeypatch, f"refs/remotes/origin/{OTHER}")
    assert pr_publish.resolve_head(OTHER) == pr_publish.Head(
        OTHER, f"refs/remotes/origin/{OTHER}", False, False
    )

    refs(monkeypatch)
    assert pr_publish.resolve_head(OTHER) is None


def test_publish_head_pushes_and_creates_pr_for_the_other_branch(
    env: Env, body: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    ranges: list[str] = []
    commits = [Commit("a" * 40, "feat(skills): adiciona a revisar-pr")]
    refs(monkeypatch, f"refs/heads/{OTHER}")
    monkeypatch.setattr(
        pr_publish.conventions,
        "read_commits",
        lambda revision_range: ranges.append(revision_range) or commits,
    )

    assert pr_publish.publish(publish_args(body, head=OTHER)) == 0
    assert ranges == [f"origin/develop..refs/heads/{OTHER}"]
    assert env.ran[0] == ["git", "push", "-u", "origin", OTHER]
    assert env.ran[1][env.ran[1].index("--head") + 1] == OTHER
    assert "--force" not in env.ran[0]


def test_publish_head_only_on_origin_skips_the_push(
    env: Env, body: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    refs(monkeypatch, f"refs/remotes/origin/{OTHER}")

    assert pr_publish.publish(publish_args(body, head=OTHER)) == 0
    assert [c[:2] for c in env.ran] == [["gh", "pr"]]


def test_publish_head_dry_run_prints_the_other_branch(
    env: Env,
    body: Path,
    monkeypatch: pytest.MonkeyPatch,
    capsys: pytest.CaptureFixture[str],
) -> None:
    refs(monkeypatch, f"refs/heads/{OTHER}")

    code = pr_publish.publish(publish_args(body, head=OTHER, dry_run=True))
    output = capsys.readouterr().out

    assert code == 0
    assert env.ran == []
    assert f"git push -u origin {OTHER}" in output
    assert f"compare/develop...{OTHER}" in output


@pytest.mark.parametrize("head", ["develop", "main", "feature/errada"])
def test_publish_head_validates_that_branch_not_the_current_one(
    env: Env, body: Path, monkeypatch: pytest.MonkeyPatch, head: str
) -> None:
    refs(monkeypatch, f"refs/heads/{head}")

    assert pr_publish.publish(publish_args(body, head=head)) == 1
    assert env.ran == []


def test_publish_head_may_be_valid_while_current_branch_is_not(
    env: Env, body: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    monkeypatch.setattr(pr_publish.conventions, "current_branch", lambda: "develop")
    refs(monkeypatch, f"refs/heads/{OTHER}")

    assert pr_publish.publish(publish_args(body, head=OTHER)) == 0


def test_publish_head_that_does_not_exist_fails_before_any_command(
    env: Env, body: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    refs(monkeypatch)

    assert pr_publish.publish(publish_args(body, head=OTHER)) == 1
    assert env.ran == []


def test_state_head_ignores_the_working_tree_of_the_current_branch(
    env: Env,
    monkeypatch: pytest.MonkeyPatch,
    capsys: pytest.CaptureFixture[str],
) -> None:
    refs(monkeypatch, f"refs/heads/{OTHER}")
    monkeypatch.setattr(
        pr_publish.conventions,
        "git",
        lambda *args: pytest.fail(f"git não deveria rodar: {args}"),
    )
    monkeypatch.setattr(pr_publish, "stack_candidates", lambda *_args: [])

    def git_out(*args: str) -> str | None:
        if args[0] == "remote":
            return REMOTE

        return "0 1" if args[0] == "rev-list" and "--left-right" in args else None

    monkeypatch.setattr(pr_publish.collect, "git_out", git_out)

    args = argparse.Namespace(base="develop", head=OTHER)

    assert pr_publish.state(args) == 0

    output = capsys.readouterr().out
    assert f"`{OTHER}`" in output
    assert "Não se aplica" in output
    assert "só os commits" in output


def test_state_head_that_does_not_exist_fails(
    env: Env, monkeypatch: pytest.MonkeyPatch, capsys: pytest.CaptureFixture[str]
) -> None:
    refs(monkeypatch)

    assert pr_publish.state(argparse.Namespace(base="develop", head=OTHER)) == 2
    assert "não existe" in capsys.readouterr().out


def test_cli_has_no_force_option() -> None:
    with pytest.raises(SystemExit):
        pr_publish.main(["publish", "--title", TITLE, "--body-file", "x", "--force"])


def test_update_existing_dry_run_fence_outgrows_fences_in_the_body(
    env: Env, body: Path, capsys: pytest.CaptureFixture[str]
) -> None:
    body.write_text("## O que muda\n\n~~~~\ncódigo\n~~~~\n", encoding="utf-8")
    env.existing_pr = open_pr()

    assert (
        pr_publish.publish(publish_args(body, update_existing=True, dry_run=True)) == 0
    )
    assert "~~~~~markdown\n" in capsys.readouterr().out


def test_update_existing_dry_run_prints_the_full_title_and_body(
    env: Env, body: Path, capsys: pytest.CaptureFixture[str]
) -> None:
    full = (
        "## O que muda\n\n- Primeira linha.\n- Segunda linha.\n\n"
        "## Como testar\n\n- `make x`\n"
    )
    body.write_text(full, encoding="utf-8")
    env.existing_pr = open_pr()

    assert (
        pr_publish.publish(publish_args(body, update_existing=True, dry_run=True)) == 0
    )

    output = capsys.readouterr().out
    assert env.ran == []
    assert TITLE in output
    assert full.rstrip("\n") in output
    assert body.exists()
