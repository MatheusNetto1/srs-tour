"""Mantém em sincronia as skills de agentes que o repositório versiona.

A fonte é `.agents/skills/<nome>/` (lida pelo Codex e pelo Antigravity). O Claude
Code só descobre skills em `.claude/skills/`, e o repositório não usa symlink
(no Windows, `core.symlinks=false` transforma o link em arquivo de texto), então
`.claude/skills/<nome>/` é uma **cópia gerada**: nunca edite a cópia.

    python backend/scripts/sync_skills.py           # gera as cópias (make sync-skills)
    python backend/scripts/sync_skills.py --check   # só confere (make check-skills)

Também confere o contrato mínimo de cada `SKILL.md`: frontmatter só com `name`
(igual ao nome da pasta) e `description`, o que as três ferramentas aceitam.

Usa apenas a biblioteca padrão.
"""

import argparse
import re
import shutil
import sys
from pathlib import Path

ROOT_DIR = Path(__file__).resolve().parent.parent.parent
SOURCE_DIR = ROOT_DIR / ".agents" / "skills"
TARGET_DIRS = (ROOT_DIR / ".claude" / "skills",)

ALLOWED_KEYS = {"name", "description"}
FRONTMATTER_RE = re.compile(r"\A---\n(.*?)\n---\n", re.DOTALL)
KEY_RE = re.compile(r"^([A-Za-z][\w-]*):", re.MULTILINE)


def read_text(path: Path) -> str:
    return path.read_text(encoding="utf-8").replace("\r\n", "\n")


def skill_files(skill_dir: Path) -> dict[str, str]:
    """Caminho relativo (com `/`) → conteúdo, com fim de linha normalizado."""
    return {
        path.relative_to(skill_dir).as_posix(): read_text(path)
        for path in sorted(skill_dir.rglob("*"))
        if path.is_file()
    }


def check_frontmatter(skill_dir: Path) -> list[str]:
    skill_file = skill_dir / "SKILL.md"

    if not skill_file.is_file():
        return [f"{skill_dir.name}: falta o SKILL.md"]

    match = FRONTMATTER_RE.match(read_text(skill_file))

    if match is None:
        return [f"{skill_dir.name}: o SKILL.md precisa começar com frontmatter `---`"]

    errors = []
    block = match.group(1)
    keys = set(KEY_RE.findall(block))

    for extra in sorted(keys - ALLOWED_KEYS):
        errors.append(
            f"{skill_dir.name}: chave `{extra}` no frontmatter; use só name e "
            "description (o mínimo comum a Claude Code, Codex e Antigravity)"
        )

    name = re.search(r"^name:[ \t]*(.+)$", block, re.MULTILINE)

    if name is None or name.group(1).strip().strip("'\"") != skill_dir.name:
        errors.append(f"{skill_dir.name}: `name` deve ser igual ao nome da pasta")

    if not re.search(r"^description:[ \t]*\S", block, re.MULTILINE):
        errors.append(f"{skill_dir.name}: falta a `description` (em uma linha)")

    return errors


def compare(source: Path, target: Path) -> list[str]:
    """Descreve, em português, como a cópia diverge da fonte."""
    if not target.is_dir():
        return [f"{target.relative_to(ROOT_DIR).as_posix()}: não existe"]

    expected, found = skill_files(source), skill_files(target)
    where = target.relative_to(ROOT_DIR).as_posix()
    errors = []

    for path in sorted(expected.keys() - found.keys()):
        errors.append(f"{where}: falta {path}")

    for path in sorted(found.keys() - expected.keys()):
        errors.append(f"{where}: {path} não existe na fonte")

    for path in sorted(expected.keys() & found.keys()):
        if expected[path] != found[path]:
            errors.append(f"{where}: {path} diverge da fonte")

    return errors


def source_skills() -> list[Path]:
    if not SOURCE_DIR.is_dir():
        return []

    return sorted(path for path in SOURCE_DIR.iterdir() if path.is_dir())


def sync() -> int:
    skills = source_skills()
    problems = [error for skill in skills for error in check_frontmatter(skill)]

    if problems:
        for problem in problems:
            print(f"  [ERRO] {problem}")
        return 1

    for skill in skills:
        for target_dir in TARGET_DIRS:
            target = target_dir / skill.name

            if target.exists():
                shutil.rmtree(target)

            target.mkdir(parents=True)

            for path, content in skill_files(skill).items():
                destination = target / path
                destination.parent.mkdir(parents=True, exist_ok=True)
                destination.write_text(content, encoding="utf-8", newline="\n")

            print(f"  [ok]   {target.relative_to(ROOT_DIR).as_posix()} atualizado")

    return 0


def check() -> int:
    skills = source_skills()
    errors = [error for skill in skills for error in check_frontmatter(skill)]

    for skill in skills:
        for target_dir in TARGET_DIRS:
            errors += compare(skill, target_dir / skill.name)

    for error in errors:
        print(f"  [ERRO] {error}")

    if errors:
        print(
            "\nSkills fora de sincronia. A fonte é .agents/skills/: edite lá e "
            "rode `make sync-skills` (nunca edite .claude/skills/)."
        )
        return 1

    for skill in skills:
        print(f"  [ok]   {skill.name}")

    print("\nSkills em sincronia.")
    return 0


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Sincroniza as skills versionadas.")
    parser.add_argument("--check", action="store_true", help="só confere, sem gravar")
    args = parser.parse_args(argv)

    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8")

    return check() if args.check else sync()


if __name__ == "__main__":
    raise SystemExit(main())
