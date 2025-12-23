## 🚀 JEB Incubator — Monorepo (Frontend Next.js + Backend FastAPI + PostgreSQL)

This repository contains a full-stack application with a Next.js frontend, a FastAPI backend, and a PostgreSQL database, orchestrated with Docker. A Makefile provides the most useful commands to develop and run the environment quickly.

### 🔧 Prerequisites

- Docker and Docker Compose installed
- Make (GNU Make)

Optional if you run without Docker (advanced local dev):
- Node.js (to run the frontend locally)
- Python 3.10+ (to run the backend locally)

### 📁 Project structure

- `frontend/`: Next.js app (port 4000)
- `backend/`: FastAPI API (port 9000)
- `db_jeb_postgresql.sql` and `init-db.sh`: PostgreSQL initialization
- `docker-compose.yml`: services orchestration
- `Makefile`: run and utility scripts

### ⚙️ Environment variables

Create a `.env` file at the repo root if needed (for the database and backend). Minimal example (adjust as needed):

```env
POSTGRES_USER=user
POSTGRES_PASSWORD=password
POSTGRES_DB=myapp
DATABASE_URL=postgresql+psycopg2://user:password@db:5432/myapp
```

The database is exposed locally on port `5431` (mapped to `5432` in the container).

---

## 🛠️ Using the Makefile (recommended)

All common actions are available via `make`.

### Show help

```bash
make help
```

### First-time setup (build + quick start/stop)

Builds images and ensures everything starts at least once.

```bash
make setup
```

### Start the development environment

Starts all services (frontend, backend, db, sync) and prints useful URLs.

```bash
make run
```

- Frontend: `http://localhost:4000`
- API: `http://localhost:9000`

To stop, use `Ctrl+C` (if running in the foreground) or run `make down`.

### Stop services

```bash
make down
```

### Clean up (containers, orphan volumes)

```bash
make clean
```

### Build applications

```bash
make build
```

### Linting and formatting

```bash
# Run linters (Python + JS/TS)
make lint

# Format Python code (Ruff)
make format

# Auto-fix Ruff issues
make lint-fix
```

---

## 🧪 API Tests (backend)

Test scripts are available in `backend/tests/`.

- Full Python test:

```bash
docker-compose up -d           # ensure the API runs on :9000
cd backend/tests
python3 test_endpoints.py
```

- Quick Bash test:

```bash
cd backend/tests
./quick_test.sh
```

See `backend/tests/README_TESTS.md` for details and additional commands.

---

## 🔍 Docker services

The `docker-compose.yml` defines the following services:

- `frontend` (Next.js) at `http://localhost:4000`
- `backend` (FastAPI) at `http://localhost:9000`
- `db` (PostgreSQL) exposed on `localhost:5431` (internal: `5432`)
- `sync`: periodic JEB sync job (runs `fetch_jeb.py` every 5 minutes)

The database is initialized via `init-db.sh` and `db_jeb_postgresql.sql` on first start.

---

## 💻 Manual run (optional)

### Frontend only (without Docker)

```bash
cd frontend
pnpm install  # or npm install / yarn
pnpm dev      # or npm run dev
```

### Backend only (without Docker)

```bash
cd backend
python3 -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
uvicorn main:app --host 0.0.0.0 --port 9000 --reload
```

Note: without Docker, adjust `DATABASE_URL` to point to your local Postgres instance.

---

## 🧯 Troubleshooting

- Check containers status:

```bash
docker-compose ps
```

- Check backend logs:

```bash
docker logs g-svr-500-lyn-5-1-survivor-2-backend-1
```

- API not reachable:
  - Ensure `make run` is running without errors
  - Verify the database container is `healthy` (compose healthcheck)
  - Verify your `.env` environment variables

- Port already in use:
  - Frontend uses `4000`, Backend `9000`, Postgres `5431` (host). Free the ports or adjust them in `docker-compose.yml`.

---

## 📌 Notes

- Use `make run` for a quick, full launch.
- Update `.env` if needed before the first start.
- Lint and format commands require containers to be running (`docker-compose exec`).

