# EMP API (Phase 0 scaffold)

FastAPI + SQLAlchemy (async) + Postgres + Redis/Celery + MinIO.

Frontend stays mock-backed until Phase 1 swaps `src/api/*` to this service.

## Layout

```
backend/
  app/
    main.py              # FastAPI entry
    api/routes/          # HTTP routers (health now)
    core/                # settings, JWT helpers
    db/                  # engine, session, Base
    workers/celery_app.py
  alembic/               # migrations (empty until Phase 1 models)
  Dockerfile
  docker-compose.yml
  requirements.txt
  .env.example
```

## Quick start (Docker)

```bash
cd backend
docker compose up --build
```

- API docs: http://localhost:8000/docs  
- Health: http://localhost:8000/health  
- MinIO console: http://localhost:9001 (`empminio` / `empminio-secret`)

## Local Python (without Docker API)

Use **Python 3.12** (see `.python-version`). 3.14 is not recommended for pinned wheels.

```bash
cd backend
py -3.12 -m venv .venv312
# Windows: .venv312\Scripts\activate
# Unix:    source .venv312/bin/activate
pip install -r requirements.txt
copy .env.example .env   # or: cp .env.example .env
uvicorn app.main:app --reload --port 8000
```

Smoke (no DB required; from `backend/`):

```bash
python scripts/smoke_health.py
# or: PYTHONPATH=. uvicorn app.main:app --reload --port 8000
```

Still need Postgres/Redis from Compose when Phase 1 models land:

```bash
docker compose up db redis minio minio-init -d
```

> Docker Desktop is optional for Phase 0 API-only smoke. Compose is the path for full stack.

## Celery

```bash
celery -A app.workers.celery_app.celery_app worker --loglevel=INFO
```

Ping task: `emp.ping` → `"pong"`.

## Next (Phase 1)

Models + Alembic migration, tenant RLS, JWT login, provisioning Celery job, RBAC/`can()`, entitlements. See `docs/SERVER_ENFORCEMENT.md` and the backend todo list from the PRD roadmap.
