# Changelog — KrishiInsights

All notable changes to the KrishiInsights project will be documented in this file.

---

## [Stage 11 (partial): Reports; chart palette and sidebar update] — 2026-12-01

### Features
- **Summary PDF:** `GET /api/v1/reports/summary.pdf` (`backend/app/api/routes/reports.py`, `services/report_service.py`, `services/report_pdf.py`). A4 report built with ReportLab for the chosen state, crop, season and year range: filters, coverage, totals, annual trend chart (Matplotlib), rankings, rainfall profile and method notes.
- **Records CSV:** `GET /api/v1/reports/records.csv` streams every record matching the explorer filters and sort order, read page by page from the database, with unit columns on every row and an `X-Total-Records` header. Both endpoints are left out of the OpenAPI schema because they return files.
- **Reports page `/reports`:** filters, a preview of what the PDF will contain, and download buttons. Downloads go through Next.js route handlers (`src/app/api/reports/summary/route.ts`, `src/app/api/reports/records/route.ts`) that forward only the allowed query parameters to the backend, so the browser still never calls FastAPI.
- The Explorer's CSV button still exports the current page (25 rows); the Reports page exports the full filtered set.

### Changed
- **Chart palette:** one set of colours in `frontend/src/app/globals.css` for light and dark themes: categorical green, blue, amber, violet, coral (`--chart-1` to `--chart-5`); `--chart-positive` / `--chart-negative` for signed values; `--chart-rain` (blue) for rainfall excess and `--chart-negative` (red) for deficit.
- **Sidebar:** three groups: Analytics (five pages), Export (Reports) and Machine Learning (Yield Prediction and Model Performance, disabled and marked "Planned"). The active item no longer changes font weight.

### Not implemented
- Stages 9–10 (ML model, prediction API, Yield Prediction and Model Performance pages) are intentionally out of scope for the 5 December presentation. No model, prediction endpoint or model-performance page exists.

### Dependencies
- Backend: added `reportlab>=4.0` and `matplotlib>=3.8` to `backend/requirements.txt`.

### Verified
- `.venv/bin/python -m pytest backend/tests ml/tests -q` → 105 passed (includes `backend/tests/test_reports.py`).
- `cd frontend && npx tsc --noEmit` → clean; `npx eslint .` → clean.
- `npx next build` → success; routes `/`, `/explorer`, `/crops`, `/regions`, `/rainfall`, `/reports`, `/api/reports/summary`, `/api/reports/records`.

---

## [Stages 6–8: Frontend — Dashboard, Data Explorer, Crop Analysis, Regional Comparison, Rainfall Analysis] — 2026-12-01

### Features
- **App shell (Stage 6):** shadcn/ui sidebar layout in `frontend/src/app/(app)/` with a header, light/dark/system theme toggle (next-themes; the `D` key switches light/dark outside text fields), shared `loading.tsx` and `error.tsx`. The sidebar lists five working pages and three **Planned** items (Yield Prediction, Model Performance, Reports) that are disabled.
- **Typed API client:** `src/lib/api/schema.d.ts` is generated from the FastAPI OpenAPI spec (`npm run gen:api`). `client.ts` adds a server-only `fetch` wrapper (one-hour cache, error envelope → `ApiError`); `endpoints.ts` has one function per endpoint.
- **Shared components (`src/components/shared/`):** KPI card and grid, chart card, filter bar with select and searchable combobox filters, metric toggle, sortable table head, URL pagination, empty and error states, section and page headers, source notes.
- **URL-driven filters:** every filter, sort, page and metric choice is a URL search parameter named after the backend parameter. Pages are async server components that read `searchParams` and call the API; charts are client components that receive plain data.
- **Formatting (`src/lib/format.ts`, `measures.ts`):** Indian number grouping (`en-IN`, lakh/crore compact form) and an explicit unit on every value: t, ha, t/ha, nuts, nuts/ha, mm.
- **Dashboard `/` (Stage 6):** national KPIs (field crops and coconut separately), annual trend with a production/area/yield toggle, top crops, seasonal shares, state leaderboard, rainfall sparkline.
- **Data Explorer `/explorer` (Stage 7):** state → district dependent filters plus crop, season and year range; server-side sort and pagination (25 rows); CSV download of the current page with unit columns; aggregate-crop and partial-year rows marked.
- **Crop Analysis `/crops` (Stage 7):** top-15 crop rankings by production, area or yield; single-crop profile (KPIs, annual trend, seasons, top states and districts); yield comparison of 2–4 field crops with presets.
- **Regional Comparison `/regions` (Stage 7):** state leaderboard filtered by crop, season and years; state detail with trend, seasons, top crops, paginated district table and the state's mapped rainfall profile; Shannon crop-diversity chart.
- **Rainfall Analysis `/rainfall` (Stage 8):** IMD 1901–2015 annual rainfall with deviation from the long-period average, seasonal split, state ranking, and rainfall–yield correlations by season, crop or state, with the API's caveats shown in full.
- **Data honesty in the UI:** source note on every chart; coconut never mixed with tonnes; 2015 left out of trend charts and growth figures and flagged elsewhere; the explorer's default year range ends at the last complete year (2014); bale-to-tonne conversion noted for fibre crops.

