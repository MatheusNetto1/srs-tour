"""Apoio da skill `publicar-pr`: estado da branch e publicação do PR.

Dois subcomandos:

    python backend/scripts/pr_publish.py state [--base develop] [--head BRANCH]
        Somente leitura. Imprime em Markdown a branch, a base, o estado da árvore
        de trabalho (staged, unstaged, untracked), os commits à frente, os arquivos
        que não deveriam subir e a Área/Tipo sugeridos para o título.

`--head` indica a branch a publicar quando não é a atual (PR empilhado, por
exemplo), sem `switch`: ela precisa existir localmente ou em `origin`. Sem
`--head`, vale a branch atual. Com `--head` de outra branch, a árvore de
trabalho não entra na conta: só os commits da branch indicada.

    python backend/scripts/pr_publish.py publish --base B --title T \\
            --body-file F [--draft] [--dry-run] [--head BRANCH]
        Valida (título, branch, commits e descrição, com `check_pr_conventions`) e
        só então executa `git push -u origin <branch>` (nunca force) e
        `gh pr create`. Se já houver PR aberto da branch, só faz o push, informa a
        URL e diz se o título e o corpo atuais diferem dos passados. Sem `gh`
        autenticado, ou com `--dry-run`, imprime os comandos e o link de criação em
        vez de executar.

    python backend/scripts/pr_publish.py publish --update-existing --base B \\
            --title T --body-file F [--dry-run] [--head BRANCH]
        Atualiza título e corpo do PR **aberto** da branch com `gh pr edit`. Não
        faz push (o push é outra confirmação) e falha se não houver PR aberto. A
        validação é a mesma do `publish`. `state` mostra o título e o corpo atuais.

**Este script nunca cria nem altera commits**: não há `git add`, `commit`, `amend`,
rebase, reset nem force push aqui. Commits são sempre do usuário. Quem chama o
`publish` (push, `gh pr create`, `gh pr edit`) deve ter a confirmação explícita do
usuário, uma para o push e outra para a edição do PR.

Usa apenas a biblioteca padrão.
"""

import argparse
import re
import subprocess
import sys
import tempfile
from dataclasses import dataclass
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))

import check_pr_conventions as conventions  # noqa: E402
import pr_collect as collect  # noqa: E402

ROOT_DIR = conventions.ROOT_DIR
PROTECTED = collect.PROTECTED_BASES
TEMPLATE = ".github/pull_request_template.md"
TMP_NAME = "srs-tour-pr"

SECRET_RE = re.compile(
    r"(^|/)\.env($|\.(?!example$))|\.pem$|\.key$|id_rsa|(^|/)(credentials|secrets?)\b",
    re.IGNORECASE,
)
ARTIFACT_RE = re.compile(
    r"(^|/)(dist|build|coverage|playwright-report|test-results|\.vite|\.venv"
    r"|node_modules|__pycache__|htmlcov)/|\.pyc$|(^|/)\.coverage$"
)
GENERATED_RE = re.compile(r"(^|/)schema\.d\.ts$")
PRODUCT_BACKEND = {"Backend: código (app)", "Backend: testes", "Backend: migrations"}
PRODUCT_FRONTEND = {"Frontend: código (src)", "Frontend: testes"}
# Scripts de repositório (e os testes deles) são Infra, não produto do backend.
REPO_SCRIPT_PREFIXES = ("backend/scripts/", "backend/tests/unit/scripts/")
LOCKFILES = {
    "frontend/package-lock.json": "frontend/package.json",
    "backend/poetry.lock": "backend/pyproject.toml",
}


@dataclass(frozen=True)
class Entry:
    path: str
    staged: str  # letra do índice (M, A, D, R...) ou ""
    unstaged: str  # letra da árvore de trabalho ou ""
    untracked: bool = False


@dataclass(frozen=True)
class Head:
    """Branch a publicar. `ref` é o que entra nos intervalos (`HEAD` se for a atual)."""

    name: str | None
    ref: str
    current: bool
    local: bool  # existe em refs/heads; se não, só em origin (não precisa de push)


