from pathlib import Path

import pytest

from scripts import sync_skills

SKILL = """---
name: demo
description: Skill de demonstração usada nos testes.
---

# Demo
"""


@pytest.fixture
def tree(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> Path:
    source, target = tmp_path / ".agents/skills", tmp_path / ".claude/skills"
    monkeypatch.setattr(sync_skills, "ROOT_DIR", tmp_path)
    monkeypatch.setattr(sync_skills, "SOURCE_DIR", source)
    monkeypatch.setattr(sync_skills, "TARGET_DIRS", (target,))
    (source / "demo").mkdir(parents=True)
    (source / "demo" / "SKILL.md").write_text(SKILL, encoding="utf-8", newline="\n")

    return tmp_path


def test_check_fails_when_copy_is_missing(tree: Path) -> None:
    assert sync_skills.check() == 1


def test_sync_creates_a_copy_that_passes_check(tree: Path) -> None:
    assert sync_skills.sync() == 0
    assert (tree / ".claude/skills/demo/SKILL.md").read_text(encoding="utf-8") == SKILL
    assert sync_skills.check() == 0


def test_check_fails_when_copy_was_edited(tree: Path) -> None:
    sync_skills.sync()
    copy = tree / ".claude/skills/demo/SKILL.md"
    copy.write_text(SKILL + "\nlinha a mais\n", encoding="utf-8", newline="\n")

    assert sync_skills.check() == 1


def test_check_fails_when_copy_has_extra_file(tree: Path) -> None:
    sync_skills.sync()
    (tree / ".claude/skills/demo/extra.md").write_text("x", encoding="utf-8")

    assert sync_skills.check() == 1


def test_check_ignores_line_ending_differences(tree: Path) -> None:
    sync_skills.sync()
    copy = tree / ".claude/skills/demo/SKILL.md"
    copy.write_bytes(SKILL.replace("\n", "\r\n").encode("utf-8"))

    assert sync_skills.check() == 0


def test_sync_replaces_stale_files_in_the_copy(tree: Path) -> None:
    sync_skills.sync()
    (tree / ".claude/skills/demo/velho.md").write_text("x", encoding="utf-8")

    sync_skills.sync()

    assert not (tree / ".claude/skills/demo/velho.md").exists()


@pytest.mark.parametrize(
    "frontmatter",
    [
        "name: demo\ndescription: ok\nallowed-tools: Bash",
        "name: outro-nome\ndescription: ok",
        "name: demo",
    ],
)
def test_invalid_frontmatter_fails_check_and_sync(tree: Path, frontmatter: str) -> None:
    skill = tree / ".agents/skills/demo/SKILL.md"
    skill.write_text(f"---\n{frontmatter}\n---\n\n# Demo\n", encoding="utf-8")

    assert sync_skills.check() == 1
    assert sync_skills.sync() == 1
    assert not (tree / ".claude/skills/demo").exists()


def test_skill_without_frontmatter_fails(tree: Path) -> None:
    (tree / ".agents/skills/demo/SKILL.md").write_text("# Demo\n", encoding="utf-8")

    assert sync_skills.check() == 1
