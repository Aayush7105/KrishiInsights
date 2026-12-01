# KrishiInsights — Agricultural Data Analytics & Crop Yield Intelligence Platform

> **Project Title:** KrishiInsights — An Agricultural Data Analytics and Crop Yield Intelligence Platform Using Machine Learning  
> **Academic Context:** Final-Year B.Tech Computer Science Project  
> **Current Status:** **Stages 1–8 complete** (data pipeline, analytics API, and the Dashboard, Data Explorer, Crop Analysis, Regional Comparison and Rainfall Analysis pages). **Stage 11 partially complete** (PDF summary and CSV records reports). Stages 9, 10 and 12 (ML model, prediction, final testing and deployment) are pending; no model or prediction feature exists yet. 105 backend and analytics tests pass; frontend type check, lint and production build are clean.

---

## 1. Project Overview & Objectives

**KrishiInsights** is a comprehensive web-based platform designed to analyze historical crop production, cultivated area, crop yield, and meteorological rainfall statistics across India's states and districts.

The platform's primary purpose is to empower researchers, policymakers, and agricultural stakeholders to explore and analyze agricultural records through interactive dashboards, multi-level geographic/temporal filters, and statistical insights. Machine learning serves as a supporting module to provide data-driven crop yield estimations under specified conditions.

### Core Objectives
1. **Historical Agricultural Analytics:** Explore and analyze historical crop production, cultivated area, and yield across India.
2. **Multi-dimensional Exploration:** Filter records across states, districts, crops, seasons (Kharif, Rabi, Summer, etc.), and harvest years.
3. **Comparative Analysis:** Compare agricultural efficiency across crops, seasons, and geographic regions.
4. **Rainfall & Meteorological Correlation:** Investigate historical precipitation patterns and evaluate statistical associations with crop yield.
5. **Interactive Statistical Visualizations:** Present descriptive statistics, trend lines, and distribution curves.
6. **Machine Learning Intelligence:** Provide regression-based crop yield estimation with documented accuracy metrics and honest caveats.
7. **Analytical Reports:** Export summary insights and reports.

---

## 2. Technology Stack

| Domain | Technology | Purpose |
| :--- | :--- | :--- |
| **Frontend** | Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4, shadcn/ui, Recharts 3, Hugeicons, next-themes, openapi-typescript | Server-rendered analytics pages, charts, URL-driven filters, light/dark theme, API types generated from OpenAPI |
| **Backend API** | Python 3.12 (3.9+ supported), FastAPI, Pydantic v2, SQLAlchemy 2.x | Versioned REST API, validation, dependency injection, OpenAPI docs |
| **Database** | PostgreSQL 17 (local, via Homebrew or Docker), Neon Serverless PostgreSQL (supported deployment), Alembic | Central relational storage for agricultural and rainfall records |
| **Data & ML** | Pandas, NumPy, Scikit-learn, Matplotlib, Seaborn, Joblib | Data processing, statistical analytics, regression pipelines |
| **Tooling** | Git, Postman, ReportLab | Version control, endpoint testing, report generation |

---

## 3. Project Directory Structure