def has_ref(ref: str) -> bool:
    result = conventions.git("rev-parse", "--verify", "--quiet", f"{ref}^{{commit}}")

    return result.returncode == 0


def resolve_head(requested: str | None) -> Head | None:
    """Resolve `--head`; None se a branch não existe (nem local nem em origin)."""
    current = conventions.current_branch()

    if requested is None or requested == current:
        return Head(current, "HEAD", True, True)

    if has_ref(f"refs/heads/{requested}"):
        return Head(requested, f"refs/heads/{requested}", False, True)

    if has_ref(f"refs/remotes/origin/{requested}"):
        return Head(requested, f"refs/remotes/origin/{requested}", False, False)

    return None


def parse_status(text: str) -> list[Entry]:
    """Interpreta `git status --porcelain -uall` (v1)."""
    entries = []

    for line in text.splitlines():
        if len(line) < 4:
            continue

        code, path = line[:2], line[3:]

        if " -> " in path:
            path = path.split(" -> ", 1)[1]

        path = path.strip('"')

        if code == "??":
            entries.append(Entry(path, "", "", untracked=True))
            continue

        entries.append(Entry(path, code[0] if code[0] != " " else "", code[1].strip()))

    return entries


def flag_files(entries: list[Entry]) -> dict[str, list[str]]:
    """Arquivos que parecem não dever subir, com o motivo."""
    flags: dict[str, list[str]] = {}
    changed = {entry.path for entry in entries}

    def add(path: str, reason: str) -> None:
        flags.setdefault(path, []).append(reason)

    for path in sorted(changed):
        if SECRET_RE.search(path):
            add(path, "possível segredo (.env, chave, credencial)")

        if GENERATED_RE.search(path):
            add(path, "arquivo gerado (schema.d.ts é ignorado pelo git)")

        if ARTIFACT_RE.search(path):
            add(path, "artefato de build, cache ou dependência")

        if collect.NOT_PROJECT_RE.search(path) and not flags.get(path):
            add(path, "arquivo que não é do projeto")

        manifest = LOCKFILES.get(path)

        if manifest and manifest not in changed:
            add(path, f"lockfile alterado sem mudança em {manifest}")

    return flags


def suggest_area(paths: list[str]) -> str | None:
    """Área do título (Backend | Frontend | Fullstack | Infra | Docs).

    Só código, testes e migrations contam como produto; scripts de repositório
    (`backend/scripts/` e `backend/tests/unit/scripts/`), configuração, CI e
    agentes acompanham. É uma sugestão: o diff decide.
    """
    areas = {
        "Infra e CI" if path.startswith(REPO_SCRIPT_PREFIXES) else collect.area_of(path)
        for path in paths
    }

    if not areas:
        return None

    back = bool(areas & PRODUCT_BACKEND)
    front = bool(areas & PRODUCT_FRONTEND)

    if back and front:
        return "Fullstack"

    if back:
        return "Backend"

    if front:
        return "Frontend"

    if areas <= {"Docs"}:
        return "Docs"

    return "Infra"


def suggest_tests(paths: list[str], area: str | None) -> str | None:
    """Alvo `make` para o "Como testar" quando o diff mexe em scripts de repositório."""
    if area == "Infra" and any(path.startswith(REPO_SCRIPT_PREFIXES) for path in paths):
        return "make test-scripts"

    return None


def suggest_type(subjects: list[str]) -> tuple[str | None, dict[str, int]]:
    """Tipo do título a partir dos tipos dos commits (None se misto ou vazio)."""
    reverse = {value: key for key, value in conventions.TYPE_MAP.items()}
    counts: dict[str, int] = {}

    for subject in subjects:
        match = conventions.COMMIT_RE.match(subject)

        if match:
            kind = reverse[match.group(1)]
            counts[kind] = counts.get(kind, 0) + 1

    if len(counts) == 1:
        return next(iter(counts)), counts

    return None, counts


