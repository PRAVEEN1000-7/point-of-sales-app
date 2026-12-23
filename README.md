# Mecandria POS

A simple, fast and modern **bakery Point of Sale** application. A cashier picks
products from a visual grid, builds a cart, captures the customer's name and
contact, and prints a bill. Every completed bill is saved for later viewing and
summarised on a dashboard.

Mecandria POS is a **fully independent** application (its own database and login)
built on the same stack and conventions as Mecandria ERP, but with no integration
or shared data.

---

## ✨ Features

| Module | Super Admin | Cashier | Description |
|---|:---:|:---:|---|
| **Dashboard** | ✅ | ✅ | Today's sales & orders, most-sold product, best sales day, 7‑day trend and top‑products charts. |
| **Point of Sale** | ✅ | ✅ | Visual product grid, cart with live totals, customer capture, printable bill, duplicate‑submission protection. |
| **Billing History** | ✅ | ✅ | Search/filter past bills and reprint any of them. |
| **Product Master** | ✅ | ❌ | Create/edit products with image, description, price and Active/Inactive status. |
| **User Management** | ✅ | ❌ | Create/edit cashier accounts and activate/deactivate logins. |

Roles are enforced **both in the frontend and on the server**, so a cashier cannot
reach Super Admin screens even via a direct link or a direct API call.

## 🧱 Tech stack

| Layer | Technology |
|---|---|
| Frontend | React + TypeScript, Vite, Tailwind CSS v4, Recharts, React Router |
| Backend | FastAPI (Python), SQLAlchemy ORM, Alembic migrations, Pydantic validation |
| Database | PostgreSQL |
| Auth | JWT access tokens, bcrypt‑hashed passwords, role‑based access control |
| Images | Uploaded to the backend and served from `/static/uploads` |

## 📁 Project structure

```
POS/
├── backend/          # FastAPI application
│   ├── app/          # routers, models, schemas, auth, config, seed
│   ├── static/uploads/   # uploaded product images
│   ├── alembic.ini
│   ├── requirements.txt
│   └── .env.example
├── frontend/         # React + Vite + Tailwind app
│   ├── src/
│   └── .env.example
├── database/         # Schema, SQL scripts, Alembic migrations and seed data
│   ├── migrations/   # Alembic environment + versions
│   ├── schema.sql    # Plain-SQL reference schema
│   └── seed.sql      # Plain-SQL seed (alternative to the Python seeder)
└── README.md
```

Currency is **Indian Rupee (₹)**. Taxes and discounts are intentionally out of
scope for this proof of concept.

---

# 🚀 Setup — from a fresh environment

The commands below are written for **Windows PowerShell** (the primary target).
Equivalent macOS/Linux commands are given where they differ.

> Run backend commands from the `backend/` folder, frontend commands from
> `frontend/`, and database commands from the project root unless stated otherwise.

## 1. Required software

Install these first (any recent version is fine; tested versions in brackets):

| Software | Version tested | Download |
|---|---|---|
| **Python** | 3.11 – 3.12 | <https://www.python.org/downloads/> |
| **Node.js** (includes npm) | 18+ (tested 24) | <https://nodejs.org/> |
| **PostgreSQL** | 14+ (tested 18) | <https://www.postgresql.org/download/> |
| **Git** | any | <https://git-scm.com/> |

Verify they are installed:

```powershell
python --version
node --version
npm --version
psql --version
```

> On Windows, if `psql` is not recognised, add the PostgreSQL `bin` folder to your
> PATH, e.g. `C:\Program Files\PostgreSQL\18\bin`, or call it with the full path.

## 2. Create a new database, 3. a database user, 4. grant permissions

All three steps are done with a short SQL script run as the PostgreSQL
superuser (`postgres`). **Choose your own strong password** — do not reuse the
example below.

Open a superuser `psql` session:

```powershell
# Windows (you will be prompted for the postgres superuser password)
psql -U postgres -h localhost
```

```bash
# macOS / Linux
sudo -u postgres psql
```

Then run (replace `CHANGE_ME_STRONG` with your own password):

```sql
-- 3. Create a dedicated application user with a password
CREATE ROLE mecandria_pos WITH LOGIN PASSWORD 'CHANGE_ME_STRONG';

-- 2. Create the database owned by that user
CREATE DATABASE mecandria_pos OWNER mecandria_pos;

-- 4. Grant permissions
GRANT ALL PRIVILEGES ON DATABASE mecandria_pos TO mecandria_pos;

-- Connect to the new database and grant schema rights
-- (PostgreSQL 15+ restricts the public schema by default)
\connect mecandria_pos
GRANT ALL ON SCHEMA public TO mecandria_pos;
ALTER DATABASE mecandria_pos OWNER TO mecandria_pos;

\quit
```

> Because the `mecandria_pos` role **owns** the database and the `public` schema,
> it can create the tables during migration. No further grants are needed.

## 5. Configure environment variables