### Fixes
- **Tailwind setup.** The Stage 1 setup used `@tailwindcss/turbopack` and had no PostCSS config. It now uses the standard Tailwind 4 setup: `@tailwindcss/postcss` with `postcss.config.mjs`.
- `npm run lint` ran `eslint` with no path; it is now `eslint .`.
- `next.config.ts` sets `turbopack.root` to the `frontend/` folder, so Next.js does not pick the repository root as the project root.
- Removed the Stage 1 placeholder page `src/app/page.tsx`; `/` is now the dashboard in `src/app/(app)/page.tsx`.

### Dependencies
- Added: `recharts` 3, `radix-ui`, `shadcn`, `class-variance-authority`, `cn`, `cmdk`, `tw-animate-css`, `next-themes`, `@hugeicons/react`, `@hugeicons/core-free-icons`, `server-only`.
- Dev: added `@tailwindcss/postcss`, `openapi-typescript`; removed `@tailwindcss/turbopack`.
- New scripts: `gen:api`, `typecheck`. New config: `components.json` (shadcn style `radix-nova`, base colour `neutral`, icon library Hugeicons).

### Verified
- `.venv/bin/python -m pytest backend/tests ml/tests -q` → 92 passed.
- `cd frontend && npx tsc --noEmit` → 0 errors; `npx eslint .` → 0 problems.

---

## [Stage 5 fix: data correctness — units, summary crops, partial year] — 2026-12-01

### Fixed
- **Fibre crops were in bales but labelled as tonnes.** DES publishes cotton lint in bales of 170 kg and jute, mesta, jute & mesta and sannhemp in bales of 180 kg. Read as tonnes, India's 2010 cotton came to 27 Mt of lint (more than world output) and jute yielded 13 t/ha. `scripts/preprocess_data.py` now converts these crops to tonnes; cotton lint is 0.32 t/ha and jute 2.22 t/ha nationally (1997-2014). A new `Source_Production_Unit` column keeps the published unit. `datasets/raw/` is unchanged.
- **Summary crops were double-counted.** `Total foodgrain`, `Pulses total` and `Oilseeds total` (880 records) repeat the crops they total. They are now flagged `crops.is_aggregate` and excluded from every cross-crop aggregate: overview, annual trends, seasons, state leaderboard, state detail, districts, diversity, seasonal correlations and crop rankings. They stay available as records and through their own crop-performance endpoint.
- **The partial year 2015 leaked into statistics.** Partial years are now derived from the data (under half the median records per year). Crop performance CV, mean and min/max years use complete years only (Rice: CV 25.69% → 12.08%, minimum year 2015 → 1997). Correlations run over 1997-2014. YoY changes and indices that would compare against a partial year are `null`.
- **Re-ingestion did not update changed values.** `ingest_agricultural_records` used `ON CONFLICT DO NOTHING`; it now upserts area, production, yield and units.