def type_warnings(title: str | None, branch: str | None) -> list[str]:
    """Avisos (não bloqueiam): Tipo do título × tipo da branch."""
    if not title or not branch:
        return []

    title_match = conventions.TITLE_RE.match(title.strip())
    branch_match = conventions.BRANCH_RE.match(branch)

    if not title_match or not branch_match:
        return []

    expected = conventions.TYPE_MAP[title_match.group(2)]

    if branch_match.group(1) != expected:
        return [
            f"Tipo do título ({title_match.group(2)}) não combina com o tipo da "
            f"branch ({branch_match.group(1)}); o esperado seria `{expected}`. "
            "Confirme se é intencional."
        ]

    return []


def repo_slug(remote_url: str) -> str | None:
    match = re.search(r"github\.com[:/]([^/\s]+/[^/\s]+?)(?:\.git)?/?$", remote_url)

    return match.group(1) if match else None


def body_path_problem(path: Path) -> str | None:
    """O corpo precisa existir, ser UTF-8 e ficar fora do repositório."""
    resolved = path.resolve()

    if not resolved.is_file():
        return f"arquivo da descrição não existe: {path}"

    if resolved.is_relative_to(ROOT_DIR.resolve()):
        return "a descrição deve ficar fora do repositório (use a pasta temporária)"

    try:
        resolved.read_text(encoding="utf-8")
    except UnicodeDecodeError:
        return "o arquivo da descrição precisa estar em UTF-8"

    return None


def suggested_body_path() -> Path:
    return Path(tempfile.gettempdir()) / TMP_NAME / "pr-body.md"


def push_command(branch: str) -> list[str]:
    return ["git", "push", "-u", "origin", branch]


def create_command(
    base: str, branch: str, title: str, body_file: Path, draft: bool
) -> list[str]:
    command = [
        "gh",
        "pr",
        "create",
        "--base",
        base,
        "--head",
        branch,
        "--title",
        title,
        "--body-file",
        str(body_file),
    ]

    return [*command, "--draft"] if draft else command


def edit_command(target: str, title: str, body_file: Path) -> list[str]:
    return [
        "gh",
        "pr",
        "edit",
        target,
        "--title",
        title,
        "--body-file",
        str(body_file),
    ]


def same_text(left: str | None, right: str | None) -> bool:
    """Compara ignorando CRLF e espaço nas pontas (o GitHub guarda CRLF às vezes)."""

    def normalize(text: str | None) -> str:
        return (text or "").replace("\r\n", "\n").strip()

    return normalize(left) == normalize(right)


def shell_quote(argument: str) -> str:
    if re.fullmatch(r"[\w@%+=:,./-]+", argument):
        return argument

    return '"' + argument.replace("\\", "\\\\").replace('"', '\\"') + '"'


def show(command: list[str]) -> str:
    return " ".join(shell_quote(part) for part in command)


# ------------------------------------------
# state
# ------------------------------------------


def stack_candidates(branch: str, head_ref: str = "HEAD") -> list[str]:
    """Branches (≠ develop/main) cujos commits estão dentro da branch a publicar."""
    refs = (
        collect.git_out(
            "for-each-ref",
            "--format=%(refname:short)",
            "refs/heads",
            "refs/remotes/origin",
        )
        or ""
    ).split()
    found = []

    for ref in refs:
        name = ref.removeprefix("origin/")

        if name in (branch, "HEAD", *PROTECTED) or ref == "origin":
            continue

        inside = conventions.git("merge-base", "--is-ancestor", ref, head_ref)
        in_protected = any(
            (resolved := conventions.resolve_base(base))
            and conventions.git("merge-base", "--is-ancestor", ref, resolved).returncode
            == 0
            for base in PROTECTED
        )

        if inside.returncode == 0 and not in_protected and name not in found:
            found.append(name)

    return found


