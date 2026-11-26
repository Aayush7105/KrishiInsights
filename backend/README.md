# KrishiInsights Backend (FastAPI)

Versioned REST API exposing the Stage 4 agricultural, regional, seasonal, and rainfall analytics.

**API base:** `/api/v1` · **Swagger:** `/docs` · **ReDoc:** `/redoc` · **OpenAPI:** `/openapi.json`

Full endpoint reference, units, error codes, and benchmark results:
[`../docs/API_DOCUMENTATION.md`](../docs/API_DOCUMENTATION.md).

---

## 1. Layout

```
backend/
├── app/
│   ├── main.py                 # App factory, CORS, routers, exception handlers
│   ├── api/
│   │   ├── deps.py             # DbSession dependency
│   │   └── routes/
│   │       ├── health.py       # GET /api/health
│   │       ├── analytics.py    # /api/v1/analytics/*
│   │       ├── agriculture.py  # GET /api/v1/agriculture/records
│   │       └── metadata.py     # GET /api/v1/metadata/filters
│   ├── core/
│   │   ├── config.py           # .env loading, DATABASE_URL, API_PREFIX
│   │   └── errors.py           # ApiError hierarchy + error envelope
│   ├── database/
│   │   ├── base.py             # Declarative Base
│   │   └── session.py          # Engine + get_db dependency
│   ├── models/agriculture.py   # State, District, Crop, AgriculturalRecord, RainfallRecord
│   ├── schemas/                # common, analytics, records, metadata Pydantic models
│   ├── services/               # analytics_service, records_service, metadata_service
│   └── utils/serialization.py  # NumPy/NaN-safe JSON conversion
├── tests/
│   ├── test_health.py
│   ├── test_stage3_ingestion.py
│   └── test_stage5_api.py
└── requirements.txt
```

**Separation of concerns:** routes handle HTTP only; services orchestrate queries and translate
DataFrames into schemas; analytical SQL stays in `ml/src/analytics/`.

---

## 2. Setup

```bash
# From the repository root
docker compose up -d postgres
cp .env.example .env
.venv/bin/alembic upgrade head
.venv/bin/python scripts/run_ingestion.py --full
```

`DATABASE_URL` is mandatory. The app raises at import when it is missing. Both a local Docker
PostgreSQL 17 URL and a Neon pooled/direct pair are supported (see `.env.example`).

Install dependencies if needed:

```bash
.venv/bin/pip install -r backend/requirements.txt
```

---

## 3. Run

```bash
.venv/bin/python -m uvicorn app.main:app --app-dir backend --reload --port 8000
```

`--app-dir backend` makes `app.*` importable. The analytics service also inserts the repository
root into `sys.path` so `ml.src.analytics` imports resolve without installing the `ml` package.

---

## 4. Test

```bash
.venv/bin/python -m pytest backend/tests -q
```

Stage 5 tests are read-only integration tests against PostgreSQL. They skip automatically if the
database is unreachable. Run the analytics suite as a separate invocation because both test
directories use the package name `tests`:

```bash
.venv/bin/python -m pytest backend/tests -q
.venv/bin/python -m pytest ml/tests/test_analytics.py -q
```

---

## 5. Request-Scoped Engine Binding

The Stage 4 modules call `run_query()` from `ml/src/database/connection.py`, which normally uses a
module-level cached engine. To avoid a second connection pool inside the API, the service layer
wraps each analytics call in a context manager:

```python
with bind_engine(_connection_engine(db)):
    df = get_annual_production_trends(...)
```

`bind_engine` stores an engine in a `ContextVar`; `run_query()` prefers that engine for the duration
of the request and then restores the previous one. This keeps `ml/` usable from notebooks and
scripts unchanged while the API reuses the injected SQLAlchemy session's pool.

---

## 6. Error Handling

| Exception | Status | Notes |
| :--- | ---: | :--- |
| `InvalidFilterError` | 400 | Reversed year range, conflicting filters, unknown crop names |
| `NotFoundError` | 404 | Unknown crop/state/district |
| `RequestValidationError` | 422 | Pydantic/FastAPI validation with field details |
| `SQLAlchemyError` | 503 | Logged server-side; generic message returned |
| `Exception` | 500 | Logged server-side; generic message returned |

Envelope: `{"error": {"code", "message", "details"}}`. SQL, hostnames, and credentials are never
included in responses.

---

## 7. Adding an Endpoint

1. Add or extend a Pydantic model in `app/schemas/`.
2. Add the orchestration function in `app/services/`, reusing `analytics_session(db)` for `ml/` calls.
3. Add the route in `app/api/routes/` with explicit `Query`/`Path` constraints and a response model.
4. Register the router in `app/main.py` under `settings.API_PREFIX + "/v1"` if it is new.
5. Add an integration test in `backend/tests/` covering success, an empty result, and an invalid
   parameter.
