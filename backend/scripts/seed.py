"""Popula o banco de desenvolvimento com dados iniciais (`make seed`).

Como adicionar dados:

1. Crie uma função `seed_<recurso>(session: Session) -> None` neste arquivo.
2. Deixe-a idempotente: busque o registro por uma chave natural (e-mail, nome
   etc.) e só crie se não existir, para que `make seed` possa rodar várias
   vezes sem duplicar nem falhar. Nunca reative registro inativo
   implicitamente.
3. Reaproveite o repository/service do domínio. Senhas só via
   `app.core.security`.
4. Registre a função em `SEEDERS` (roda em todo ambiente, como o admin
   inicial) ou em `DEV_SEEDERS` (dados de exemplo, só com `APP_ENV=dev`).

O script usa `DATABASE_URL`, nunca `TEST_DATABASE_URL`.
"""

from collections.abc import Callable

from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.database import SessionLocal
from scripts.seed_admin import seed_admin_user
from scripts.seed_content import seed_indicators, seed_reports

Seeder = Callable[[Session], None]

SEEDERS: list[Seeder] = [seed_admin_user]

# Conteúdo de exemplo: só com APP_ENV=dev, o mesmo critério do validador de
# SECRET_KEY em `app/core/config.py`. Fora de dev, nada disso é publicado.
DEV_SEEDERS: list[Seeder] = [seed_indicators, seed_reports]


def select_seeders() -> list[Seeder]:
    if settings.app_env == "dev":
        return [*SEEDERS, *DEV_SEEDERS]

    if DEV_SEEDERS:
        print("Seeders de conteúdo ignorados: APP_ENV diferente de dev.")

    return list(SEEDERS)


def main() -> None:
    seeders = select_seeders()

    if not seeders:
        print("Nenhum seed definido; nada foi inserido.")
        return

    with SessionLocal() as session:
        for seeder in seeders:
            seeder(session)
            print(f"Seed aplicado: {seeder.__name__}")


if __name__ == "__main__":
    main()
