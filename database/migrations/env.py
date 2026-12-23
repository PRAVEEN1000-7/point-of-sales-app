"""Alembic environment.

Run from the backend/ directory (where alembic.ini lives):
    alembic upgrade head

The database URL and the ORM metadata are imported from the backend app, so the
migrations always match the models and no credentials are stored in config files.
"""
from logging.config import fileConfig

from alembic import context
from sqlalchemy import create_engine, pool

# The app package is importable because alembic.ini sets prepend_sys_path = .
from app.config import settings  # noqa: E402
from app.database import Base  # noqa: E402
from app import models  # noqa: F401,E402  (import registers all models on Base.metadata)

config = context.config

# NOTE: the URL is used directly (not via config.set_main_option) so that special
# characters such as '%' in a URL-encoded password are not treated as ConfigParser
# interpolation syntax.
DATABASE_URL = settings.database_url

if config.config_file_name is not None:
    fileConfig(config.config_file_name)

target_metadata = Base.metadata


def run_migrations_offline() -> None:
    context.configure(
        url=DATABASE_URL,
        target_metadata=target_metadata,
        literal_binds=True,
        dialect_opts={"paramstyle": "named"},
        compare_type=True,
    )
    with context.begin_transaction():
        context.run_migrations()


def run_migrations_online() -> None:
    connectable = create_engine(DATABASE_URL, poolclass=pool.NullPool, future=True)
    with connectable.connect() as connection:
        context.configure(
            connection=connection,
            target_metadata=target_metadata,
            compare_type=True,
        )
        with context.begin_transaction():
            context.run_migrations()


if context.is_offline_mode():
    run_migrations_offline()
else:
    run_migrations_online()