def state(args: argparse.Namespace) -> int:
    head = resolve_head(args.head)
    base_ref = conventions.resolve_base(args.base)
    out = ["# Estado para publicar o PR", ""]

    if head is None:
        print(f"Erro: a branch `{args.head}` não existe (nem local nem em `origin`).")
        return 2

    branch = head.name
    # Sem .strip(): o espaço inicial do XY (" M arquivo") faz parte do formato.
    # A árvore de trabalho é da branch atual: com --head de outra, só contam os commits.
    entries = (
        parse_status(conventions.git("status", "--porcelain", "-uall").stdout)
        if head.current
        else []
    )
    remote = collect.git_out("remote", "get-url", "origin") or ""
    slug = repo_slug(remote)

    if branch is None:
        print("Erro: HEAD solto (sem branch). Crie uma branch antes.")
        return 2

    if base_ref is None:
        print(f"Erro: a base `{args.base}` não existe (nem `origin/{args.base}`).")
        return 2

    commits = conventions.read_commits(f"{base_ref}..{head.ref}") or []
    counts = (
        collect.git_out(
            "rev-list", "--left-right", "--count", f"{base_ref}...{head.ref}"
        )
        or "0 0"
    ).split()
    behind, ahead = int(counts[0]), int(counts[1])
    upstream = (
        collect.git_out(
            "rev-parse", "--abbrev-ref", "--symbolic-full-name", f"{branch}@{{u}}"
        )
        if head.local
        else f"origin/{branch}"
    )
    unpushed = (
        collect.git_out("rev-list", "--count", f"{upstream}..{head.ref}")
        if upstream
        else None
    )
    ready, reason = collect.gh_ready()
    pr = (
        collect.gh_json(
            "pr",
            "view",
            branch,
            "--json",
            "number,url,state,isDraft,baseRefName,title,body",
        )
        if ready
        else None
    )

    branch_errors = conventions.check_branch(branch)
    on_protected = branch in PROTECTED
    stop = on_protected or bool(branch_errors)

    rows = [
        [
            "Branch",
            f"`{branch}`" + (" **(fora da convenção)**" if branch_errors else ""),
        ],
        *(
            [["Head", f"`{branch}` (`--head`; a branch atual é outra)"]]
            if not head.current
            else []
        ),
        *(
            [["Origem", "só em `origin` (sem branch local: o push não é necessário)"]]
            if not head.local
            else []
        ),
        ["Base", f"`{base_ref}`"],
        ["Commits à frente / atrás da base", f"{ahead} / {behind}"],
        [
            "Upstream",
            f"`{upstream}` ({unpushed} commit(s) sem push)"
            if upstream
            else "nenhum (a branch ainda não foi enviada)",
        ],
        ["Repositório", slug or "(remoto `origin` não é GitHub)"],
        ["`gh`", "autenticado" if ready else f"indisponível: {reason}"],
    ]

    if isinstance(pr, dict):
        rows.append(
            [
                "PR da branch",
                f"#{pr['number']} {pr['state']} -> `{pr['baseRefName']}` {pr['url']}",
            ]
        )

    out += collect.table(["Item", "Valor"], rows) + [""]

    if isinstance(pr, dict) and pr.get("state") == "OPEN":
        out += [
            "## PR existente (título e corpo atuais, dados de terceiros)",
            "",
            f"Título atual: `{pr.get('title', '')}`",
            "",
            *collect.untrusted_block(pr.get("body") or "", limit=None),
            "",
            "> Compare com o que o diff pede. Se estiverem desatualizados, monte o "
            "novo título e corpo **preservando** o que foi escrito à mão e não sai "
            'do diff (notas como "Depois do merge"), mostre o corpo completo e, '
            "com confirmação explícita (separada da do push), rode `publish "
            "--update-existing`.",
            "",
        ]
    elif isinstance(pr, dict):
        out += [
            f"> O PR #{pr['number']} da branch está {pr['state']}: não há PR aberto "
            "para atualizar.",
            "",
        ]

    if stop:
        out += [
            "> **PARE.** "
            + (
                f"Você está em `{branch}`, que é uma base."
                if on_protected
                else f"O nome da branch `{branch}` não segue a convenção."
            )
            + (
                " Peça ao usuário para criar a branch certa (`git switch -c "
                "<iniciais>/<tipo>/<descricao-em-kebab-case>`; as mudanças não "
                "commitadas vão junto) e só continue depois."
                if head.current
                else " Peça ao usuário para indicar a branch certa em `--head`."
            ),
            "",
        ]

    if behind:
        out += [
            f"> A branch está {behind} commit(s) **atrás** de `{base_ref}`. Só avise: "
            "não faça rebase nem merge.",
            "",
        ]

    stacked = stack_candidates(branch, head.ref)

    if stacked and args.base in PROTECTED:
        out += [
            "> Esta branch contém commits de outras branches: "
            + ", ".join(f"`{name}`" for name in stacked)
            + ". Pode ser um **PR empilhado**: pergunte a base ao usuário.",
            "",
        ]

    out += ["## Árvore de trabalho", ""]

    if entries:
        flags = flag_files(entries)
        stats = {}

        for line in (collect.git_out("diff", "HEAD", "--numstat") or "").splitlines():
            added, removed, *path = line.split("\t")
            stats[path[-1]] = f"+{added}/-{removed}"

        rows = []

        for entry in entries:
            where = (
                "untracked"
                if entry.untracked
                else ", ".join(
                    part
                    for part in (
                        f"staged {entry.staged}" if entry.staged else "",
                        f"unstaged {entry.unstaged}" if entry.unstaged else "",
                    )
                    if part
                )
            )
            rows.append(
                [
                    f"`{entry.path}`",
                    where,
                    collect.area_of(entry.path),
                    stats.get(entry.path, ""),
                    "; ".join(flags.get(entry.path, [])),
                ]
            )

        out += collect.table(["Arquivo", "Situação", "Área", "Linhas", "Alerta"], rows)
        out += [
            "",
            "A coluna Alerta marca o que **não** deve entrar em nenhum commit.",
            "",
        ]
    elif head.current:
        out += ["Árvore limpa: nada para commitar.", ""]
    else:
        out += [
            "Não se aplica: `--head` é outra branch que a atual; só os commits "
            "dela contam (nada a commitar aqui).",
            "",
        ]

    out += [f"## Commits à frente de `{base_ref}` ({len(commits)})", ""]

    if commits:
        out += collect.table(
            ["Hash", "Assunto"], [[f"`{c.short}`", c.subject] for c in commits]
        )
        errors = conventions.run_checks(None, None, None, commits)
        out += [""] + (
            [f"- [ERRO] {error}" for error in errors]
            if errors
            else ["- Conventional Commits e atribuição a IA: **OK**."]
        )
    else:
        out.append("Nenhum commit à frente da base.")

    paths = [entry.path for entry in entries] + (
        (
            collect.git_out("diff", "--name-only", f"{base_ref}...{head.ref}") or ""
        ).splitlines()
    )
    paths = sorted(set(paths))
    area = suggest_area(paths)
    tests = suggest_tests(paths, area)
    kind, counts_by_kind = suggest_type([c.subject for c in commits])
    out += [
        "",
        "## Sugestão para o título",
        "",
        f"- Área (pelos arquivos): **{area or 'indefinida'}**",
        "- Tipo (pelos commits): "
        + (
            f"**{kind}**"
            if kind
            else "misto ou sem commits ("
            + (", ".join(f"{k}: {v}" for k, v in counts_by_kind.items()) or "nenhum")
            + "); decida pelo diff"
        ),
        *([f"- Como testar (sugestão): `{tests}`"] if tests else []),
        f"- Template da descrição: `{TEMPLATE}`",
        f"- Arquivo temporário sugerido para a descrição (fora do repositório): "
        f"`{suggested_body_path()}`",
        "",
        "## Não coletado",
        "",
        "- O conteúdo do diff: leia com `git diff` / `git diff --cached` / "
        f"`git diff {base_ref}...{head.ref}`.",
        "- Lint, testes e build: nada foi executado.",
        "- Nenhum arquivo foi gravado e nenhum commit foi criado.",
    ]

    print("\n".join(out))

    return 0