### Added (API, additive only)
- `top_states[].state_id`, `top_districts[].state_id` and `top_districts[].district_id` on crop performance; `state_id` on diversity items and on correlation `state[]` items.
- `coverage.partial_years` and `coverage.aggregate_crop_records` on the overview; `excluded_partial_years` on rainfall correlations; `methodology.aggregate_crop_exclusion`; `crops[].is_aggregate` on metadata filters.
- Alembic migration `002_crop_is_aggregate`; `ml/src/analytics/data_scope.py` (shared aggregate-crop filter and partial-year detection).
- `backend/tests/test_data_correctness.py` (20 tests).

### Changed numbers
- National field-crop production 10,866,446,416 t → 10,357,696,686 t; aggregate yield 3.7211 → 3.6771 t/ha; analytics cover 241,416 of the 242,296 records and 121 of 124 crops.
- Top crops by production: Cotton(lint) and Jute leave the top 10; Jowar and Groundnut enter.

### Verified
- `pytest backend/tests ml/tests -q` → 92 passed. Live API fuzz (7,281 requests): 0 5xx.

---

## [Stage 5 fix: zero and undefined denominators] — 2026-12-01

### Fixed
- **`GET /analytics/crops/{crop_id}/performance` returned 500 for 19 crops** whose national production sums to 0 (Apple, Cucumber, Litchi, ...): `national_share_pct` divided by that sum and raised `DivisionByZero`. The denominator is now wrapped in `NULLIF`, so the share is `null` (undefined), and `production_cv_pct` is `null` instead of a fabricated `0.0` when mean production is 0.
- **`GET /analytics/rainfall/correlations` returned 500** for `scope=crop` and `scope=state` whenever no crop or state had enough paired observations (162 of 248 per-crop requests): the empty result frame had no columns to sort on. Results now keep their columns and come back as an empty list.
- **Zero-variance correlations** (for example a constant yield series) are omitted, like pairs with too few observations, instead of being reported as `r = 0`.
- **State rainfall `cv_pct`** is `null` instead of `0.0` when the mean is 0.
- **Null aggregate yields sort last** in district (`sort_by=yield`) and crop-yield rankings.

### Added
- `backend/tests/test_zero_denominators.py` (9 tests): crop performance for every crop, null shares and CV for zero-production crops, empty correlation results, and unit tests for zero-variance and zero-mean inputs.
- Root `pytest.ini` (`--import-mode=importlib`) so `pytest backend/tests ml/tests` runs in one command.

### Verified
- `pytest backend/tests ml/tests -q` → **72 passed**.
- Live API fuzz of 7,281 requests (every crop, state, district, season, year, sort option, and the last pages): 5xx went from 219 to 0. The only 4xx responses (9) are deliberate invalid-input cases.

---

## [Stage 5: FastAPI Backend & Analytics APIs] — 2026-11-26

### Added
- **Versioned REST API (`/api/v1`, 14 endpoints + health):**
  - `analytics/overview`, `analytics/trends/annual`, `analytics/seasons`.
  - `analytics/crops/rankings`, `analytics/crops/{crop_id}/performance`.
  - `analytics/regions/states`, `analytics/regions/states/{state_id}`, `analytics/regions/districts`, `analytics/regions/diversity`.
  - `analytics/rainfall/trends`, `analytics/rainfall/regions`, `analytics/rainfall/correlations`.
  - `agriculture/records` (paginated explorer) and `metadata/filters` (dependent filter options).
