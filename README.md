# Refund Requests System (Django + DRF + React)

This repository implements a small refund-request processing system with:

- Django + Django REST Framework backend
- Postgres database
- Redis cache (24h IBAN validation caching)
- OpenAPI schema + Swagger UI (DEBUG-only)
- React frontend (scaffold; minimal UI)
- Docker + docker-compose for one-command boot

## Quick start (Docker)

```bash
docker compose -f docker-compose.yml -f docker-compose.dev.yml up --build
```

Backend:
- API root: `http://localhost:8000/api/v1/`
- Swagger UI: `http://localhost:8000/api/docs/`
- Schema: `http://localhost:8000/api/schema/`

Frontend:
- `http://localhost:3000/`
  - `/api/*` is proxied to the backend container.

## Local development (without Docker)

### Backend (Poetry)

```bash
cd backend
poetry install

# SQLite default (good for fast local dev)
poetry run python manage.py migrate
poetry run python manage.py createsuperuser
poetry run python manage.py runserver
```

To switch to Postgres/Redis locally, export env vars:

```bash
export DB_ENGINE=django.db.backends.postgresql
export DB_NAME=refunds
export DB_USER=refunds
export DB_PASSWORD=refunds
export DB_HOST=localhost
export DB_PORT=5432
export REDIS_URL=redis://localhost:6379/1
```

### Backend (pip fallback)

```bash
cd backend
poetry export -f requirements.txt --without-hashes -o requirements.txt
python -m venv .venv && . .venv/bin/activate
pip install -r requirements.txt
```

### Frontend

```bash
cd frontend
npm install
npm run dev
```

## Tooling

### Lint

```bash
cd backend
poetry run ruff check .
```

### Type checking

```bash
cd backend
poetry run mypy .
```

## API notes

### Status transitions

Refund requests have 3 states:

- `pending` → `approved` or `rejected`
- `approved` and `rejected` are terminal

Admin-only status changes must create an audit row in `RefundStatusHistory`.

### IBAN validation

- `services.iban.validate_iban()` calls external service via `infra.iban_client.IbanClient`
- Results are cached in Redis for 24 hours
- External failures are mapped to HTTP 503