```text
KrishiInsights/
├── frontend/                     # Next.js TypeScript web application
│   ├── src/
│   │   ├── app/
│   │   │   ├── layout.tsx        # Root layout: fonts, theme provider, metadata
│   │   │   ├── globals.css       # Tailwind 4 + shadcn theme tokens (light/dark, chart colours)
│   │   │   ├── (app)/            # Sidebar shell + one folder per page (/, explorer, crops, regions, rainfall, reports)
│   │   │   └── api/reports/      # Route handlers that proxy the report downloads (summary, records)
│   │   ├── components/
│   │   │   ├── ui/               # shadcn/ui components (generated)
│   │   │   ├── layout/           # Sidebar, header, theme toggle, nav config
│   │   │   ├── shared/           # KPI card, chart card, filters, pagination, source notes, states
│   │   │   └── dashboard/ explorer/ crops/ regions/ rainfall/ reports/   # Page-specific sections and charts
│   │   ├── hooks/                # use-mobile, use-query-params
│   │   └── lib/
│   │       ├── api/              # schema.d.ts (generated), typed fetch client, one function per endpoint
│   │       └── format.ts         # en-IN number formatting and unit labels
│   ├── components.json           # shadcn config (radix-nova, neutral, Hugeicons)
│   ├── postcss.config.mjs        # Tailwind 4 PostCSS plugin
│   ├── package.json              # Frontend scripts & dependencies
│   ├── README.md                 # Frontend conventions and page pattern
│   └── next.config.ts            # Next.js runtime configuration
│
├── backend/                      # FastAPI Python REST API
│   ├── app/
│   │   ├── main.py               # FastAPI app, routers, CORS, error handlers
│   │   ├── api/
│   │   │   ├── deps.py           # Shared DbSession dependency
│   │   │   └── routes/           # health, analytics, agriculture, metadata, reports routers
│   │   ├── core/config.py        # Environment & database configuration
│   │   ├── core/errors.py        # Domain errors and consistent error envelope
│   │   ├── database/             # SQLAlchemy engine, session maker, and Base
│   │   ├── models/agriculture.py # Relational models (State, District, Crop, Records)
│   │   ├── schemas/              # Pydantic request/response schemas
│   │   ├── services/             # Ingestion, analytics, records, metadata, report (PDF/CSV) services
│   │   └── utils/serialization.py# NaN/NumPy-safe JSON conversion
│   ├── tests/
│   │   ├── test_health.py        # Health endpoint tests
│   │   ├── test_stage3_ingestion.py # Ingestion unit and database invariant tests
│   │   ├── test_stage5_api.py    # Stage 5 endpoint, pagination, error tests
│   │   ├── test_zero_denominators.py # Null shares/CV, empty correlation results
│   │   ├── test_data_correctness.py  # Bale conversion, summary-crop exclusion, partial years
│   │   └── test_reports.py       # Summary PDF and records CSV endpoints
│   ├── README.md                 # Backend setup and API module guide
│   ├── requirements.txt          # Backend Python dependencies
│   └── .env                      # Local backend environment variables (git-ignored)
│
├── datasets/                     # Canonical Project Datasets
│   ├── raw/
│   │   ├── crop_production.csv   # Official crop production records (1997–2015, 246k rows)
│   │   └── rainfall.csv          # Official IMD rainfall records (1901–2015, 4.1k rows)
│   ├── processed/                # Validated clean crop & combined datasets (242k rows)
│   ├── metadata/                 # Profiling reports & source catalogues
│   └── README.md                 # Dataset documentation and codebook
│
├── ml/                           # Data Science & Machine Learning module
│   ├── data/                     # References canonical datasets/ via config
│   ├── notebooks/                # Jupyter EDA and model experiment notebooks
│   ├── src/                      # Feature engineering & ML scripts
│   ├── artifacts/                # Reserved for model pipelines (.joblib, Stage 9); empty
│   └── requirements.txt          # ML-specific Python dependencies
│
├── database/                     # Relational database migrations & DDL
│   ├── migrations/               # Alembic versioned schema migrations
│   └── README.md                 # Database schema design & documentation
│
├── docs/                         # Project documentation
│   ├── ARCHITECTURE.md           # Monorepo architecture and component flow
│   ├── API_DOCUMENTATION.md      # Stage 5 endpoint reference, errors, benchmarks
│   ├── DATA_INGESTION_REPORT.md  # Stage 3 full ingestion and verification audit report
│   └── DEVELOPMENT_LOG.md        # Detailed chronological development diary
│
├── scripts/                      # Utility scripts (downloaders, preprocessors, verifiers)
│   ├── run_ingestion.py          # Data ingestion and verification CLI (--test, --full, --verify)
│   ├── benchmark_api.py          # Repeatable Stage 5 endpoint latency benchmark
│   ├── preprocess_data.py        # Automated data cleaning & yield integration
│   ├── profile_datasets.py       # Dataset profiling script
│   └── test_db_connection.py     # Database connectivity testing script
│
├── docker-compose.yml            # Local PostgreSQL 17 development service
├── alembic.ini                   # Alembic configuration pointing to database/migrations
├── .env.example                  # Environment variable template
├── .gitignore                    # Version control exclusion rules
├── CHANGELOG.md                  # Project versioning and milestone log
└── AGENTS.md                     # Permanent architectural rules and instructions
```