- **Pydantic v2 schemas (`backend/app/schemas/`):** `common.py`, `analytics.py`, `records.py`, `metadata.py`, with explicit units, pagination metadata, applied filters, and methodology notes.
- **Service layer (`backend/app/services/`):** `analytics_service.py`, `records_service.py`, `metadata_service.py`. HTTP routing is kept separate from analytical logic.
- **Request-scoped engine binding (`ml/src/database/connection.py`):** `ContextVar`-based `bind_engine()` so Stage 4 analytics reuse the FastAPI session's connection pool.
- **Optional filters in Stage 4 analytics:** `agricultural_eda.py` (crop/state/season/year-range trends and seasons), `crop_analysis.py` (crop id/category, configurable top lists), `regional_analysis.py` (state filters, per-state crop/district/unit summaries), `rainfall_analysis.py` (state/year filters, reusable state rainfall summary).
- **Consistent error handling (`backend/app/core/errors.py`, `main.py`):** 400 `invalid_filter`, 404 `not_found`, 422 `validation_error`, 503 `database_unavailable`, 500 `internal_error`, all in a single envelope with no driver/SQL leakage.
- **Serialization utilities (`backend/app/utils/serialization.py`):** NumPy/NaN/NaT-safe conversion before Pydantic validation.
- **Database-side pagination and aggregation** for districts and records via SQLAlchemy `select`, joins, `count`, `offset`, and `limit`; no full-table loads in the explorer.
- **Stage 5 test suite (`backend/tests/test_stage5_api.py`):** 46 integration tests covering every endpoint, invariants, pagination, empty results, validation failures, unknown entities, and simulated database failure.
- **Benchmark script (`scripts/benchmark_api.py`):** repeatable median/mean/p95/max latency measurement for all endpoints.
- **Documentation:** `docs/API_DOCUMENTATION.md` and `backend/README.md` created; `README.md`, `docs/ARCHITECTURE.md`, and `docs/DEVELOPMENT_LOG.md` updated.

### Changed
- **Local development database:** `docker-compose.yml` added for PostgreSQL 17 (`krishiinsights_db`); `.env.example` restructured into Option A (local Docker) and Option B (Neon), with Neon remaining fully supported.
- **Annual trends semantics:** 2015 is a documented partial DES reporting year. Trend points retain it with `is_partial_year: true`, while change percentages use the last complete year (2014), preventing a misleading −98% production drop.
- **Backend configuration:** `main.py` now registers analytics/agriculture/metadata routers, structured exception handlers, and richer OpenAPI metadata.

### Fixed
- **Stage 4 empty-result crashes:** annual trends, seasonal distribution, state diversity, rainfall trends, and rainfall summary statistics now return empty/None-safe structures instead of raising on empty filters.
- **District identity:** district responses include both `district_id` and `state_id`/`state_name`, preventing cross-state name collisions.
- **Coconut unit leakage:** rankings, seasons, state leaderboards, and aggregate yield explicitly exclude `Nuts/Hectare` records from field-crop comparisons.

### Verified
- `pytest backend/tests -q` → **52 passed** (6 pre-existing + 46 Stage 5).
- `pytest ml/tests/test_analytics.py -q` → **11 passed**.
- Ingestion verification: 242,296 agricultural records (240,338 field crops + 1,958 coconut), 3,772 rainfall records, 33 states, 652 districts, 124 crops, 0 invalid area/yield records.
- Endpoint benchmark: median of medians 29.1 ms; slowest endpoint `/analytics/overview` at 312.1 ms.

---

## [Stage 4: Independent Verification & Quality Audit] — 2026-11-18

### Audited & Verified
- **Verification Verdict:** Formally certified Stage 4 as **PASS** after completing independent verification across database invariants, statistical calculations, notebook execution, and documentation fidelity.
- **Audit Deliverable:** Published `docs/STAGE_4_VERIFICATION_REPORT.md` documenting comprehensive verification scorecard, methodology comparisons, and remediation log.

