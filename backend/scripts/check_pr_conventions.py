"""Valida as convenções de PR do repositório (título, branch, commits e IA).

Regras (fonte: `AGENTS.md`, seção "Git, PRs e CI"):

- título `[Área] [Tipo] Título`, sem espaço no começo nem no fim;
- branch `<iniciais>/<tipo>/<descricao-em-kebab-case>`;
- cada commit em Conventional Commits, assunto com até 72 caracteres (merge,
  revert e fixup/squash/amend são ignorados);
- nenhuma atribuição a IA (`Co-Authored-By` de IA, "Generated with…") nos
  commits nem na descrição.

Roda com `make check-pr` e no workflow `PR Conventions`. As entradas vêm de
argumentos ou de variáveis de ambiente (o CI passa título, branch e descrição
por ambiente, nunca interpolados no script):

    --title / PR_TITLE      título do PR (se faltar, o título não é checado)
    --branch / PR_BRANCH    branch (padrão: a branch atual)
    --body / PR_BODY        descrição do PR (ou --body-file)
    --range / PR_RANGE      intervalo de commits `A..B` (padrão: `<base>..HEAD`)
    --base / PR_BASE        base usada quando não há intervalo (padrão: develop)

Usa apenas a biblioteca padrão. Sai com 1 se alguma regra falhar.
"""

import argparse
import os
import re
import subprocess
import sys
from dataclasses import dataclass
from pathlib import Path

ROOT_DIR = Path(__file__).resolve().parent.parent.parent

AREAS = ("Backend", "Frontend", "Fullstack", "Infra", "Docs")
TYPES = ("Feature", "Fix", "Refactor", "Test", "Docs", "Chore", "CI")
COMMIT_TYPES = ("feat", "fix", "refactor", "test", "docs", "chore", "ci")
COMMIT_SUBJECT_MAX = 72
# Tipo do título do PR → tipo do commit/branch (mesma ordem de TYPES e COMMIT_TYPES).
TYPE_MAP = dict(zip(TYPES, COMMIT_TYPES, strict=True))

TITLE_RE = re.compile(
    rf"^\[({'|'.join(AREAS)})\] \[({'|'.join(TYPES)})\] \S.*$",
)
BRANCH_RE = re.compile(
    rf"^[a-z]{{2,3}}/({'|'.join(COMMIT_TYPES)})/[a-z0-9]+(-[a-z0-9]+)*$",
)
COMMIT_RE = re.compile(
    rf"^({'|'.join(COMMIT_TYPES)})(\([a-z0-9][a-z0-9._/-]*\))?!?: \S",
)

# Commits que o Git ou o GitHub geram e que não seguem o padrão do time.
IGNORED_SUBJECT_RE = re.compile(r'^(Merge |Revert "|fixup! |squash! |amend! )')

# Identidades de IA. Citar o nome numa frase da descrição é permitido; o que
# a regra proíbe é atribuir autoria (trailer `Co-Authored-By` ou "gerado com").
AI_NAMES = (
    r"claude|anthropic|chatgpt|openai|gpt[-\w.]*|codex|copilot|gemini"
    r"|antigravity|windsurf|amazon q|ai"
)
# "cursor" só vale no trailer: "built using cursor pagination" é texto legítimo.
AI_TRAILER_NAME_RE = re.compile(rf"\b(?:{AI_NAMES}|cursor)\b", re.IGNORECASE)
AI_TRAILER_RE = re.compile(
    r"^[ \t]*co-authored-by:[ \t]*(?P<name>[^<\n]*)(?:<(?P<email>[^>\n]*)>)?",
    re.IGNORECASE | re.MULTILINE,
)
AI_EMAIL_RE = re.compile(r"@(?:anthropic|openai)\.com\b|\[bot\]", re.IGNORECASE)
AI_PHRASE_RE = re.compile(
    r"\b(?:generated|created|written|made|authored|assisted|built)\s+"
    rf"(?:with|by|using)\s+\[?\s*(?:an?\s+)?(?:{AI_NAMES})\b",
    re.IGNORECASE,
)
ROBOT = "\U0001f916"  # 🤖

HTML_COMMENT_RE = re.compile(r"<!--.*?-->", re.DOTALL)


@dataclass(frozen=True)
class Commit:
    sha: str
    message: str
    is_merge: bool = False

    @property
    def subject(self) -> str:
        lines = self.message.strip().splitlines()

        return lines[0] if lines else ""

    @property
    def short(self) -> str:
        return self.sha[:7]


def check_title(title: str) -> list[str]:
    errors = []

    if title != title.strip():
        errors.append(
            f"Título com espaço no começo ou no fim: {title!r} "
            "(o título vira o commit em `develop`)."
        )

    if not TITLE_RE.match(title.strip()):
        errors.append(
            f'Título inválido: "{title.strip()}". '
            "Formato: [Área] [Tipo] Título. "
            f"Área: {' | '.join(AREAS)}. Tipo: {' | '.join(TYPES)}. "
            "Exemplo: [Backend] [Feature] Adiciona CRUD de estabelecimentos."
        )

    return errors


def check_branch(branch: str) -> list[str]:
    if BRANCH_RE.match(branch):
        return []

    return [
        f'Branch inválida: "{branch}". '
        "Formato: <iniciais>/<tipo>/<descricao-em-kebab-case> "
        "(iniciais: 2 ou 3 letras minúsculas; "
        f"tipo: {' | '.join(COMMIT_TYPES)}). Exemplo: mn/feat/crud-estabelecimentos. "
        "Para renomear: git branch -m <novo-nome> e abra um novo PR "
        "(o nome da branch de um PR aberto não muda)."
    ]