Credentials are **never hardcoded** — they live in gitignored `.env` files.

**Backend** — copy the example and edit it:

```powershell
cd backend
Copy-Item .env.example .env
```

```bash
# macOS / Linux
cd backend && cp .env.example .env
```

Edit `backend/.env` and set at least:

```ini
# Use the user + password + database you created in steps 2–4
DATABASE_URL=postgresql+psycopg2://mecandria_pos:CHANGE_ME_STRONG@localhost:5432/mecandria_pos

# A long random string — generate one with the command below
SECRET_KEY=paste-a-long-random-string-here
```

Generate a secure `SECRET_KEY`:

```powershell
python -c "import secrets; print(secrets.token_urlsafe(48))"
```

You can also change the default seed logins (`DEFAULT_ADMIN_EMAIL`,
`DEFAULT_ADMIN_PASSWORD`, etc.) in `.env` before seeding.

**Frontend** — the defaults work out of the box via the Vite dev proxy, so this
step is optional:

```powershell
cd ..\frontend
Copy-Item .env.example .env   # only needed if the backend runs on a non-default URL
```

## 6. Install backend and frontend dependencies

**Backend** (create and activate a virtual environment, then install):

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
```

```bash
# macOS / Linux
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
```

**Frontend**:

```powershell
cd ..\frontend
npm install
```

## 7. Run database migrations and seed data

With the virtual environment active, from the **`backend/`** folder:

```powershell
cd ..\backend
# Create all tables (reads DATABASE_URL from your .env)
alembic upgrade head

# Seed the default Super Admin, a demo cashier, and sample products
python -m app.seed
```

The seeder prints the login credentials it created. It is idempotent — running
it again will not create duplicates.

> **Alternative (plain SQL):** instead of the two commands above you can run
> `psql -U mecandria_pos -d mecandria_pos -f ..\database\schema.sql` followed by
> `psql -U mecandria_pos -d mecandria_pos -f ..\database\seed.sql`.
>
> **Note:** the backend also auto-seeds on first startup if the database is empty
> (controlled by `AUTO_SEED` in `.env`), so a fresh install is usable immediately
> even if you skip `python -m app.seed`.

## 8. Start the applications

Open **two terminals**.

**Terminal 1 — backend** (from `backend/`, venv active):

```powershell
uvicorn app.main:app --reload --port 8000
```

- API: <http://localhost:8000>
- Interactive API docs (Swagger): <http://localhost:8000/docs>

**Terminal 2 — frontend** (from `frontend/`):

```powershell
npm run dev
```

- App: <http://localhost:5173>

The Vite dev server proxies `/api` and `/static` to the backend on port 8000, so
no CORS configuration is needed during development.

## 9. Access the application & initial login

Open <http://localhost:5173> and sign in with the seeded accounts:

| Role | Email | Password |
|---|---|---|
| **Super Admin** | `admin@mecandria.com` | `Admin@123` |
| **Cashier** | `cashier@mecandria.com` | `Cashier@123` |

> ⚠️ **Change these passwords immediately** after first login (Super Admin →
> **User Management** → edit the user), or set your own values in `backend/.env`
> *before* seeding.

**First steps as Super Admin**

1. Go to **Product Master** and add/verify your products (only *Active* products
   show on the billing screen).
2. Go to **User Management** to create real cashier accounts and deactivate the
   demo accounts.
3. Open **Point of Sale**, build a cart, capture the customer details and
   **Finalize & Print** a bill.
4. Review figures on the **Dashboard** and past bills in **Billing History**.

---

## 🏗️ Production build (optional)

```powershell
# Frontend static bundle (outputs to frontend/dist)
cd frontend
npm run build

# Backend without auto-reload
cd ..\backend
uvicorn app.main:app --host 0.0.0.0 --port 8000
```

Set `AUTO_SEED=false` in production and serve the built frontend behind your web
server / reverse proxy, pointing `VITE_API_BASE_URL` at the backend.

## 🧰 Troubleshooting

| Problem | Fix |
|---|---|
| `psql: command not found` | Add PostgreSQL's `bin` directory to PATH, or use the full path to `psql.exe`. |
| `password authentication failed` | The `DATABASE_URL` in `.env` doesn't match the role/password from steps 3–4. |
| `Cannot reach the server. Is the backend running?` | Start the backend (step 8) and confirm it's on port 8000. |
| `alembic: command not found` | Activate the virtual environment first (step 6). |
| Port already in use | Change `--port` for uvicorn, or the `server.port` in `frontend/vite.config.ts`. |

## 🔒 Notes on security & data

- Passwords are stored only as bcrypt hashes — never in plain text.
- Access tokens are JWTs signed with your `SECRET_KEY`; keep it secret.
- Role checks are enforced on every protected API endpoint, independently of the UI.
- Duplicate bill submissions are prevented using a per-checkout idempotency key.
- `.env` files and uploaded images are gitignored.
