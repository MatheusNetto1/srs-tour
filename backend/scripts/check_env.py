"""Valida as ferramentas e versões mínimas do ambiente (`make check`).

As versões mínimas não ficam aqui: vêm de `.python-version` e `.nvmrc` (raiz) e
de `requires-poetry` em `backend/pyproject.toml`.

Também compara `backend/.env` com `backend/.env.example` e lista as variáveis do
exemplo que faltam no `.env` (um `.env` antigo costuma ficar para trás quando uma
variável nova entra). A severidade vem de `backend/app/core/config.py`:

- **erro** (`REQUIRED_ENV`): sem padrão em `config.py` (`DATABASE_URL`, `SECRET_KEY`:
  importar `app` falha) ou com padrão que quebra o desenvolvimento (`APP_ENV`: o
  padrão `production` exige chave forte e muda o comportamento do dev);
- **aviso**: o resto tem padrão seguro ou é opcional (`ADMIN_*`, só para o
  `make seed`; `TEST_DATABASE_URL`, só para `make test`).

Sem `backend/.env` (clone limpo) só avisa para rodar `make env`.

Usa apenas a biblioteca padrão para rodar antes de `poetry install`.
"""

import re
import shutil
import subprocess
import sys
import tomllib
from pathlib import Path

BACKEND_DIR = Path(__file__).resolve().parent.parent
ROOT_DIR = BACKEND_DIR.parent
ENV_FILE = BACKEND_DIR / ".env"
EXAMPLE_FILE = BACKEND_DIR / ".env.example"

# Variáveis cuja ausência no .env reprova (ver o docstring). Um teste confere que
# acompanha o `config.py`.
REQUIRED_ENV = ("DATABASE_URL", "SECRET_KEY", "APP_ENV")
ENV_REASONS = {
    "DATABASE_URL": "sem padrão: o backend não inicia sem ela.",
    "SECRET_KEY": "sem padrão: o backend não inicia sem ela.",
    "APP_ENV": (
        "sem ela o backend assume `production` (exige SECRET_KEY de 32+ caracteres "
        "e rejeita a senha de exemplo do admin), e não sobe em desenvolvimento."
    ),
    "TEST_DATABASE_URL": "sem ela `make test` aborta.",
    "ADMIN_EMAIL": "opcional: o `make seed` precisa dela para criar o admin.",
    "ADMIN_PASSWORD": "opcional: o `make seed` precisa dela para criar o admin.",
}
SECRET_KEY_HINT = (
    'SECRET_KEY=<gere uma: python -c "import secrets; '
    'print(secrets.token_urlsafe(48))">'
)
ENV_LINE_RE = re.compile(r"^\s*(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=(.*)$")


def parse_minimum(text: str, source: str) -> tuple[int, int]:
    match = re.search(r"(\d+)(?:\.(\d+))?", text)

    if not match:
        raise SystemExit(f"Não foi possível ler a versão mínima de {source}: {text!r}")

    return int(match.group(1)), int(match.group(2) or 0)


def read_pin(name: str) -> tuple[int, int]:
    return parse_minimum((ROOT_DIR / name).read_text(encoding="utf-8"), name)


def read_poetry_minimum() -> tuple[int, int]:
    pyproject = tomllib.loads((BACKEND_DIR / "pyproject.toml").read_text("utf-8"))
    constraint = pyproject["tool"]["poetry"]["requires-poetry"]

    return parse_minimum(constraint, "backend/pyproject.toml (requires-poetry)")


def read_env_lines(path: Path) -> dict[str, str]:
    """Chaves e valores de um arquivo `.env` (ignora comentários e linhas vazias)."""
    values: dict[str, str] = {}

    # utf-8-sig: um .env com BOM (PowerShell 5.1, alguns editores) não pode
    # esconder a primeira variável.
    for line in path.read_text(encoding="utf-8-sig").splitlines():
        match = ENV_LINE_RE.match(line)

        if match:
            values[match.group(1)] = match.group(2).strip()

    return values