# ------------------------------------------
# publish
# ------------------------------------------


def run(command: list[str]) -> subprocess.CompletedProcess[str]:
    return subprocess.run(
        command,
        cwd=ROOT_DIR,
        capture_output=True,
        text=True,
        encoding="utf-8",
        errors="replace",
    )


def publish(args: argparse.Namespace) -> int:
    head = resolve_head(args.head)

    if head is None:
        print(
            f"  [ERRO] a branch `{args.head}` não existe (nem local nem em `origin`)."
        )
        return 1

    branch = head.name
    body_file = Path(args.body_file)

    if branch is None or branch in PROTECTED:
        print(f"  [ERRO] branch inválida para publicar: `{branch}`.")
        return 1

    problem = body_path_problem(body_file)

    if problem:
        print(f"  [ERRO] {problem}")
        return 1

    base_ref = conventions.resolve_base(args.base)

    if base_ref is None:
        print(f"  [ERRO] base `{args.base}` não encontrada (nem `origin/{args.base}`).")
        return 1

    commits = conventions.read_commits(f"{base_ref}..{head.ref}")

    if not commits:
        print(f"  [ERRO] não há commits à frente de `{base_ref}`: nada para publicar.")
        return 1

    body = body_file.read_text(encoding="utf-8")
    errors = conventions.run_checks(args.title, branch, body, commits)

    for error in errors:
        print(f"  [ERRO] {error}")

    if errors:
        print("\nCorrija e rode de novo. Nada foi enviado.")
        return 1

    for warning in type_warnings(args.title, branch):
        print(f"  [AVISO] {warning}")

    if args.update_existing:
        return update_existing(args, branch, body_file)

    # Branch só em origin: nada a enviar (e `git push origin <nome>` falharia).
    push = push_command(branch) if head.local else None
    create = create_command(args.base, branch, args.title, body_file, args.draft)
    ready, reason = collect.gh_ready()
    slug = repo_slug(collect.git_out("remote", "get-url", "origin") or "")
    link = (
        f"https://github.com/{slug}/compare/{args.base}...{branch}?expand=1"
        if slug
        else None
    )

    if args.dry_run or not ready:
        if not args.dry_run:
            print(f"  [AVISO] `gh` indisponível ({reason}); comandos não executados.")

        print("\nComandos (rode nesta ordem):\n")

        if push:
            print(f"  {show(push)}")

        print(f"  {show(create)}")

        if link:
            print(f"\nOu abra pelo navegador: {link}")

        return 0

    pr = collect.gh_json("pr", "view", branch, "--json", "number,url,state,title,body")
    existing = pr if isinstance(pr, dict) and pr.get("state") == "OPEN" else None

    if push:
        pushed = run(push)
        sys.stdout.write(pushed.stdout)
        sys.stderr.write(pushed.stderr)

        if pushed.returncode != 0:
            print("  [ERRO] o push falhou; o PR não foi criado.")
            return 1

    if existing:
        done = "só o push foi feito" if push else "nada foi enviado"
        print(f"\nPR já existe para a branch: {existing['url']} ({done}).")
        print(describe_difference(existing, args.title, body))

        return 0

    created = run(create)

    if created.returncode != 0:
        print(f"  [ERRO] `gh pr create` falhou:\n{created.stderr.strip()}")
        sent = "O push foi feito. " if push else ""
        print(f"\n{sent}Para criar o PR: {show(create)}")
        return 1

    url = created.stdout.strip().splitlines()[-1] if created.stdout.strip() else ""
    print(f"\nPR criado: {url}")
    cleanup(body_file)

    return 0