def check_commit(commit: Commit) -> list[str]:
    subject = commit.subject

    if commit.is_merge or IGNORED_SUBJECT_RE.match(subject):
        return []

    if not COMMIT_RE.match(subject):
        return [
            f'Commit {commit.short} fora do Conventional Commits: "{subject}". '
            "Formato: <tipo>(escopo opcional): assunto em PT-BR. "
            f"Tipo: {' | '.join(COMMIT_TYPES)}. "
            "Exemplo: feat(tourism): adiciona CRUD de estabelecimentos."
        ]

    if len(subject) > COMMIT_SUBJECT_MAX:
        return [
            f"Commit {commit.short} com assunto de {len(subject)} caracteres "
            f'(máximo {COMMIT_SUBJECT_MAX}): "{subject}".'
        ]

    return []


def find_ai_attribution(text: str) -> list[str]:
    """Devolve as linhas que atribuem autoria a uma IA (vazio se não houver)."""
    text = HTML_COMMENT_RE.sub("", text)
    found = []

    def line_of(position: int) -> str:
        start = text.rfind("\n", 0, position) + 1
        end = text.find("\n", position)

        return text[start : end if end != -1 else len(text)].strip()

    for match in AI_TRAILER_RE.finditer(text):
        name, email = match.group("name"), match.group("email") or ""

        if (
            AI_TRAILER_NAME_RE.search(name)
            or AI_EMAIL_RE.search(name)
            or AI_EMAIL_RE.search(email)
        ):
            found.append(line_of(match.start()))

    for match in AI_PHRASE_RE.finditer(text):
        found.append(line_of(match.start()))

    for match in re.finditer(ROBOT, text):
        found.append(line_of(match.start()))

    return list(dict.fromkeys(found))


def check_attribution(label: str, text: str) -> list[str]:
    return [
        f'Atribuição a IA {label}: "{line}". '
        "Remova a linha (commits: `git commit --amend` ou rebase; "
        "descrição: edite o PR)."
        for line in find_ai_attribution(text)
    ]


def run_checks(
    title: str | None,
    branch: str | None,
    body: str | None,
    commits: list[Commit],
) -> list[str]:
    errors = []

    if title is not None:
        errors += check_title(title)

    if branch is not None:
        errors += check_branch(branch)

    for commit in commits:
        errors += check_commit(commit)
        errors += check_attribution(f"no commit {commit.short}", commit.message)

    if body is not None:
        errors += check_attribution("na descrição do PR", body)

    return errors


# ------------------------------------------
# Git
# ------------------------------------------


def git(*args: str) -> subprocess.CompletedProcess[str]:
    return subprocess.run(
        ["git", "-c", "core.quotepath=false", *args],
        cwd=ROOT_DIR,
        capture_output=True,
        text=True,
        encoding="utf-8",
        errors="replace",
    )


def current_branch() -> str | None:
    result = git("branch", "--show-current")

    if result.returncode != 0:
        return None

    return result.stdout.strip() or None


def resolve_base(base: str) -> str | None:
    """Prefere `origin/<base>` (o que o PR compara) e cai para a local."""
    for ref in (f"origin/{base}", base):
        if git("rev-parse", "--verify", "--quiet", f"{ref}^{{commit}}").returncode == 0:
            return ref

    return None


def read_commits(revision_range: str) -> list[Commit] | None:
    result = git("log", "--format=%H%x1f%P%x1f%B%x1e", revision_range, "--")

    if result.returncode != 0:
        return None

    commits = []

    for record in result.stdout.split("\x1e"):
        if not record.strip():
            continue

        sha, parents, message = record.strip("\n").split("\x1f", 2)
        commits.append(Commit(sha, message.strip(), len(parents.split()) > 1))

    return commits


# ------------------------------------------
# CLI
# ------------------------------------------


def build_parser() -> argparse.ArgumentParser:
    env = os.environ.get
    parser = argparse.ArgumentParser(description="Valida as convenções de PR.")
    parser.add_argument("--title", default=env("PR_TITLE"))
    parser.add_argument("--branch", default=env("PR_BRANCH"))
    parser.add_argument("--body", default=env("PR_BODY"))
    parser.add_argument("--body-file", help="arquivo com a descrição do PR")
    parser.add_argument("--range", dest="revision_range", default=env("PR_RANGE"))
    parser.add_argument("--base", default=env("PR_BASE") or "develop")

    return parser


def main(argv: list[str] | None = None) -> int:
    args = build_parser().parse_args(argv)

    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8")

    body = args.body

    if args.body_file:
        body = Path(args.body_file).read_text(encoding="utf-8")

    branch = args.branch or current_branch()
    revision_range = args.revision_range

    if not revision_range:
        base = resolve_base(args.base)

        if base is None:
            print(f"  [ERRO] base `{args.base}` não encontrada (tente: git fetch)")
            return 1

        revision_range = f"{base}..HEAD"

    commits = read_commits(revision_range)

    if commits is None:
        print(f"  [ERRO] não consegui ler os commits de `{revision_range}`")
        return 1

    if args.title is None:
        print("  [--]   título não informado: não verificado (use PR_TITLE=...)")

    if body is None:
        print("  [--]   descrição não informada: não verificada (use PR_BODY=...)")

    print(f"  Commits verificados: {len(commits)} (`{revision_range}`)")

    errors = run_checks(args.title, branch, body, commits)

    for error in errors:
        print(f"  [ERRO] {error}")

        if os.environ.get("GITHUB_ACTIONS") == "true":
            print(f"::error title=Convenção de PR::{error}")

    if errors:
        print(
            f"\n{len(errors)} problema(s) de convenção. "
            "Regras: AGENTS.md, seção Git, PRs e CI."
        )
        return 1

    print("\nConvenções OK.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
