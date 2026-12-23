-- ===========================================================================
-- Mecandria POS - Reference schema (PostgreSQL)
-- ---------------------------------------------------------------------------
-- This is a plain-SQL reference that mirrors the SQLAlchemy models and the
-- Alembic migration (database/migrations/versions/0001_initial_schema.py).
--
-- Recommended path: run Alembic migrations (see README step 7).
-- This file is provided for manual setup / documentation.
--
-- Run against an already-created database, e.g.:
--   psql -U mecandria_pos -d mecandria_pos -f database/schema.sql
-- ===========================================================================

CREATE TABLE IF NOT EXISTS users (
    id              SERIAL PRIMARY KEY,
    name            VARCHAR(120) NOT NULL,
    email           VARCHAR(255) NOT NULL,
    password_hash   VARCHAR(255) NOT NULL,
    role            VARCHAR(20)  NOT NULL DEFAULT 'cashier',
    is_active       BOOLEAN      NOT NULL DEFAULT TRUE,
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at      TIMESTAMPTZ
);
CREATE UNIQUE INDEX IF NOT EXISTS ix_users_email ON users (email);

CREATE TABLE IF NOT EXISTS products (
    id              SERIAL PRIMARY KEY,
    name            VARCHAR(150) NOT NULL,
    image_url       TEXT,
    description     TEXT,
    price           NUMERIC(10, 2) NOT NULL,
    is_active       BOOLEAN      NOT NULL DEFAULT TRUE,
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at      TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS bills (
    id                SERIAL PRIMARY KEY,
    bill_number       VARCHAR(40)  NOT NULL,
    customer_name     VARCHAR(150) NOT NULL,
    customer_contact  VARCHAR(40)  NOT NULL,
    total_amount      NUMERIC(12, 2) NOT NULL,
    idempotency_key   VARCHAR(64),
    created_by_id     INTEGER      NOT NULL REFERENCES users (id),
    created_at        TIMESTAMPTZ  NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS ix_bills_bill_number     ON bills (bill_number);
CREATE UNIQUE INDEX IF NOT EXISTS ix_bills_idempotency_key ON bills (idempotency_key);
CREATE INDEX        IF NOT EXISTS ix_bills_created_at       ON bills (created_at);

CREATE TABLE IF NOT EXISTS bill_items (
    id            SERIAL PRIMARY KEY,
    bill_id       INTEGER      NOT NULL REFERENCES bills (id) ON DELETE CASCADE,
    product_id    INTEGER      REFERENCES products (id) ON DELETE SET NULL,
    product_name  VARCHAR(150) NOT NULL,
    quantity      INTEGER      NOT NULL,
    unit_price    NUMERIC(10, 2) NOT NULL,
    line_total    NUMERIC(12, 2) NOT NULL
);
CREATE INDEX IF NOT EXISTS ix_bill_items_bill_id ON bill_items (bill_id);

-- If you create tables manually with this file (instead of Alembic), record the
-- migration as applied so Alembic will not try to re-create them:
--   CREATE TABLE IF NOT EXISTS alembic_version (version_num VARCHAR(32) NOT NULL);
--   INSERT INTO alembic_version (version_num) VALUES ('0001_initial');