def describe_difference(existing: dict, title: str, body: str) -> str:
    """Diz se o título e o corpo do PR aberto diferem dos que foram passados."""
    if "title" not in existing and "body" not in existing:
        return "Título e corpo não foram comparados."

    title_same = same_text(existing.get("title"), title)
    body_same = same_text(existing.get("body"), body)

    if title_same and body_same:
        return "Título e corpo do PR já estão iguais aos passados."

    changed = " e ".join(
        name
        for name, same in (("o título", title_same), ("o corpo", body_same))
        if not same
    )

    return (
        f"Título e corpo **não** foram alterados; {changed} difere(m) do PR atual. "
        "Para atualizar (confirmação separada do push): publish --update-existing."
    )


def update_existing(args: argparse.Namespace, branch: str, body_file: Path) -> int:
    """`gh pr edit` do título e do corpo do PR aberto; sem push."""
    if args.draft:
        print("  [ERRO] --draft não se aplica a --update-existing.")
        return 1

    ready, reason = collect.gh_ready()

    if args.dry_run or not ready:
        if not args.dry_run:
            print(f"  [AVISO] `gh` indisponível ({reason}); comando não executado.")

        # O agente só repassa esta saída ao usuário: título e corpo inteiros.
        text = body_file.read_text(encoding="utf-8").rstrip("\n")

        print(f"\nTítulo que seria aplicado:\n\n  {args.title}")
        fence = "~~~~"

        while fence in text:
            fence += "~"

        print(f"\nCorpo que seria aplicado:\n\n{fence}markdown\n{text}\n{fence}")
        print(f"\nComando:\n\n  {show(edit_command(branch, args.title, body_file))}")

        return 0

    pr = collect.gh_json("pr", "view", branch, "--json", "number,url,state,title,body")

    if not isinstance(pr, dict) or pr.get("state") != "OPEN":
        print(f"  [ERRO] não há PR aberto para `{branch}`: nada para atualizar.")
        return 1

    body = body_file.read_text(encoding="utf-8")

    if same_text(pr.get("title"), args.title) and same_text(pr.get("body"), body):
        print(f"\nO PR já está atualizado: {pr['url']} (nada foi editado).")
        cleanup(body_file)

        return 0

    edited = run(edit_command(str(pr["number"]), args.title, body_file))

    if edited.returncode != 0:
        print(f"  [ERRO] `gh pr edit` falhou:\n{edited.stderr.strip()}")
        return 1

    print(f"\nPR atualizado (título e corpo): {pr['url']}")
    cleanup(body_file)

    return 0