def missing_env_messages(
    env_file: Path, example_file: Path
) -> tuple[list[str], list[str]]:
    """(erros, avisos) das variáveis do exemplo que faltam no `.env`."""
    if not env_file.exists() or not example_file.exists():
        return [], []

    present = read_env_lines(env_file)
    errors, warnings = [], []

    for name, value in read_env_lines(example_file).items():
        if name in present:
            continue

        line = SECRET_KEY_HINT if name == "SECRET_KEY" else f"{name}={value}"
        reason = ENV_REASONS.get(name, "opcional: tem padrão em config.py.")
        message = f"backend/.env sem {name}: {reason} Acrescente a linha: {line}"

        (errors if name in REQUIRED_ENV else warnings).append(message)

    return errors, warnings


def build_tools() -> list[tuple[str, list[str], tuple[int, int] | None]]:
    # nome, comando que imprime a versão, versão mínima (None = só precisa existir)
    return [
        ("Python", [sys.executable, "--version"], read_pin(".python-version")),
        ("Poetry", ["poetry", "--version"], read_poetry_minimum()),
        ("Node", ["node", "--version"], read_pin(".nvmrc")),
        ("npm", ["npm", "--version"], None),
        ("Docker", ["docker", "--version"], None),
    ]


def read_version(command: list[str]) -> tuple[int, ...] | None:
    # which() resolve extensões do Windows (npm vira npm.cmd).
    executable = shutil.which(command[0])

    if executable is None:
        return None

    try:
        result = subprocess.run(
            [executable, *command[1:]],
            capture_output=True,
            text=True,
            timeout=30,
            check=False,
        )
    except (OSError, subprocess.SubprocessError):
        return None

    match = re.search(r"(\d+(?:\.\d+)+)", result.stdout + result.stderr)

    if not match:
        return None

    return tuple(int(part) for part in match.group(1).split("."))


def docker_ok(*args: str) -> bool:
    try:
        result = subprocess.run(
            ["docker", *args], capture_output=True, timeout=30, check=False
        )
    except (OSError, subprocess.SubprocessError):
        return False

    return result.returncode == 0


def report_env() -> bool:
    """Imprime os problemas do `backend/.env`; True se houver erro."""
    if not ENV_FILE.exists():
        print("  [aviso] backend/.env não existe: rode 'make env' (ou 'make setup')")

    errors, warnings = missing_env_messages(ENV_FILE, EXAMPLE_FILE)

    for message in errors:
        print(f"  [ERRO] {message}")

    for message in warnings:
        print(f"  [aviso] {message}")

    return bool(errors)


def main() -> int:
    if "--env-only" in sys.argv[1:]:
        # Usado por `make up`, `make back-dev` etc.: só o .env, sem exigir as
        # ferramentas (Node, Poetry, Docker) que o alvo em questão não usa.
        print("Verificando backend/.env...")

        if report_env():
            print("\nCorrija os itens [ERRO] acima antes de subir o ambiente.")
            return 1

        return 0

    print("Verificando ferramentas...")
    failed = False

    for name, command, minimum in build_tools():
        version = read_version(command)
        needed = f" (mínimo {minimum[0]}.{minimum[1]})" if minimum else ""

        if version is None:
            print(f"  [ERRO] {name}: não encontrado{needed}")
            failed = True
        elif minimum and version[:2] < minimum:
            found = ".".join(map(str, version))
            print(f"  [ERRO] {name} {found}: mínimo exigido {minimum[0]}.{minimum[1]}")
            failed = True
        else:
            print(f"  [ok]   {name} {'.'.join(map(str, version))}")

    if shutil.which("docker") and not docker_ok("compose", "version"):
        print("  [ERRO] Docker Compose (plugin 'docker compose') não encontrado")
        failed = True

    failed = report_env() or failed

    if failed:
        print("\nAmbiente incompleto: corrija os itens [ERRO] acima.")
        return 1

    if not docker_ok("info"):
        print("  [aviso] o daemon do Docker não está rodando (necessário para make up)")

    print("\nAmbiente OK.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
