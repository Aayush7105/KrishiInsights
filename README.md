# KrishiInsights — Agricultural Data Analytics & Crop Yield Intelligence Platform

> **Project Title:** KrishiInsights — An Agricultural Data Analytics and Crop Yield Intelligence Platform Using Machine Learning  
> **Academic Context:** Final-Year B.Tech Computer Science Project  
> **Current Status:** **Stage 5 Complete — FastAPI Backend & Analytics APIs** (14 versioned REST endpoints over 242,296 agricultural and 3,772 rainfall records; local Docker PostgreSQL 17 development database; 52 backend + 11 analytics tests passing)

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
| **Frontend** | Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS | Responsive UI, interactive dashboards, dynamic routing |
| **Backend API** | Python 3.9+, FastAPI, Pydantic v2, SQLAlchemy 2.x | Versioned REST API, validation, dependency injection, OpenAPI docs |
| **Database** | PostgreSQL 17 (local Docker for development), Neon Serverless PostgreSQL (supported deployment), Alembic | Central relational storage for agricultural and rainfall records |
| **Data & ML** | Pandas, NumPy, Scikit-learn, Matplotlib, Seaborn, Joblib | Data processing, statistical analytics, regression pipelines |
| **Tooling** | Git, Postman, ReportLab | Version control, endpoint testing, report generation |

---

## 3. Project Directory Structure

```text
KrishiInsights/
├── frontend/                     # Next.js TypeScript web application
│   ├── src/
│   │   └── app/
│   │       ├── layout.tsx        # Root layout with Tailwind CSS
│   │       ├── page.tsx          # Initial KrishiInsights landing view
│   │       └── globals.css       # Global styles
│   ├── package.json              # Frontend scripts & dependencies
│   ├── tsconfig.json             # TypeScript configuration (@/* alias)
│   └── next.config.ts            # Next.js runtime configuration
│
├── backend/                      # FastAPI Python REST API
│   ├── app/
│   │   ├── main.py               # FastAPI app, routers, CORS, error handlers
│   │   ├── api/
│   │   │   ├── deps.py           # Shared DbSession dependency
│   │   │   └── routes/           # health, analytics, agriculture, metadata routers
│   │   ├── core/config.py        # Environment & database configuration
│   │   ├── core/errors.py        # Domain errors and consistent error envelope
│   │   ├── database/             # SQLAlchemy engine, session maker, and Base
│   │   ├── models/agriculture.py # Relational models (State, District, Crop, Records)
│   │   ├── schemas/              # Pydantic request/response schemas
│   │   ├── services/             # Ingestion, analytics, records, metadata services
│   │   └── utils/serialization.py# NaN/NumPy-safe JSON conversion
│   ├── tests/
│   │   ├── test_health.py        # Health endpoint tests
│   │   ├── test_stage3_ingestion.py # Ingestion unit and database invariant tests
│   │   └── test_stage5_api.py    # Stage 5 endpoint, pagination, error tests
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
│   ├── artifacts/                # Serialized model pipelines (.joblib)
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

The backend supports two PostgreSQL configurations. Choose **one** and record it in the root `.env`
(git-ignored; `.env.example` documents both options).

### Option A — Local Docker PostgreSQL 17 (current development database)

```bash
# 1. Start the container (DB: krishiinsights_db, user: krishiinsights_user)
docker compose up -d postgres

# 2. Point the app at it
cp .env.example .env      # then uncomment Option A values
# DATABASE_URL=postgresql://krishiinsights_user:krishiinsights_dev_password@localhost:5432/krishiinsights_db

# 3. Create the schema with the existing Alembic migration
.venv/bin/alembic upgrade head

# 4. Ingest the official raw datasets through the validated pipeline
.venv/bin/python scripts/run_ingestion.py --full
.venv/bin/python scripts/run_ingestion.py --verify
```

Expected verification counts: 33 states, 652 districts, 124 crops, 242,296 agricultural records
(240,338 field-crop + 1,958 coconut), and 3,772 rainfall records.

### Option B — Neon Serverless PostgreSQL (supported shared deployment)

```bash
cp .env.example .env
cp .env.example backend/.env
# Fill DATABASE_URL (pooled) and DATABASE_URL_DIRECT (unpooled) from the Neon console
python scripts/test_neon_primary_app.py
alembic upgrade head
```

Credentials are never committed. `.env.example` contains development-only placeholders.

---

## 6. How to Run Frontend and Backend

### 6.1 Frontend (Next.js)
```bash
cd frontend
npm run dev
# Browser: http://localhost:3000
```

### 6.2 Backend (FastAPI)
```bash
.venv/bin/python -m uvicorn app.main:app --app-dir backend --reload --port 8000
# Swagger UI:  http://localhost:8000/docs
# ReDoc:       http://localhost:8000/redoc
# Health:      http://localhost:8000/api/health
# API base:    http://localhost:8000/api/v1
```

Run the backend test suite (requires the ingested database):
```bash
.venv/bin/python -m pytest backend/tests -q
.venv/bin/python -m pytest ml/tests/test_analytics.py -q
```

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

Errors use a consistent envelope: `{"error": {"code", "message", "details"}}` with 400 invalid
filters, 404 unknown entities, 422 schema validation, and 503 database unavailability.

---

## 8. Current Implementation Status

> [!NOTE]
> This repository is currently at **Stage 5 Complete (FastAPI Backend & Analytics APIs)**.
> Stage 4's analytics engines are exposed through 14 versioned REST endpoints with Pydantic v2
> response models, dependency-injected SQLAlchemy sessions, database-side pagination and
> aggregation, consistent error handling, and OpenAPI documentation.
> The Stage 5 development database is a local Docker PostgreSQL 17 instance; the Neon configuration
> remains fully supported through environment variables.
> Verification: **52 backend tests** (health, ingestion invariants, every Stage 5 endpoint,
> pagination, empty results, invalid parameters, database failure) and **11 analytics tests**
> pass. Endpoint latency is documented in `docs/API_DOCUMENTATION.md`.
> Stage 6 (frontend architecture and dashboard) and the ML modules are **not** part of this stage.