---

## 4. Official Data Sources & Coverage

* **Crop Production Statistics (1997–2015):** Directorate of Economics and Statistics (DES), Ministry of Agriculture and Farmers Welfare ([data.gov.in](https://www.data.gov.in/) & [NDAP, NITI Aayog](https://ndap.niti.gov.in/)). Covers 33 States/UTs, 646 Districts, 124 Crops.
* **Meteorological Precipitation (1901–2015):** India Meteorological Department ([IMD Mausam](https://mausam.imd.gov.in/)). Covers 36 Meteorological Subdivisions across India.

---

## 5. Database Configuration & Setup

**Quick start** (macOS + Homebrew, fresh clone; details below):

```bash
git clone git@github.com:Aayush7105/KrishiInsights.git && cd KrishiInsights
brew install postgresql@17 python@3.12 && brew services start postgresql@17
psql postgres -c "CREATE ROLE krishiinsights_user LOGIN PASSWORD 'krishiinsights_dev_password';"
createdb -O krishiinsights_user krishiinsights_db
python3.12 -m venv .venv && .venv/bin/pip install -r backend/requirements.txt -r ml/requirements.txt pytest httpx
cp .env.example .env
.venv/bin/alembic upgrade head
.venv/bin/python scripts/run_ingestion.py --full
.venv/bin/python -m uvicorn app.main:app --app-dir backend --reload --port 8000   # terminal 1
cd frontend && npm install && npm run dev                                           # terminal 2 → http://localhost:3000
```

The backend supports two PostgreSQL configurations. Choose **one** and record it in the root `.env`
(git-ignored; `.env.example` documents both options).

### Option A — Local PostgreSQL 17 (current development database)

Run PostgreSQL 17 on `localhost:5432` with database `krishiinsights_db` and user `krishiinsights_user`.
Either way works; the 2026-12-01 session used Homebrew on macOS.

```bash
# 1a. Homebrew (macOS, no Docker)
brew install postgresql@17 python@3.12
brew services start postgresql@17
psql postgres -c "CREATE ROLE krishiinsights_user LOGIN PASSWORD 'krishiinsights_dev_password';"
createdb -O krishiinsights_user krishiinsights_db

# 1b. ...or Docker
docker compose up -d postgres

# 2. Python environment (from the repository root)
python3.12 -m venv .venv
.venv/bin/pip install -r backend/requirements.txt -r ml/requirements.txt pytest httpx

# 3. Point the app at the database (the Option A values in .env.example are active by default)
cp .env.example .env

# 4. Create the schema with the Alembic migrations (001 → 002)
.venv/bin/alembic upgrade head

# 5. Rebuild datasets/processed from datasets/raw (converts fibre bales to tonnes)
.venv/bin/python scripts/preprocess_data.py

# 6. Ingest the processed datasets (idempotent; re-running overwrites changed values)
.venv/bin/python scripts/run_ingestion.py --full
.venv/bin/python scripts/run_ingestion.py --verify
```

Expected verification counts: 33 states, 652 districts, 124 crops, 242,296 agricultural records
(240,338 field-crop + 1,958 coconut), and 3,772 rainfall records. Analytics totals cover 241,416 of
these records: the 880 records of the three DES summary crops (`Total foodgrain`, `Pulses total`,
`Oilseeds total`) are excluded from every cross-crop aggregate (see `docs/API_DOCUMENTATION.md`).

### Option B — Neon Serverless PostgreSQL (supported shared deployment)

```bash
cp .env.example .env
# Comment out the Option A DATABASE_URL lines and fill DATABASE_URL (pooled) and
# DATABASE_URL_DIRECT (unpooled) from the Neon console
.venv/bin/python scripts/test_neon_primary_app.py
.venv/bin/alembic upgrade head
.venv/bin/python scripts/run_ingestion.py --full
.venv/bin/python scripts/run_ingestion.py --verify
```

> [!IMPORTANT]
> **Existing Neon or local databases from before 2026-12-01 must be refreshed.** Run
> `alembic upgrade head` (adds `crops.is_aggregate`) and then `run_ingestion.py --full`. Ingestion
> now upserts, so it overwrites the old cotton/jute values that were stored in bales.

Credentials are never committed. `.env.example` contains development-only placeholders.

---

## 6. How to Run Frontend and Backend

Start the database first (section 5), then the backend, then the frontend.

### 6.1 Backend (FastAPI)
```bash
.venv/bin/python -m uvicorn app.main:app --app-dir backend --reload --port 8000
# Swagger UI:  http://localhost:8000/docs
# ReDoc:       http://localhost:8000/redoc
# Health:      http://localhost:8000/api/health
# API base:    http://localhost:8000/api/v1
```

### 6.2 Frontend (Next.js, Node 20+)
```bash
cd frontend
npm install
npm run dev
# Browser: http://localhost:3000
```
The frontend calls the API from the Next.js server, never from the browser. It reads the backend
address from `API_URL` (default `http://localhost:8000`); set it in `frontend/.env.local` only if the
backend runs elsewhere. Successful API responses are cached by Next.js for one hour
(`fetch` with `next.revalidate`), so restart `npm run dev` after re-ingesting data.

After a backend schema change, regenerate the TypeScript API types with the backend running:
```bash
cd frontend && npm run gen:api
```

### 6.3 Tests and checks
```bash
# Backend + analytics tests (require the ingested database)
.venv/bin/python -m pytest backend/tests ml/tests -q

# Frontend type check and lint
cd frontend && npx tsc --noEmit && npx eslint .
```
The root `pytest.ini` uses `--import-mode=importlib`, so both `tests` packages can be collected in one run.

Benchmark every endpoint (read-only, repeatable):
```bash
.venv/bin/python scripts/benchmark_api.py --iterations 10
```

---

## 7. API Summary (Stage 5)

All endpoints are versioned under `/api/v1`. Full request/response fields, units, error codes, and
benchmark results are documented in [`docs/API_DOCUMENTATION.md`](docs/API_DOCUMENTATION.md).

| Method | Endpoint | Purpose |
| :--- | :--- | :--- |
| GET | `/api/health` | Service and database health |
| GET | `/api/v1/analytics/overview` | Coverage, field-crop/coconut descriptive stats, seasonal shares |
| GET | `/api/v1/analytics/trends/annual` | Year-wise production, area, aggregate yield (partial-year flagged) |
| GET | `/api/v1/analytics/seasons` | Seasonal production/area/yield comparison |
| GET | `/api/v1/analytics/crops/rankings` | Crop rankings by production, area, or yield |
| GET | `/api/v1/analytics/crops/{crop_id}/performance` | One crop's annual trend, seasons, top states/districts |
| GET | `/api/v1/analytics/regions/states` | State leaderboard with filters and sorting |
| GET | `/api/v1/analytics/regions/states/{state_id}` | State totals, diversity, trends, mapped rainfall |
| GET | `/api/v1/analytics/regions/districts` | Paginated district aggregates |
| GET | `/api/v1/analytics/regions/diversity` | Shannon crop-diversity index per state |
| GET | `/api/v1/analytics/rainfall/trends` | National/state annual and seasonal rainfall trends |
| GET | `/api/v1/analytics/rainfall/regions` | State rainfall rankings and variability |
| GET | `/api/v1/analytics/rainfall/correlations` | Seasonal, crop, and state-level associations with caveats |
| GET | `/api/v1/agriculture/records` | Paginated, sortable raw-record explorer |
| GET | `/api/v1/metadata/filters` | States, districts, crops, seasons, years, units |
| GET | `/api/v1/reports/summary.pdf` | Filtered summary report as a PDF (ReportLab) |
| GET | `/api/v1/reports/records.csv` | Every record matching the explorer filters, streamed as CSV |

The two report endpoints (Stage 11) return files, not JSON, and are left out of the OpenAPI schema.

Errors use a consistent envelope: `{"error": {"code", "message", "details"}}` with 400 invalid
filters, 404 unknown entities, 422 schema validation, and 503 database unavailability.

---

## 8. Frontend Pages (Stages 6–8, 11)

Every page is server-rendered from the API. Filters live in the URL, so any view can be bookmarked
or shared. Units are always shown (t, ha, t/ha; coconut in nuts and nuts/ha; rainfall in mm), and
every chart carries a source note (DES or IMD).

| Page | Route | What it shows |
| :--- | :--- | :--- |
| Dashboard | `/` | National KPIs, annual production/area/yield trend (switchable), top crops, seasonal shares, state leaderboard, rainfall sparkline |
| Data Explorer | `/explorer` | District-level records with state → district → crop → season → year filters, server-side sort and pagination (25 rows), CSV download of the current page |
| Crop Analysis | `/crops` | Crop rankings by production, area or yield; one crop's profile (KPIs, trend, seasons, top states and districts); yield comparison of 2–4 field crops |
| Regional Comparison | `/regions` | State leaderboard with crop/season/year filters; state detail with trend, seasons, top crops, paginated districts and the state's rainfall profile; Shannon crop-diversity index |
| Rainfall Analysis | `/rainfall` | IMD 1901–2015 annual trend against the long-period average, seasonal split, state ranking, and rainfall–yield correlations (seasonal, by crop, by state) with caveats |
| Reports | `/reports` | Filters, a preview of what the report will contain, and downloads: the PDF summary and a CSV of every filtered record. Files are served through Next.js route handlers (`/api/reports/summary`, `/api/reports/records`) |

Data honesty rules visible in the UI:
- Coconut is never mixed with field crops: it is listed separately and labelled in nuts.
- 2015 is a partial reporting year. It is left out of trend charts and growth figures, and flagged where it appears.
- DES summary crops (`Total foodgrain`, `Pulses total`, `Oilseeds total`) are flagged as aggregates in the explorer and excluded from cross-crop totals.
- Correlation results show the API's caveats: correlation is not causation, and irrigation, fertiliser, seed, soil and farm management are not in the data.

The Explorer's CSV button exports the current page (25 rows); the Reports page exports the full
filtered set.

The sidebar has three groups: Analytics (the five pages above), Export (Reports) and Machine
Learning. Yield Prediction and Model Performance appear under Machine Learning as disabled
**Planned** items; they are not built (Stages 9–10). Chart colours come from one palette in
`frontend/src/app/globals.css` (see `docs/ARCHITECTURE.md` §7.4). Light, dark and system themes are available from the header; pressing `D`
(outside a text field) switches between light and dark.

---

## 9. Current Implementation Status

> [!NOTE]
> **Stages 1–8 are complete. Stage 11 is partially complete** (PDF and CSV reports). Stages 9
> (ML model development), 10 (prediction API and UI) and 12 (final testing and deployment) are not
> started. No trained model, prediction endpoint or model-performance page exists. The scope for
> the 5 December presentation is the analytics platform plus reports, roughly 35–40% of the full
> plan.
>
> - **Backend (Stage 5):** 14 versioned REST endpoints with Pydantic v2 response models, database-side
>   pagination and aggregation, a consistent error envelope, and OpenAPI docs. Endpoint latency is
>   in `docs/API_DOCUMENTATION.md`.
> - **Data-correctness fixes (2026-12-01):** fibre crops converted from DES bales to tonnes, DES
>   summary crops excluded from aggregates, partial year 2015 excluded from trend statistics and
>   correlations.
> - **Frontend (Stages 6–8, 2026-12-01):** Dashboard, Data Explorer, Crop Analysis, Regional
>   Comparison and Rainfall Analysis pages (section 8).
> - **Reports (Stage 11, partial, 2026-12-01):** `GET /api/v1/reports/summary.pdf` and
>   `GET /api/v1/reports/records.csv`, and the `/reports` page.
> - **Database:** local PostgreSQL 17 (Homebrew or Docker); Neon remains supported through
>   environment variables.
>
> Verification (2026-12-01): `.venv/bin/python -m pytest backend/tests ml/tests -q` → 105 passed;
> `npx tsc --noEmit` and `npx eslint .` in `frontend/` → no errors; `npx next build` → success.