### Fixed & Remediated
- **Schema Reconciliation (`ml/src/database/connection.py`, `ml/src/analytics/rainfall_analysis.py`):** Fixed `rainfall_records` queries to use `source_id` instead of non-existent `source_subdivision`.
- **API Interface Consistency (`ml/src/analytics/crop_analysis.py`):** Added `limit: int = 10` parameter and dual return dictionary keys (`growth`/`fastest_growing`, `decline`/`declining`) to `get_crop_growth_and_decline_rankings`.
- **Diversity Metrics Enhancement (`ml/src/analytics/regional_analysis.py`):** Added `effective_crops_count` ($e^{H'}$) and `primary_crop` determination to `calculate_state_crop_diversity`.
- **Dictionary Key Hardening (`ml/src/analytics/rainfall_analysis.py`):** Updated `get_rainfall_summary_statistics` to return both structured nested and flat keys.
- **Dynamic Column Aliasing (`ml/src/analytics/outlier_analysis.py`):** Enabled dynamic column lookup supporting `yield` / `yield_amount`, `year` / `crop_year`, and `season` / `season_name`.
- **Documentation Numerical Alignment:** Reconciled statistics in `docs/AGRICULTURAL_ANALYSIS.md`, `docs/RAINFALL_ANALYSIS.md`, `docs/RAINFALL_AGRICULTURE_RELATIONSHIP.md`, `docs/STATISTICAL_FINDINGS.md`, and `docs/EDA_REPORT.md` to 100% match live Neon database totals for all field crops.
- **Notebook & Chart Verification:** Re-executed all 5 notebooks cell-by-cell with 0 errors via `scripts/test_execute_notebooks.py` and re-verified all 15 figures at 300 DPI.

---

## [Stage 4: Exploratory Data Analysis (EDA) & Statistical Analysis] — 2026-11-17

### Added
- **Core Analytical Engines (`ml/src/analytics/`):**
  - `agricultural_eda.py`: Overall descriptive statistics (mean, median, std, IQR, min, max) with strict unit isolation (Tonnes/Ha vs Nuts/Ha), annual aggregate trends (1997–2015), YoY percentage changes, long-term indices, and seasonal distributions.
  - `crop_analysis.py`: Single-crop profiles, top 10 rankings by production, area, and yield, production variability ($CV\%$), and 3-year smoothed growth/decline rankings.
  - `regional_analysis.py`: State-level performance leaderboards across 33 states/UTs, multi-state comparative queries, composite district rankings `(state_name, district_name)`, and Shannon Crop Diversity Index calculations.
  - `rainfall_analysis.py`: 115-year IMD meteorological analysis (1901–2015), Long Period Average (LPA = 1,180.72 mm), deficit/excess year classification, seasonal breakdown, and wettest/driest state rankings.
  - `correlation_analysis.py`: Paired seasonal correlations (Pearson $r$ and Spearman $\rho$), crop-specific rainfall sensitivities, and state-level sensitivity divergence.
  - `outlier_analysis.py`: Tukey's IQR and Z-score outlier detection, distinguishing clerical data artifacts from authentic agro-climatic extremes.
- **Database Access Layer (`ml/src/database/`):**
  - `connection.py`: Singleton SQLAlchemy connection manager with pooled/unpooled URL resolution, dynamic dialect normalization (`postgresql+psycopg2://`), and optimized query runners.
- **Publication-Grade Visualizations (`ml/reports/figures/` & `ml/src/visualization/`):**
  - Built 3 visualization modules: `agricultural_charts.py`, `rainfall_charts.py`, `comparison_charts.py`.
  - Created automated rendering pipeline: `ml/src/visualization/generate_all_figures.py`.
  - Generated 15 high-resolution 300 DPI PNG figures:
    - `agri_trends_production_area.png`, `agri_national_yield_trend.png`, `agri_seasonal_distribution.png`, `agri_top_crops_production.png`, `agri_top_crops_area.png`, `agri_top_crops_yield.png`, `agri_yield_distributions.png`, `rainfall_115yr_trend.png`, `rainfall_lpa_deviations.png`, `rainfall_seasonal_breakdown.png`, `rainfall_wettest_driest_states.png`, `correlation_rice_monsoon_scatter.png`, `correlation_paired_heatmap.png`, `correlation_state_sensitivity_contrast.png`, `outliers_crop_yield_boxplots.png`.
- **Programmatic Jupyter Notebooks (`ml/notebooks/`):**
  - Built and executed 5 self-contained, reproducible notebooks populated with verified stdout streams and execution counts:
    - `01_agricultural_eda.ipynb`
    - `02_crop_analysis.ipynb`
    - `03_regional_analysis.ipynb`
    - `04_rainfall_analysis.ipynb`
    - `05_rainfall_agriculture_relationship.ipynb`
- **Comprehensive Analytical Documentation Reports (`docs/`):**
  - Published 6 in-depth analytical reports with exact mathematical calculations and agronomic interpretations:
    - `docs/EDA_REPORT.md`
    - `docs/AGRICULTURAL_ANALYSIS.md`
    - `docs/REGIONAL_ANALYSIS.md`
    - `docs/RAINFALL_ANALYSIS.md`
    - `docs/RAINFALL_AGRICULTURE_RELATIONSHIP.md`
    - `docs/STATISTICAL_FINDINGS.md`
- **Automated Test Suite (`ml/tests/test_analytics.py`):**
  - Implemented 11 unit and integration test cases covering aggregate yield math, unit isolation, outlier detection formulas, Shannon diversity, and live Neon database queries.
  - 100% test pass rate achieved across all analytics and backend test suites (17 total tests).

---

## [Database Migration: Local PostgreSQL to Neon Serverless Postgres] — 2026-11-17

### Added
- **Full Database Migration to Neon Serverless Postgres (`neondb`):**
  - Generated timestamped PostgreSQL custom-format backup (`database/backups/krishiinsights_db_backup_20261117_224157.dump`, 3.30 MB).
  - Executed `pg_restore` into Neon project `morning-glitter-97393312` (`my-first-project`), organization `org-steep-leaf-69533238`, active branch `production`.
  - Transferred and verified all 33 states, 652 districts, 124 crops, 242,296 agricultural observations, 3,772 rainfall observations, 31 indexes and constraints, and Alembic version `001_initial_schema`.
  - 100% exact parity achieved across all statistical metrics, year ranges, yield units, and referential integrity (0 orphans).
- **Application Configuration Switch:**
  - Configured Neon as the primary, authoritative database across `.env` and `backend/.env`.
  - Configured pooled connection (`DATABASE_URL`) for FastAPI and SQLAlchemy runtime operations.
  - Configured direct unpooled connection (`DATABASE_URL_DIRECT`) for Alembic migrations and administrative DDL.
  - Hardened `backend/app/core/config.py` with dynamic SQLAlchemy dialect normalization and fail-fast validation (no silent local fallbacks).
- **Comprehensive Forensic Verification & Audit:**
  - Automated side-by-side audit runner created in `scripts/verify_neon_migration.py`.
  - Created `docs/NEON_MIGRATION_REPORT.md` documenting forensic proof of zero data loss and exact parity.
  - Verified application read and write-back functionality via `scripts/test_neon_primary_app.py`.
- **Team Collaboration & Architecture Standards:**
  - Prepared repository for five-member team collaboration with centralized shared database architecture.
  - Updated `.env.example` with clear, safe placeholders and team setup instructions.

---

## [Stage 3: Data Cleaning, Preprocessing & PostgreSQL Ingestion] — 2026-11-17

### Added
- **Streamlined Datasets Structure:**
  - Reorganized canonical datasets structure to locate `crop_production.csv` and `rainfall.csv` directly under `datasets/raw/`.
  - Maintained cleaned records in `datasets/processed/clean_crop_data.csv` (242,296 records) and `combined_data.csv`.
- **Full Ingestion Pipeline (`backend/app/services/ingestion_service.py`):**
  - Implemented `IngestionPipeline` with chunked batch processing (5,000 records per batch) and in-memory lookup caching.
  - Standardized all 124 crops into 10 ICAR/DES taxonomic categories.
  - Handled district spatial collisions across states via composite unique key `(state_id, district_name)`.
  - Implemented PostgreSQL `ON CONFLICT DO NOTHING` for idempotent operations.
- **Ingestion Runner CLI (`scripts/run_ingestion.py`):**
  - Added CLI runner with `--test`, `--full`, and `--verify` commands.
- **Full PostgreSQL Ingestion Execution:**
  - Successfully ingested **33 states**, **652 districts**, **124 crops**, **3,772 rainfall records**, and **242,296 agricultural records** into PostgreSQL 17 (`krishiinsights_db`) in 251.3s.
  - Zero duplicate rows created on re-run (idempotency verified).
- **Yield Unit Integrity & Isolation:**
  - Standardized Coconut yield to `Nuts/Hectare` (1,958 records) and production to `Number of Nuts`.
  - Standardized field and horticultural crops to `Tonnes/Hectare` (240,338 records) and production to `Tonnes`.
  - 0 null yield records, 0 negative/zero area records, 0 negative production records.
- **Automated Regression Test Suite (`backend/tests/test_stage3_ingestion.py`):**
  - Unit tests for crop classification, yield derivation math, and coconut unit isolation.
  - Integration tests verifying PostgreSQL record counts, foreign key integrity (0 orphans), and invariant checks.
  - All 6 backend tests passing under pytest.
- **Documentation & Verification Reports:**
  - Published comprehensive `docs/DATA_INGESTION_REPORT.md` with complete provenance, table metrics, and verification queries.
  - Updated `datasets/README.md`, `database/README.md`, `docs/ARCHITECTURE.md`, and `docs/DEVELOPMENT_LOG.md`.

---

## [Stage 2: Dataset Research, Acquisition, and Database Design] — 2026-11-17

### Added
- **Dataset Reorganization & Canonical Storage:**
  - Established canonical root `datasets/` hierarchy (`raw/agriculture/`, `raw/rainfall/`, `interim/`, `processed/`, `metadata/`).
  - Audited and verified SHA-256 checksums across datasets.
  - Eliminated 71 MB of duplicate physical files from `ml/data/`, redirecting ML data access to the canonical `datasets/` root.
- **Dataset Profiling & Metadata Generation:**
  - Implemented automated profiling script in `scripts/profile_datasets.py`.
  - Generated structural and data quality profiles: `datasets/metadata/crop_production_profile.json`, `rainfall_profile.json`, and `DATASET_PROFILING_REPORT.md`.
  - Documented dataset provenance, URLs, licensing, and lineage in `datasets/metadata/dataset_sources.json`.
- **Database Architecture & PostgreSQL Implementation:**
  - Configured PostgreSQL 17 connection with environment-driven settings (`DATABASE_URL`) in `backend/app/core/config.py` and `backend/.env`.
  - Defined SQLAlchemy 2.x declarative models in `backend/app/models/agriculture.py`:
    - `State`, `District`, `Crop`, `AgriculturalRecord`, `RainfallRecord`, `PredictionRecord`.
  - Enforced relational integrity with cascading deletes, foreign keys, and composite uniqueness constraints (`uq_state_district`, `uq_agri_record`, `uq_state_year_rainfall`).
- **Alembic Database Migration Pipeline:**
  - Initialized Alembic configuration in `alembic.ini` and `database/migrations/env.py`.
  - Created initial migration revision `001_initial_schema.py`.
  - Successfully applied migration to `krishiinsights_db` via `alembic upgrade head`.
  - Verified active creation of all 6 application tables and indexes in PostgreSQL 17.
- **Ingestion Foundation Service:**
  - Created modular ingestion service in `backend/app/services/ingestion_service.py` featuring lookup caches, record validation, and dry-run execution.
  - Verified dry-run execution on raw crop dataset sample.
- **Connection Verification Script:**
  - Created `scripts/test_db_connection.py` for safe database testing with password masking.

---

## [Stage 1: Project Initialization and Environment Setup] — 2026-11-17

### Added
- **Permanent Architecture Guidelines:** Created root `AGENTS.md` detailing project identity, technology stack, mandatory data integrity rules, ML evaluation standards, development protocols, and 12-stage implementation plan.
- **Project Monorepo Structure:** Initialized standardized modular directory architecture (`frontend/`, `backend/`, `ml/`, `database/`, `docs/`, `scripts/`).
- **Next.js Frontend Foundation:** Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS, production build verified.
- **FastAPI Modular Backend:** Entrypoint, CORS middleware, `GET /api/health` endpoint, automated test suite.
- **Environment & Git Setup:** `.env.example`, `.gitignore` with secret exclusions.
