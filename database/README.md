# Database

PostgreSQL schema, migrations and seed data for Mecandria POS.

## Contents

| Path | Purpose |
|---|---|
| `migrations/` | Alembic migration environment and versioned migration scripts. This is the **recommended** way to create/upgrade the schema. |
| `migrations/versions/0001_initial_schema.py` | Initial schema: `users`, `products`, `bills`, `bill_items`. |
| `schema.sql` | A plain-SQL reference of the same schema, for manual setup or inspection. |
| `seed.sql` | A plain-SQL seed (default Super Admin, demo cashier, sample products) as an alternative to the Python seeder. |

## Recommended workflow (Alembic)

Run from the **`backend/`** folder with the virtual environment active and
`DATABASE_URL` set in `backend/.env`:

```bash
alembic upgrade head      # apply all migrations
python -m app.seed        # insert default users + sample products
```

Create a new migration after changing the models:

```bash
alembic revision --autogenerate -m "describe your change"
alembic upgrade head
```

## Manual workflow (plain SQL)

```bash
psql -U mecandria_pos -d mecandria_pos -f database/schema.sql
psql -U mecandria_pos -d mecandria_pos -f database/seed.sql
```

## Entities

| Entity | Holds | Relationships |
|---|---|---|
| `users` | Super Admin and cashier accounts | A user creates many bills |
| `products` | Bakery products with image, price and status | A product appears on many bill items |
| `bills` | Customer name, contact, total and date | A bill has many bill items |
| `bill_items` | Product snapshot, quantity, unit price, line total | Each item belongs to one bill and one product |

See the project root `README.md` for full setup instructions.