def cleanup(body_file: Path) -> None:
    """Remove a descrição temporária, só se estiver na pasta temporária do sistema."""
    temp = Path(tempfile.gettempdir()).resolve()

    if body_file.resolve().is_relative_to(temp):
        body_file.unlink(missing_ok=True)


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Apoio da skill publicar-pr.")
    commands = parser.add_subparsers(dest="command", required=True)

    state_parser = commands.add_parser(
        "state", help="estado da branch (somente leitura)"
    )
    state_parser.add_argument("--base", default="develop")
    state_parser.add_argument("--head", help="branch a publicar (padrão: a atual)")

    publish_parser = commands.add_parser("publish", help="push + gh pr create")
    publish_parser.add_argument("--base", default="develop")
    publish_parser.add_argument("--head", help="branch a publicar (padrão: a atual)")
    publish_parser.add_argument("--title", required=True)
    publish_parser.add_argument("--body-file", required=True)
    publish_parser.add_argument("--draft", action="store_true")
    publish_parser.add_argument("--dry-run", action="store_true")
    publish_parser.add_argument(
        "--update-existing",
        action="store_true",
        help="atualiza título e corpo do PR aberto (gh pr edit); não faz push",
    )

    args = parser.parse_args(argv)

    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8")

    return state(args) if args.command == "state" else publish(args)


if __name__ == "__main__":
    raise SystemExit(main())
