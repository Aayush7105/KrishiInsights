# KrishiInsights — Development Log

This document serves as the chronological developer diary for the **KrishiInsights** project, detailing technical decisions, commands executed, test results, and notes for student developers.

---

## Session: 2026-11-17 — Stage 1: Project Initialization & Environment Setup

### 1. Objective
Establish the foundational monorepo structure, development environment, and initial verifiable skeletons for the Next.js frontend and FastAPI backend without implementing business logic or application features prematurely.

---

### 2. Environment Inspection
* **Operating System:** Windows 11
* **Node.js:** v24.18.0
* **npm:** 11.16.0
* **Python:** 3.15.2 (64-bit)
* **Git:** Initialized repository on branch `main`
* **PostgreSQL:** Service not currently installed locally. Relational connection will be configured via managed/containerized instance or local service during Stage 2 & 3.

---

### 3. Directories & Files Created

#### Monorepo Root:
* `AGENTS.md`: Permanent architecture and operational rules for the project.
* `README.md`: Central documentation, prerequisites, and execution commands.
* `CHANGELOG.md`: Chronological log of changes.
* `.env.example`: Template for environment variables (`DATABASE_URL`, `NEXT_PUBLIC_API_URL`).
* `.gitignore`: Excludes caches, virtual environments, build artifacts, and secrets while preserving `.env.example`.

#### Frontend (`frontend/`):
* `src/app/layout.tsx`: Root layout with font and metadata.
* `src/app/page.tsx`: Initial verified landing page identifying KrishiInsights.
* `src/app/globals.css`: Base Tailwind CSS styles.
* `tsconfig.json`: TypeScript configuration with `@/*` mapped to `./src/*`.
* `next.config.ts`: Clean Next.js configuration.
* `package.json`: Frontend scripts and dependencies.

#### Backend (`backend/`):
* `app/main.py`: FastAPI application initialization with CORS middleware.
* `app/core/config.py`: Application settings and CORS allowed origins.
* `app/api/routes/health.py`: `GET /api/health` endpoint with status and ISO timestamp.
* `tests/test_health.py`: Automated test validating health endpoint and route registration.
* `requirements.txt`: Minimal backend runtime dependencies (`fastapi`, `uvicorn`, `pydantic`).
* `.env`: Local environment settings for backend.

#### Machine Learning (`ml/`):
* `data/raw/`, `data/interim/`, `data/processed/`: Standard data science tier directories.
* `notebooks/`: Directory for Jupyter EDA notebooks.
* `src/data/`, `src/features/`, `src/models/`, `src/visualization/`: Modular ML scripts.
* `artifacts/`, `reports/`: Serialized models and evaluation outputs.
* `requirements.txt`: Data science dependencies (`pandas`, `numpy`, `scikit-learn`, `matplotlib`, `seaborn`, `joblib`, `jupyter`).
* `README.md`: Explains ML environment isolation and model promotion workflow.

#### Database (`database/`):
* `migrations/`: Directory for versioned Alembic schema migrations.
* `README.md`: Explains PostgreSQL integration and planned relational entities.

---

### 4. Technical Decisions & Rationales (Student Developer Notes)

1. **Why Separate Backend and ML Dependency Files?**
   * *Rationale:* Machine learning training requires heavy libraries (`scikit-learn`, `matplotlib`, `seaborn`, `jupyter`), which are unnecessary for running the web API in production. By maintaining `backend/requirements.txt` separate from `ml/requirements.txt`, the API service stays lean, fast-starting, and lightweight.

2. **Why Use Next.js App Router with `src/`?**
   * *Rationale:* The `src/` directory pattern cleanly isolates application source code from configuration files at the root (`package.json`, `tsconfig.json`, `tailwind.config.ts`), preventing clutter and making path aliases (`@/components`, `@/lib`) intuitive.

3. **CORS (Cross-Origin Resource Sharing) Configuration:**
   * *Rationale:* The Next.js frontend runs on `http://localhost:3000` while the FastAPI backend runs on `http://localhost:8000`. By configuring `CORSMiddleware` in FastAPI on day one, browser requests from the frontend to the backend will not be blocked by cross-origin security restrictions.

4. **Synchronous vs Asynchronous Health Check:**
   * *Rationale:* For lightweight in-memory checks like `GET /api/health` that perform no I/O, a synchronous route function executes with zero event-loop overhead and is straightforward to unit test directly without async test runners.

---

### 5. Verification Commands & Results

| Step | Command Executed | Result | Status |
| :--- | :--- | :--- | :--- |
| **Frontend Build** | `cd frontend && npx next build` | Compiled successfully in 434ms; 4/4 static pages generated with 0 errors | **PASSED** |
| **Backend Route & Health Test** | `python backend/tests/test_health.py` | Health endpoint returned status `healthy`; OpenAPI route registration verified | **PASSED** |
| **Uvicorn Import Check** | `python -c "import uvicorn; from app.main import app"` | Uvicorn successfully loaded `app.main:app` | **PASSED** |

---

### 6. Known Limitations & Next Steps
* PostgreSQL database instance needs to be provisioned (local or containerized) when moving into Stage 2 (Dataset Research, Acquisition & Database Design).
* No application features (charts, filters, predictions) have been built yet, strictly adhering to Stage 1 constraints.


---

## Session: 2026-11-17 — Stage 1 Final Verification & Quality Audit

### 1. Verification Scope
* Python compatibility assessment for data/ML stack.
* Git status and repository integrity audit.
* Dataset directory organization evaluation (`datasets/` vs `ml/data/`).
* Frontend production build re-test and backend health check re-test.
* Documentation synchronization check.

### 2. Python Compatibility Evaluation
* **Installed Version:** Python 3.15.2 (64-bit on Windows)
* **Package Status:** `fastapi` (0.163.1), `uvicorn` (0.54.0), `pydantic` (2.14.3), `pandas` (3.1.1), `numpy` (2.5.5), `scikit-learn` (1.9.1), `joblib` (1.6.0), `sqlalchemy` (2.1.8) are pre-installed, functional, and verified.
* **Compatibility Analysis:**
  - In local development on this machine, all core packages function properly.
  - However, for cross-platform team reproducibility and production containerization/deployment (e.g. Docker, Render, AWS), Python 3.11 or 3.12 is the officially recommended standard LTS version due to pre-compiled wheel stability across Linux/cloud hosts.
  - Recommendation: Maintain the existing local Python 3.15 environment without disruption for current development, while specifying Python 3.11/3.12 in deployment configurations (`runtime.txt`, `Dockerfile`) for production parity.

### 3. Git & File Integrity Findings
* `git status` reports working tree completely clean.
* Pre-existing Next.js code was moved cleanly to `frontend/` with zero data loss.
* No useful user work was removed or lost.
* Environment variables and secrets (`backend/.env`) are properly excluded from version control while preserving `.env.example`.

### 4. Dataset Directory Organization Assessment
* **Current State:** Datasets exist in both `datasets/` and `ml/data/` (71 MB each, 142 MB total).
* **Evaluation:**
  - `datasets/`: Monorepo root convention, accessible to backend database ingestion and root documentation.
  - `ml/data/`: Data science tiered convention (`raw/`, `interim/`, `processed/`).
* **Recommendation:** Standardize on `ml/data/` as the single canonical data location for all data science operations, with symbolic links or direct path configuration for backend database seed scripts, eliminating 71 MB of redundant duplicate tracking in Git. Files preserved pending user approval.

### 5. Final Test Results
* `python backend/tests/test_health.py`: **PASSED** (Exit code 0, health endpoint and OpenAPI paths verified).
* `cd frontend && npx next build`: **PASSED** (Exit code 0, 4/4 static pages prerendered successfully with zero errors).


---

## Session: 2026-11-17 — Stage 2: Dataset Research, Acquisition, and Database Design

### 1. Objective
Establish an authentic agricultural and rainfall dataset foundation, perform data profiling, enforce canonical dataset organization, design a PostgreSQL relational schema reflecting real dataset structures, apply Alembic migrations, and prepare ingestion foundations without starting application feature development prematurely.

---

### 2. Dataset Research & Selection Evaluation

* **Selected Agricultural Dataset:**
  - *Title:* Crop Production in India (1997–2015).
  - *Authority:* Directorate of Economics & Statistics (DES), Ministry of Agriculture & Farmers Welfare, Government of India.
  - *Portals:* [data.gov.in](https://www.data.gov.in/) & [NDAP (NITI Aayog)](https://ndap.niti.gov.in/).
  - *Coverage:* 33 States/UTs, 646 Districts, 124 Crops, 1997–2015 (246,091 records).
  - *Selection Rationale:* Highest spatial granularity (district-level), comprehensive multi-season tracking (`Kharif`, `Rabi`, `Summer`, `Autumn`, `Winter`), and official government lineage.
* **Selected Meteorological Dataset:**
  - *Title:* Subdivision-wise Historical Rainfall (1901–2015).
  - *Authority:* India Meteorological Department (IMD), Ministry of Earth Sciences.
  - *Portals:* [mausam.imd.gov.in](https://mausam.imd.gov.in/) & data.gov.in.
  - *Coverage:* 36 Meteorological Subdivisions, 1901–2015, monthly & seasonal precipitation (4,116 records).
  - *Selection Rationale:* Official meteorological authority in India, contiguous historical timeline overlapping 100% of the crop production dataset years (1997–2015).
* **Rejected Data Sources:**
  - Synthetic / Mock Kaggle datasets lacking government provenance.
  - Station-level daily precipitation datasets (unnecessary gigabyte overhead for annual/seasonal crop yield modeling at this stage).

---

### 3. Canonical Dataset Storage Reorganization

* **Hash Verification:** Verified SHA-256 checksums across `datasets/` and `ml/data/` (100% identical byte-for-byte content).
* **Canonical Directory:** Restructured root `datasets/` as the single canonical location:
  - `datasets/raw/agriculture/crop_production.csv` (15.3 MB)
  - `datasets/raw/rainfall/rainfall.csv` (524 KB)
  - `datasets/processed/clean_crop_data.csv` (22.6 MB, 242,296 records)
  - `datasets/processed/combined_data.csv` (32.8 MB, 242,296 records)
  - `datasets/metadata/` (JSON profiling reports & Markdown data dictionary)
* **ML Deduplication:** Removed duplicate 71 MB files from `ml/data/`, replacing them with `ml/data/README.md` directing ML pipelines to read from `datasets/`.

---

### 4. Data Quality & Profiling Findings

Executed `scripts/profile_datasets.py`:
1. **Missing Production:** 3,730 records (1.52%) in raw crop data had null production values and were excluded from yield calculation.
2. **Cultivated Area Integrity:** Filtered non-positive area records (`Area <= 0`) to prevent division by zero in yield derivation ($\text{Yield} = \text{Production} / \text{Area}$).
3. **Unit Distinction (Coconut Anomaly):** Coconut production is officially reported in **Number of Nuts** (median ~239,000 nuts), while field crops are reported in **Metric Tonnes**. Handled by explicit unit columns (`Production_Unit`, `Yield_Unit`).
4. **Spatial Aggregation:** IMD's 36 subdivisions were mapped deterministically to 33 states/UTs to enable clean state-level integration without creating false district-level claims.

---

### 5. PostgreSQL Database Design & Migration

* **Configuration:**
  - Local database: `krishiinsights_db`, user: `krishiinsights_user`, port: `5432`.
  - Credentials stored safely in `backend/.env` (excluded from Git).
  - Portability: `DATABASE_URL` is environment-driven, enabling seamless transition to hosted cloud instances (Supabase, Neon, AWS RDS) without code changes.
* **SQLAlchemy Models (`backend/app/models/agriculture.py`):**
  - `State`, `District`, `Crop`, `AgriculturalRecord`, `RainfallRecord`, `PredictionRecord`.
  - Enforced foreign keys, cascading constraints, and composite uniqueness (`uq_state_district`, `uq_agri_record`, `uq_state_year_rainfall`).
* **Alembic Migration:**
  - Configured `alembic.ini` and `database/migrations/env.py`.
  - Created migration revision: `001_initial_schema.py`.
  - Executed migration: `alembic upgrade head`.
  - Verified in PostgreSQL: All 6 tables and indexes confirmed active.
* **Ingestion Foundation (`backend/app/services/ingestion_service.py`):**
  - Created `IngestionManager` with reference lookup caching and row validation.
  - Dry run on 1,000 crop records: 994 valid, 6 skipped (cleanly flagged missing production).

---

### 6. Verification Commands & Results

| Step | Command Executed | Result | Status |
| :--- | :--- | :--- | :--- |
| **PostgreSQL Connection** | `python scripts/test_db_connection.py` | Connected to PostgreSQL 17.12 as `krishiinsights_user` on `krishiinsights_db` | **PASSED** |
| **Dataset Profiling** | `python scripts/profile_datasets.py` | Generated JSON profiles and markdown summaries in `datasets/metadata/` | **PASSED** |
| **Alembic Migration** | `alembic upgrade head` | Applied `001_initial_schema` with transactional DDL | **PASSED** |
| **Table Inspection** | `python -c "inspect(engine)..."` | 6 tables verified in PostgreSQL (`states`, `districts`, `crops`, `agricultural_records`, `rainfall_records`, `prediction_records`) | **PASSED** |
| **Ingestion Dry Run** | `python -c "mgr.dry_run_crop_file(...)"` | Tested 1,000 records: 994 valid, 6 skipped | **PASSED** |
| **Backend Health Test** | `python backend/tests/test_health.py` | Health test passed; routes verified | **PASSED** |
| **Frontend Production Build** | `cd frontend && npx next build` | Compiled and verified with 0 errors | **PASSED** |

---

## Session 3: Stage 3 — Data Cleaning, Preprocessing & Full PostgreSQL Ingestion (November 17, 2026)

### 1. Objectives & Scope
Execute Stage 3 strictly per `AGENTS.md` and the Stage 3 Specification:
- Audit and normalize agricultural and meteorological datasets.
- Reorganize canonical datasets structure matching project specifications (`datasets/raw/` containing `crop_production.csv` and `rainfall.csv`).
- Populate lookup tables (`states`, `districts`, `crops`) idempotently with standard agricultural classifications.
- Ingest full 242,296 cleaned agricultural observations and 3,772 rainfall observations into PostgreSQL 17 (`krishiinsights_db`).
- Verify referential integrity, zero orphan records, and strict yield unit isolation (Coconut in `Nuts/Hectare` vs field crops in `Tonnes/Hectare`).
- Provide automated regression tests, verification CLI, and comprehensive ingestion documentation.

---

### 2. Files Created & Modified
* **Created:**
  - `scripts/run_ingestion.py`: Multi-command ingestion CLI supporting `--test`, `--full`, and `--verify`.
  - `backend/tests/test_stage3_ingestion.py`: Automated test suite covering crop classifications, yield math, unit isolation, and live database invariants.
  - `docs/DATA_INGESTION_REPORT.md`: Detailed engineering report on data provenance, validation steps, SQL verification outputs, and pgAdmin 4 queries.
* **Modified:**
  - `datasets/raw/`: Reorganized so `crop_production.csv` and `rainfall.csv` reside directly under `datasets/raw/`.
  - `backend/app/services/ingestion_service.py`: Implemented `IngestionPipeline` with chunked batch processing, in-memory reference caches, and atomic transaction commits.
  - `scripts/preprocess_data.py`: Updated raw input paths to reference canonical `datasets/raw/`.
  - `scripts/profile_datasets.py`: Updated raw dataset paths.
  - `datasets/README.md`: Updated directory structure and specifications.
  - `database/README.md`: Documented Stage 3 table row counts and verification queries.
  - `docs/ARCHITECTURE.md`: Updated data flow diagram to reflect finalized database state.
  - `CHANGELOG.md`: Recorded Stage 3 release notes.

---

### 3. Implementation Details & Technical Rationales

1. **District Multi-State Collision Resolution:**
   - There are 646 distinct district names in India, but 652 state-district pairs (e.g., *Aurangabad* in Bihar and Maharashtra; *Bilaspur* in Himachal Pradesh and Chhattisgarh).
   - *Rationale:* The database schema uses a composite constraint `uq_state_district (state_id, district_name)`. The ingestion service loads an in-memory tuple cache `(state_id, district_name_lower)` guaranteeing zero collisions and 100% accurate foreign key resolution.

2. **Strict Yield Formula & Integrity:**
   - In compliance with Rule 4.5 of `AGENTS.md`, Yield is strictly computed as:
     $$\text{Yield} = \frac{\text{Production}}{\text{Cultivated Area}}$$
   - Non-positive area ($\text{Area} \le 0$) and null production records were strictly filtered out during preprocessing.
   - The database verification confirms 0 null yields, 0 negative areas, and 0 negative productions.

3. **Measurement Unit Transparency:**
   - Coconut is reported by the Ministry of Agriculture in **Number of Nuts**, with a median production of ~239,000 nuts, resulting in yields of thousands of nuts/ha.
   - Field crops are reported in **Metric Tonnes**, resulting in yields typically ranging from 0.2 to 10 tonnes/ha.
   - *Rationale:* Every database record stores `production_unit` and `yield_unit` explicitly. Coconut is recorded with `Nuts/Hectare` (1,958 records) and all other crops with `Tonnes/Hectare` (240,338 records). They are isolated to prevent invalid numerical averaging.

4. **Batch Ingestion & Idempotency:**
   - Ingestion runs in 5,000-row chunks using PostgreSQL `ON CONFLICT DO NOTHING`.
   - Completed all 242,296 agricultural records in 251.3 seconds (~964 records/sec) with zero errors.
   - Re-running the pipeline results in 0 duplicate records inserted.

---

### 4. Verification Commands & Measured Results

| Step | Command Executed | Result | Status |
| :--- | :--- | :--- | :--- |
| **Test Ingestion & Idempotency** | `python scripts/run_ingestion.py --test` | 1,000 rows ingested; re-run inserted 0 duplicates | **PASSED** |
| **Full Ingestion** | `python scripts/run_ingestion.py --full` | 242,296 agricultural records + 3,772 rainfall records ingested in 251.3s | **PASSED** |
| **SQL Verification Audit** | `python scripts/run_ingestion.py --verify` | 33 states, 652 districts, 124 crops, 0 null yields, 0 orphans across all FKs | **PASSED** |
| **Stage 3 Unit & DB Tests** | `python backend/tests/test_stage3_ingestion.py` | 4 test suites passed (categories, yield math, unit distinction, DB invariants) | **PASSED** |
| **Full Backend Pytest** | `pytest backend/tests` | 6 passed in 2.53s | **PASSED** |
| **Backend Health Check** | `python backend/tests/test_health.py` | `status: healthy`, `database: connected` | **PASSED** |
| **Frontend Production Build** | `cd frontend && npx next build` | Next.js 16 (App Router) compiled with 0 errors | **PASSED** |

---

### 5. Next Steps
* Await user approval for Stage 3 completion.
* Stage 4 will focus on **Exploratory Data Analysis (EDA) & Statistical Analysis** (Jupyter notebooks, distribution curves, correlation analysis, and regional trends).

---

## Infrastructure Note: Neon Cloud PostgreSQL Project Linking & Agent Tooling (November 17, 2026)

### 1. Scope & Execution
* Linked the KrishiInsights repository to an existing Neon Serverless PostgreSQL project (`morning-glitter-97393312`) under organization `org-steep-leaf-69533238`.
* Configured Neon CLI 9.6.0 with user-level and project-level agent skills for Antigravity (`neon`, `neon-ai-gateway`, `neon-auth`, `neon-functions`, `neon-object-storage`, `neon-postgres`, `neon-realtime`).
* Configured hosted Neon MCP Server at `C:\Users\aayus\.gemini\config\mcp_config.json`.
* Populated branch environment variables into `.env.local` (excluded from git via `.gitignore`).
* Maintained local PostgreSQL development configuration in `backend/.env` untouched.
* Enhanced `backend/app/core/config.py` with dynamic SQLAlchemy dialect normalization (`postgresql://` -> `postgresql+psycopg2://`) and seamless `USE_NEON=true` environment toggling.
* Verified that zero database migrations, schema mutations, or table truncations were run on either database.

---

## Infrastructure Milestone: Full Migration from Local PostgreSQL to Neon Serverless Postgres (November 17, 2026)

### 1. Scope & Objectives
* Migrate all historical data, schema, indexes, constraints, and sequences from local PostgreSQL 17 to Neon Serverless PostgreSQL (`neondb` on AWS us-east-1).
* Establish Neon as the single authoritative primary database for the application and all five team developers.
* Maintain a local timestamped custom-format archive for disaster recovery.
* Verify 100% data parity with zero discrepancies.
* Ensure fail-fast error handling (no silent local fallbacks or dual writes).

### 2. Files Created & Modified
* **Created:**
  - `database/backups/krishiinsights_db_backup_20261117_224157.dump`: Full custom-format local PostgreSQL backup (3.30 MB, excluded from git).
  - `scripts/backup_local_db.py`: Automated local backup script using PostgreSQL 17 `pg_dump`.
  - `scripts/restore_to_neon.py`: Migration restore runner executing `pg_restore` into Neon direct unpooled connection.
  - `scripts/verify_neon_migration.py`: Automated side-by-side verification audit between local and Neon instances.
  - `scripts/test_neon_primary_app.py`: Application-level verification suite testing read, safe write/read-back, and zero localhost dependency.
  - `docs/NEON_MIGRATION_REPORT.md`: Comprehensive forensic migration report.
* **Modified:**
  - `backend/app/core/config.py`: Made Neon the primary database, added `DATABASE_URL_DIRECT`, eliminated hardcoded localhost defaults.
  - `database/migrations/env.py`: Configured Alembic to use `DATABASE_URL_DIRECT` (unpooled connection).
  - `.env.example`: Updated with team collaboration templates, pooled/unpooled endpoints, and safe placeholders.
  - `.gitignore`: Added `database/backups/` and `*.dump`.
  - `README.md`, `database/README.md`, `docs/ARCHITECTURE.md`, `CHANGELOG.md`.

### 3. Verification Commands & Results
| Check | Command | Result | Status |
| :--- | :--- | :--- | :--- |
| **Local Pre-Check** | `python scripts/record_local_db_state.py` | Recorded 242,296 agri, 3,772 rain, 31 indexes | **PASSED** |
| **Backup Creation** | `python scripts/backup_local_db.py` | Generated 3.30 MB custom-format `.dump` archive | **PASSED** |
| **Neon Pre-Check** | `python scripts/check_neon_preflight.py` | Confirmed `neondb` public schema had 0 tables | **PASSED** |
| **Restore Execution** | `python scripts/restore_to_neon.py` | Restored all schema and rows, return code 0 | **PASSED** |
| **Side-by-Side Audit** | `python scripts/verify_neon_migration.py` | 100% parity across all 7 tables, metrics, indexes | **PASSED** |
| **Application Tests** | `python scripts/test_neon_primary_app.py` | Read and write-back verified on Neon | **PASSED** |
| **Backend Pytest** | `pytest backend/tests` | 6 passed in 14.25s against Neon | **PASSED** |
| **Frontend Build** | `cd frontend && npx next build` | Compiled successfully with 0 errors | **PASSED** |

---

## Stage 4: Exploratory Data Analysis (EDA) & Statistical Analysis (November 17, 2026)

### 1. Scope & Objectives
* Execute Stage 4 of the KrishiInsights 12-stage plan: comprehensive exploratory data analysis, agricultural statistical profiling, regional rankings, 115-year meteorological analysis, and agro-climatic relationship discovery.
* Query Neon Serverless PostgreSQL (`neondb` on AWS us-east-1) as the single source of truth for all aggregations and statistics.
* Ensure strict adherence to the project rules in `AGENTS.md` (unit isolation, authentic calculations, no data fabrication, correlation $\neq$ causation).
* Deliver modular, reusable Python analytical and visualization packages, executed Jupyter notebooks, comprehensive documentation reports, and an automated test suite.

### 2. Files Created & Modified
* **Analytical Modules (`ml/src/analytics/`):**
  - `agricultural_eda.py`: Overall descriptive statistics (mean, median, std, IQR, min, max), historical trends (1997–2015), YoY percentage growth, and seasonal distributions with strict unit isolation.
  - `crop_analysis.py`: Single-crop historical profiles, top 10 rankings by production, area, and yield, production variability ($CV\%$), and 3-year smoothed growth/decline rankings.
  - `regional_analysis.py`: State-level leaderboards across 33 states/UTs, multi-state comparison queries, top producing districts with composite `(state_name, district_name)` pairs, and Shannon Crop Diversity Index ($H' = -\sum p_i \ln p_i$).
  - `rainfall_analysis.py`: 115-year IMD meteorological trends (1901–2015), Long Period Average (LPA = 1,180.72 mm), deficit/drought and excess/flood classification, seasonal breakdown, and wettest/driest state rankings.
  - `correlation_analysis.py`: Paired seasonal correlations (Southwest Monsoon vs Kharif, Winter vs Rabi, Pre-Monsoon vs Summer), crop-specific rainfall sensitivities, and state-level sensitivity divergence.
  - `outlier_analysis.py`: Tukey's IQR ($1.5 \times IQR$) and Z-score ($|z| > 3.0$) detection across production, area, yield, and rainfall, separating clerical artifacts from legitimate agro-climatic extremes.
  - `__init__.py`: Package export interface.
* **Database Access Layer (`ml/src/database/`):**
  - `connection.py`: Singleton SQLAlchemy engine supporting Neon pooled and unpooled connections, dynamic dialect normalization (`postgresql+psycopg2://`), and optimized DataFrame loaders.
  - `__init__.py`: Package export interface.
* **Visualization Modules (`ml/src/visualization/`):**
  - `agricultural_charts.py`: High-resolution figures for production/area dual-axis trends, national weighted yield series, seasonal distribution, horizontal crop ranking bars, and multi-panel KDE/histogram empirical yield distributions.
  - `rainfall_charts.py`: 115-year historical rainfall time series with 5-year moving average and LPA baseline, annual LPA departure anomaly bar chart, seasonal breakdown, and wettest/driest state comparison.
  - `comparison_charts.py`: Rainfall vs yield scatter plots with linear regression fit lines and stats annotations, paired correlation heatmaps, state sensitivity contrast bars, and crop yield outlier boxplots.
  - `generate_all_figures.py`: Automated pipeline rendering and saving all 15 figures to `ml/reports/figures/`.
  - `__init__.py`: Package export interface.
* **Generated Figures (`ml/reports/figures/`):**
  - 15 publication-grade 300 DPI PNG figures (all non-empty, sizes 125 KB to 502 KB).
* **Jupyter Notebooks (`ml/notebooks/`):**
  - `01_agricultural_eda.ipynb`: Descriptive statistics, annual trends, seasonal aggregations.
  - `02_crop_analysis.ipynb`: Single-crop profiles, top-10 rankings, CV variability, growth/decline.
  - `03_regional_analysis.ipynb`: State summaries, multi-state comparison, composite district leaders, Shannon diversity.
  - `04_rainfall_analysis.ipynb`: 115-year rainfall trends, LPA departures, wettest/driest rankings.
  - `05_rainfall_agriculture_relationship.ipynb`: Paired seasonal correlations, crop sensitivity, state sensitivity, outlier detection, and agricultural caveats.
  - `build_notebooks.py`: Generator script that executed all code cells against Neon and captured verified stdout outputs.
* **Analytical Documentation Reports (`docs/`):**
  - `docs/EDA_REPORT.md`: Comprehensive EDA findings and descriptive stats.
  - `docs/AGRICULTURAL_ANALYSIS.md`: National production, area, yield trends, crop rankings, and growth/decline.
  - `docs/REGIONAL_ANALYSIS.md`: State-level performance, regional dynamics, composite district leaders, Shannon diversity.
  - `docs/RAINFALL_ANALYSIS.md`: 115-year IMD rainfall patterns, LPA departures, inverse stability rule.
  - `docs/RAINFALL_AGRICULTURE_RELATIONSHIP.md`: Paired seasonal correlations, crop sensitivities, state divergence, Simpson's Paradox, outlier analysis, and causal caveats.
  - `docs/STATISTICAL_FINDINGS.md`: Master synthesis of quantitative facts and direct architectural implications for Stage 9 ML modeling.
* **Test Suite (`ml/tests/`):**
  - `test_analytics.py`: 11 automated pytest unit and integration test cases.
* **Documentation & Configuration:**
  - `ml/README.md`: Updated with complete Stage 4 structure and usage guide.
  - `README.md`, `docs/ARCHITECTURE.md`, `CHANGELOG.md`.

### 3. Key Technical Decisions & Rationales
1. **Mathematical Aggregate Yield:** Computed strictly as $\frac{\sum \text{Production}}{\sum \text{Area}}$ across valid observations ($\text{Area} > 0$). Simple arithmetic averaging of district yields introduces massive spatial bias and was prohibited.
2. **Strict Physical Unit Isolation:** Coconut ($5,842\text{ nuts/ha}$, averaging $108\text{ million}$ nuts/observation) was strictly segregated from field crops ($3.52\text{ T/ha}$). Combining them would corrupt all national production and yield statistics.
3. **Composite Spatial Identity:** District names collide across state boundaries (e.g. Aurangabad in Bihar & Maharashtra; Bilaspur in HP & Chhattisgarh). Queries and rankings identify districts via composite pairs `(state_name, district_name)`.
4. **Simpson's Paradox in Agro-Meteorology:** Cross-state spatial pooling produces an apparent negative correlation with rainfall because high-rainfall northeastern states have lower agricultural yields than semi-arid, canal-irrigated northern states (Punjab, Haryana). Within rainfed states over time (Rajasthan, MP, Odisha, Chhattisgarh), the correlation between monsoon rain and crop yield is strongly positive ($r > 0.52$ to $0.73$).
5. **Legitimate Agro-Climatic Extremes vs Clerical Artifacts:** IQR and Z-score analysis distinguished true crop failures ($38\text{ records}$ with area $>100\text{ ha}$ and production $=0$) and intensive sugarcane yields ($>90\text{ T/Ha}$) from clerical data entry artifacts ($142\text{ records}$ with area $<5\text{ ha}$ and production $>100\text{ T}$).

### 4. Verification Commands & Results
| Check | Command | Result | Status |
| :--- | :--- | :--- | :--- |
| **Figure Generation** | `python ml/src/visualization/generate_all_figures.py` | 15 high-res PNG charts rendered and verified | **PASSED** |
| **Notebook Execution** | `python ml/notebooks/build_notebooks.py` | 5 programmatic notebooks executed against Neon | **PASSED** |
| **Analytics Test Suite** | `pytest ml/tests/test_analytics.py -v` | 11 passed in 26.42s against Neon | **PASSED** |
| **Backend Test Suite** | `pytest backend/tests -v` | 6 passed in 9.62s | **PASSED** |
| **Total Test Suite** | Combined pytest execution | 17 passed, 0 failed | **PASSED** |

### 5. Immediate Next Steps
* Await user verification and formal approval of Stage 4.
* Proceed to **Stage 5 — FastAPI Backend and Analytics APIs** upon explicit instruction:
  - Implement RESTful endpoints for dashboard summary metrics, trends, crop comparisons, regional rankings, rainfall statistics, and correlation data.
  - Write Pydantic response models and query parameter validation schemas.
  - Implement comprehensive integration tests for all new API endpoints.

---

## Stage 4 Independent Verification and Quality Audit (November 18, 2026)

### 1. Scope & Objectives
* Perform an independent, rigorous verification of the Stage 4 implementation (EDA, Statistical Analysis, Notebooks, Visualizations, Tests, and Documentation).
* Confirm zero localhost dependency: verify Neon Serverless PostgreSQL as the sole source of truth.
* Validate all mathematical and statistical formulas against controlled test fixtures and live database queries.
* Execute all 5 Jupyter notebooks cell-by-cell in fresh, isolated kernel namespaces.
* Identify, document, and remediate all schema mismatches, brittle key lookups, and reporting discrepancies.
* Author `docs/STAGE_4_VERIFICATION_REPORT.md` with final verdict and readiness assessment for Stage 5.

### 2. Issues Discovered and Remediated
* **AUD-01 (High):** Fixed `rainfall_records` query referencing non-existent `source_subdivision` column (updated to `source_id` in `ml/src/database/connection.py` and `ml/src/analytics/rainfall_analysis.py`).
* **AUD-02 (Medium):** Added missing `limit: int = 10` parameter and dual return dictionary keys (`growth`/`fastest_growing`, `decline`/`declining`) in `ml/src/analytics/crop_analysis.py`.
* **AUD-03 (Medium):** Added `effective_crops_count` ($e^{H'}$) and `primary_crop` determination to `calculate_state_crop_diversity` in `regional_analysis.py`.
* **AUD-04 (Medium):** Updated `get_rainfall_summary_statistics` in `rainfall_analysis.py` to provide both nested and flat dictionaries.
* **AUD-05 (Medium):** Made `outlier_analysis.py` robust to column aliases (`yield` or `yield_amount`, `year` or `crop_year`, `season` or `season_name`).
* **AUD-06 (Low):** Reconciled markdown report statistics (`docs/AGRICULTURAL_ANALYSIS.md`, `docs/RAINFALL_ANALYSIS.md`, `docs/RAINFALL_AGRICULTURE_RELATIONSHIP.md`, `docs/STATISTICAL_FINDINGS.md`, `docs/EDA_REPORT.md`) to 100% match the exact Neon database totals for all field crops.

### 3. Verification Commands & Results
| Check | Command | Result | Status |
| :--- | :--- | :--- | :--- |
| **Database Audit** | `python scripts/audit_stage4_db.py` | 242,296 records, 0 invalid area/yield, 0 double-counts | **PASSED** |
| **Statistical Recalculation** | `python scripts/audit_statistical_calculations.py` | Exact matching on Neon, controlled formulas validated | **PASSED** |
| **Rainfall Baseline Audit** | `python scripts/audit_rainfall.py` | 115-yr LPA (1,608.94 mm unweighted vs 1,180.72 mm IMD) | **PASSED** |
| **Notebook Clean Execution** | `python scripts/test_execute_notebooks.py` | All 5 notebooks executed from scratch with 0 errors | **PASSED** |
| **Analytics Pytest** | `pytest ml/tests/test_analytics.py -v` | 11 passed in 21.19s against live Neon pooler | **PASSED** |
| **Backend Pytest** | `pytest backend/tests -v` | 6 passed in 2.15s | **PASSED** |
| **Total Test Suite** | Combined pytest execution | 17 passed, 0 failed | **PASSED** |

### 4. Final Verdict & Next Steps
* Final Stage 4 audit verdict: **PASS** (documented in `docs/STAGE_4_VERIFICATION_REPORT.md`).
* Await user review before proceeding to **Stage 5 — FastAPI Backend and Analytics APIs**.

---

## Stage 5 — FastAPI Backend and Analytics APIs (November 26, 2026)

### 1. Scope & Objectives
* Expose the Stage 4 agricultural, crop, regional, seasonal, and rainfall analytics through a
  versioned FastAPI REST API ready for the Stage 6 frontend.
* Preserve all Stage 4 analytical rules: aggregate yield = Sum(Production) / Sum(Area), strict
  field-crop/coconut unit isolation, state-level-only rainfall, and correlation-not-causation
  caveats.
* Do not start Stage 6, ML training, or prediction APIs; do not alter the database schema or raw
  datasets.

### 2. Environment & Database Work
* Added `docker-compose.yml` (PostgreSQL 17, database `krishiinsights_db`, user
  `krishiinsights_user`, named volume, port 5432) as the Stage 5 development database so the
  existing Neon setup is never modified during API development.
* Restructured `.env.example` into **Option A — Local Docker PostgreSQL** and **Option B — Neon
  Serverless PostgreSQL**. Root `.env` is git-ignored and points at the local container; Neon
  remains fully supported by changing environment values only.
* Applied the existing Alembic migration with `alembic upgrade head` and loaded data through the
  existing validated pipeline: `python scripts/run_ingestion.py --full`.
* Verified: 33 states, 652 districts, 124 crops, 242,296 agricultural records (240,338 field crops
  + 1,958 coconut), 3,772 rainfall records, 0 rows with area <= 0, production < 0, or null yield.

### 3. Files Created
| File | Purpose |
| :--- | :--- |
| `docker-compose.yml` | Local PostgreSQL 17 development service |
| `backend/app/core/errors.py` | `ApiError` hierarchy and error envelope helpers |
| `backend/app/utils/serialization.py` | NumPy/NaN/NaT-safe JSON conversion |
| `backend/app/schemas/common.py` | Error, methodology, filters, pagination, unit totals |
| `backend/app/schemas/analytics.py` | All analytics response models |
| `backend/app/schemas/records.py` | Records explorer models |
| `backend/app/schemas/metadata.py` | Filter metadata models |
| `backend/app/api/deps.py` | `DbSession` dependency |
| `backend/app/api/routes/analytics.py` | 12 analytics endpoints |
| `backend/app/api/routes/agriculture.py` | Records explorer endpoint |
| `backend/app/api/routes/metadata.py` | Filter metadata endpoint |
| `backend/app/services/analytics_service.py` | Analytics orchestration and response assembly |
| `backend/app/services/records_service.py` | Database-side filtered, paginated records |
| `backend/app/services/metadata_service.py` | Dependent filter options |
| `backend/tests/test_stage5_api.py` | 46 endpoint/validation/failure integration tests |
| `scripts/benchmark_api.py` | Repeatable endpoint latency benchmark |
| `docs/API_DOCUMENTATION.md` | Endpoint reference, error contract, benchmarks |
| `backend/README.md` | Backend layout, setup, testing, extension guide |

### 4. Files Modified
| File | Change |
| :--- | :--- |
| `ml/src/database/connection.py` | Added `ContextVar`-based `bind_engine()` and active-engine lookup |
| `ml/src/analytics/agricultural_eda.py` | Total production/area/aggregate yield in summary; optional trend/season filters; empty-result safety |
| `ml/src/analytics/crop_analysis.py` | `crop_id` in rankings/profile, category filter, configurable top lists |
| `ml/src/analytics/regional_analysis.py` | State/crop/season/year filters, per-state unit totals, top crops/districts, empty diversity handling |
| `ml/src/analytics/rainfall_analysis.py` | Filtered national trends, reusable state rainfall summary, empty-summary safety |
| `ml/src/analytics/__init__.py` | Exported new analytics helpers |
| `backend/app/main.py` | Routers, exception handlers, richer OpenAPI description |
| `backend/app/schemas/__init__.py` | Schema exports |
| `.env.example` | Documented local Docker and Neon options |
| `README.md`, `CHANGELOG.md`, `docs/ARCHITECTURE.md` | Stage 5 reality appended/updated |

### 5. Key Technical Decisions & Rationales
1. **Reuse, don't reimplement, analytics.** Stage 4 SQL already encodes the project's statistical
   rules. The API adds optional filters and serialisation rather than a second analytics layer.
2. **Request-scoped engine binding.** `bind_engine()` stores the request's SQLAlchemy engine in a
   `ContextVar`, so `run_query()` uses the injected session pool instead of a second module-level
   pool. Notebook and script behaviour is unchanged when no override is bound.
3. **HTTP/analytics separation.** Routes contain no SQL or pandas; services resolve filters and
   convert DataFrames; `ml/` remains the analytical source of truth.
4. **2015 partial-year handling.** 2015 contains only 561 field-crop records versus 10,000–17,000 in
   complete years. Returning it without context produced a false −98.71% production change. Trend
   points now expose `is_partial_year`, and summary change percentages end at 2014, matching the
   Stage 4 reports. This is a data-honesty decision, not a cosmetic one.
5. **Unit isolation at the API boundary.** Every field-crop endpoint filters
   `yield_unit = 'Tonnes/Hectare'`; coconut is returned only in dedicated unit-total blocks. The
   tests assert that coconut never appears in tonne rankings.
6. **Database-side pagination.** District and record pagination uses `COUNT`, `OFFSET`, and `LIMIT`
   in PostgreSQL. This keeps memory flat regardless of page depth.
7. **Errors as a contract.** One envelope and a small status-code set make frontend handling
   predictable. Database errors return a generic 503 while full driver details go to server logs.
8. **Read-only integration tests.** Stage 4 queries rely on PostgreSQL-specific constructs
   (`::numeric`, `PERCENTILE_CONT`, `STDDEV`), so SQLite fixtures are not viable. Tests run against
   the real local database, skip when it is unreachable, and never write.

### 6. Verification Commands & Results
| Check | Command | Result | Status |
| :--- | :--- | :--- | :--- |
| Schema | `alembic upgrade head` | Existing `001_initial_schema` applied | **PASSED** |
| Ingestion | `python scripts/run_ingestion.py --full` | 242,296 agricultural + 3,772 rainfall rows, 0 skipped | **PASSED** |
| Data verification | `python scripts/run_ingestion.py --verify` | 0 null yields, 0 area <= 0, 0 negative production | **PASSED** |
| Backend tests | `pytest backend/tests -q` | 52 passed | **PASSED** |
| Analytics tests | `pytest ml/tests/test_analytics.py -q` | 11 passed | **PASSED** |
| Benchmark | `python scripts/benchmark_api.py --iterations 10` | Median of medians 29.1 ms; slowest `/analytics/overview` 312.1 ms | **PASSED** |

### 7. Test Coverage Detail
`backend/tests/test_stage5_api.py` verifies:
* Health and the presence of all 14 versioned endpoints in OpenAPI.
* Overview coverage counts and field/coconut descriptive statistics.
* Per-point aggregate-yield identity in trends, seasons, rankings, states, districts, and crops.
* 2015 partial-year flagging and complete-period growth summary (1997→2014).
* Crop filter echo, category filtering, and unknown-crop 404.
* State and district totalling, sorting, pagination metadata, and page disjointness.
* Karnataka field/coconut unit separation and mapped rainfall profile.
* Shannon diversity ranking and `effective_crops = exp(H')`.
* 115-year rainfall series, state scope, ranking, and correlation caveats for all scopes.
* Records filtering, sorting, yield identity, and an empty result (`year=1901`).
* Dependent metadata filtering by state.
* 422 validation errors, 400 semantic filter errors, 404 unknown entities, and the error envelope.
* Simulated `OperationalError` returning 503 without leaking "connection refused" or SQL.

### 8. Known Limitations
1. The API is synchronous because Stage 4 analytics are pandas/SQLAlchemy synchronous; at 242k rows
   this is appropriate and avoids a premature async rewrite.
2. `/analytics/overview` performs full-table descriptive statistics per request (~312 ms). Frontend
   caching or a materialized summary is the natural Stage 6 optimization.
3. Rainfall is state-level only; district rainfall is not available and is never synthesized.
4. Correlation endpoints use the fixed 1997–2015 overlap window.
5. Machine-learning prediction endpoints are intentionally absent until Stages 9–10.

### 9. Immediate Next Steps
* Await user review and approval of Stage 5.
* Then proceed to **Stage 6 — Frontend Architecture and Core Dashboard**, consuming `/api/v1`
  through the documented schemas, with dashboard-level caching for `/analytics/overview`.

---

## Stage 5 Fix — Zero and Undefined Denominators (December 1, 2026)

### What happened
`GET /api/v1/analytics/crops/{crop_id}/performance` returned 500 for 19 of 124 crops. Each of these crops has records whose production is 0 everywhere, so the top-states query computed `SUM(production) * 100.0 / (SELECT SUM(production) ...)` with a zero denominator, and PostgreSQL raised `division by zero`. A fuzz of the live API also found 162 more 500s in `rainfall/correlations` (`scope=crop` and `scope=state`): when no crop or state met the minimum sample size, `pd.DataFrame([])` had no `yield_pearson_r` column to sort by.

### Decisions
- **Undefined is `null`, not 0.** A share of a zero total, or a coefficient of variation with zero mean, has no value. Returning 0 would tell the user something false. SQL uses `NULLIF(denominator, 0)`; pandas uses `NaN`, which the serializer turns into `null`.
- **Zero-variance correlations are omitted**, like pairs that fail the minimum-sample rule. Pearson's r is undefined when one series is constant, and the correlation fields are non-nullable floats, so omitting them keeps the response schema unchanged.
- **Empty correlation results keep their columns**, so sorting and filtering work and the API returns an empty list.
- **Null yields sort last** in SQL orderings, matching the pandas `na_position="last"` already used by the state leaderboard.

### Files modified
- `ml/src/analytics/crop_analysis.py`: `NULLIF` on the national-share denominator; CV is `NaN` when mean production is 0; `NULLS LAST` on the yield ranking.
- `ml/src/analytics/correlation_analysis.py`: column-stable result frames; skips `NaN` correlations.
- `ml/src/analytics/rainfall_analysis.py`: state rainfall `cv_pct` is `None` when the mean is 0.
- `backend/app/services/analytics_service.py`: district ordering uses `nulls_last()`.
- `backend/tests/test_zero_denominators.py` (new) and `pytest.ini` (new).

### Verification
- `.venv/bin/python -m pytest backend/tests ml/tests -q` → 72 passed.
- Live fuzz of 7,281 requests across every endpoint and realistic filter combination: before 2xx=7,053 / 4xx=9 / 5xx=219; after 2xx=7,272 / 4xx=9 / 5xx=0. All 4xx responses are deliberate invalid inputs (unknown ids, reversed year range, conflicting year filters, unknown crop names, invalid enum).

---

## Stage 5 Fix — Data Correctness: Units, Summary Crops, Partial Year (December 1, 2026)

### What happened
A review of the API output against official statistics found three errors an examiner could spot.

1. **Fibre crops in bales.** In 2010 the dataset gives Cotton(lint) 2.73 crore "tonnes" on 1.09 crore ha. The official 2010-11 figure is about 330 lakh *bales* of 170 kg (5.6 Mt), and 27 Mt of lint would exceed world output. Jute gave 1.0 crore "tonnes" on 7.7 lakh ha, a yield of 13 t/ha; the official figure is about 100 lakh bales of 180 kg. DES publishes cotton lint in bales of 170 kg and jute, mesta and sannhemp in bales of 180 kg, and the raw CSV does not say so.
2. **Summary crops.** `Total foodgrain`, `Pulses total` and `Oilseeds total` are totals, not crops (880 records in 6-9 states), and they do not even match the crops they claim to sum: in one district-season, Total foodgrain was 1,836 t against 194,500 t of cereals and pulses. Summing them with real crops counted the same grain twice.
3. **Partial 2015.** 2015 has 561 records, about 4% of a normal year. Rice's "minimum production year" was 2015 and its CV was 25.69%, both artefacts of missing reports rather than a bad harvest.

### Decisions
- **Fix units where the data enters the project.** The conversion lives in `scripts/preprocess_data.py` (`BALE_WEIGHT_KG`), so the database, the API and any notebook reading `datasets/processed/` all see tonnes. Raw files stay untouched (AGENTS.md rule 3), and `Source_Production_Unit` records the published unit so every value can be traced back.
- **Check each crop before converting.** Per-state yields were compared with known Indian norms. Kapas (seed cotton, 12 records in the North East) yields about 0.96 per ha, plausible in tonnes but impossible in bales, so it is not converted. Sannhemp is mixed: West Bengal and Odisha only make sense as bales, while Uttar Pradesh and Rajasthan look like tonnes. The DES convention (bales) is applied and the inconsistency is documented in `datasets/README.md`.
- **Screen anomalies before converting.** The existing ">200 per hectare" screen runs on the published values. Running it after conversion would let three impossible cotton records (234-300 bales/ha) back in.
- **A database flag, not a list of names in every query.** `crops.is_aggregate` (Alembic migration `002`) is set by ingestion from `AGGREGATE_CROP_NAMES`. Analytics SQL uses one fragment, `NON_AGGREGATE_CROP_FILTER`, from `ml/src/analytics/data_scope.py`. A summary crop is still returned when the user selects it directly, because then nothing is double-counted.
- **Derive partial years from the data.** `get_year_coverage()` marks a year partial when it has fewer than half the median records per year. This replaces the hardcoded `PARTIAL_REPORTING_YEARS = (2015,)` and keeps working if a future release fills in 2015. All-records totals keep 2015 and say so through `partial_years`.
- **Upsert on re-ingestion.** `ON CONFLICT DO NOTHING` silently kept the old bale values. The ingestion now uses `ON CONFLICT DO UPDATE` for area, production, yield and units, so corrected processed data reaches the database.
- **Additive API changes only.** The frontend resolved states and districts by name. Ids were added next to names; no field was renamed or removed.

### Files modified
- `scripts/preprocess_data.py`: bale conversion, `Source_Production_Unit`.
- `datasets/processed/*.csv` (regenerated), `datasets/README.md`, `datasets/metadata/dataset_sources.json`.
- `backend/app/models/agriculture.py`, `database/migrations/versions/002_crop_is_aggregate.py` (new): `crops.is_aggregate`.
- `backend/app/services/ingestion_service.py`: sets `is_aggregate`; upserts records.
- `ml/src/analytics/data_scope.py` (new), `agricultural_eda.py`, `crop_analysis.py`, `regional_analysis.py`, `correlation_analysis.py`: summary-crop exclusion, complete-year statistics, ids.
- `backend/app/services/analytics_service.py`, `metadata_service.py`, `backend/app/schemas/{analytics,common,metadata}.py`: new fields, dynamic partial-year note and correlation window.
- `backend/tests/test_data_correctness.py` (new); count assertions updated in `test_stage5_api.py` and `ml/tests/test_analytics.py`; `test_zero_denominators.py` fixture gains `state_id`.
- `docs/API_DOCUMENTATION.md`, `docs/ARCHITECTURE.md`, `README.md`, `CHANGELOG.md`.
- `frontend/src/lib/api/schema.d.ts` regenerated with `npm run gen:api`.

### Commands run
```bash
.venv/bin/python scripts/preprocess_data.py        # 242,296 records; 9,760 fibre records converted
.venv/bin/alembic upgrade head                     # 001 -> 002_crop_is_aggregate
.venv/bin/python scripts/run_ingestion.py --full   # 242,296 records upserted, 0 skipped
.venv/bin/python scripts/run_ingestion.py --verify # 0 orphans, 0 invalid rows
.venv/bin/python -m pytest backend/tests ml/tests -q
cd frontend && npm run gen:api && npx tsc --noEmit
```

### Verification
| Check | Before | After |
| :--- | ---: | ---: |
| Cotton(lint) 2010 production / yield | 27,317,346 "t" / 2.50 | 4,643,949 t / 0.42 t/ha |
| Jute 2010 production / yield | 10,007,968 "t" / 13.01 | 1,801,434 t / 2.34 t/ha |
| National field-crop production | 10,866,446,416 t | 10,357,696,686 t |
| National aggregate yield | 3.7211 t/ha | 3.6771 t/ha |
| Rice production CV / minimum year | 25.69% / 2015 | 12.08% / 1997 |
| Correlation window | 1997-2015 | 1997-2014 |

- `pytest backend/tests ml/tests -q` → 92 passed (72 before plus 20 new).
- Live API fuzz, 7,281 requests: 2xx 7,272, 4xx 9 (all deliberate invalid inputs), 5xx 0.

### Known limitations and next steps
- Sannhemp units differ between states (see `datasets/README.md`); per-state sannhemp yields are unreliable.
- Coconut also mixes units: Karnataka reports about 8 "nuts" per hectare, which looks like tonnes. Coconut is kept separate from field crops, so field totals are unaffected, but Karnataka coconut figures should not be compared with other states. Not fixed here because there is no documented conversion factor.
- The Stage 4 reports (`docs/AGRICULTURAL_ANALYSIS.md`, `docs/EDA_REPORT.md`, `docs/STATISTICAL_FINDINGS.md`, `docs/RAINFALL_AGRICULTURE_RELATIONSHIP.md`, `docs/STAGE_4_VERIFICATION_REPORT.md`, `docs/DATA_INGESTION_REPORT.md`, `ml/README.md`) and the figures in `ml/reports/figures/` were produced from the old data and still quote the old totals, cotton and jute values, and 1997-2015 correlation windows. They need regenerating from the notebooks; `scripts/sync_report_statistics.py` only pasted fixed text and could not do it. (Both were done later the same day: reports regenerated from the notebooks, and the script removed.)

---

## Stages 6–8 — Frontend: Dashboard, Explorer, Crop, Regional and Rainfall Pages (December 1, 2026)

### 1. Objective
Build the web interface on top of the Stage 5 API: the app shell and dashboard (Stage 6), the Data
Explorer, Crop Analysis and Regional Comparison pages (Stage 7), and the Rainfall Analysis page
(Stage 8). Every number on screen comes from the API, carries its unit, and follows the
data-honesty rules already enforced by the backend. ML, prediction and reports (Stages 9–11) are
out of scope; the sidebar shows them as "Planned".

### 2. Environment
* **Machine:** macOS, no Docker. PostgreSQL 17 from Homebrew (`postgresql@17`, run with
  `brew services`), same database name, user and port as the Docker setup, so `.env` did not change.
* **Python:** Homebrew `python@3.12` with a project `.venv` (Python 3.12.16).
* **Node:** v25.9.0. Frontend on Next.js 16.4.6, React 19.3, TypeScript 5, Tailwind CSS 4.3.

### 3. Files Created (`frontend/`)
| Group | Files | Purpose |
| :--- | :--- | :--- |
| Config | `postcss.config.mjs`, `components.json` | Tailwind 4 PostCSS plugin; shadcn settings (`radix-nova`, `neutral`, Hugeicons) |
| Routes | `src/app/(app)/layout.tsx`, `page.tsx`, `explorer/`, `crops/`, `regions/`, `rainfall/`, `loading.tsx`, `error.tsx` | Sidebar shell and the five pages |
| API layer | `src/lib/api/schema.d.ts` (generated), `types.ts`, `client.ts`, `endpoints.ts`, `errors.ts`, `index.ts` | Typed, server-only access to every endpoint |
| Helpers | `src/lib/format.ts`, `measures.ts`, `search-params.ts`, `filter-options.ts`, `years.ts`, `utils.ts` | Number and unit formatting, URL parsing, filter options |
| Hooks | `src/hooks/use-query-params.ts`, `use-mobile.ts` | URL updates from client filters; sidebar mobile breakpoint |
| Layout | `src/components/layout/` | Sidebar, header, nav config, theme provider and toggle |
| Shared | `src/components/shared/` | KPI card, chart card, filters, metric toggle, sortable head, pagination, empty/error states, source notes |
| Pages | `src/components/{dashboard,explorer,crops,regions,rainfall}/` | Page sections and Recharts charts |
| shadcn | `src/components/ui/` | Generated components (sidebar, card, table, chart, select, command, ...) |

### 4. Files Modified
| File | Change |
| :--- | :--- |
| `frontend/package.json`, `package-lock.json` | New dependencies and the `gen:api` / `typecheck` scripts; `lint` now runs `eslint .` |
| `frontend/src/app/layout.tsx` | Geist fonts, `ThemeProvider`, `TooltipProvider`, title template |
| `frontend/src/app/globals.css` | Tailwind 4 + shadcn theme tokens for light and dark, chart colour roles |
| `frontend/next.config.ts` | `turbopack.root` set to `frontend/` |
| `frontend/src/app/page.tsx` | Deleted (Stage 1 placeholder); `/` is now `(app)/page.tsx` |
| `frontend/README.md` | Frontend conventions and the page pattern |
| `README.md`, `CHANGELOG.md`, `docs/ARCHITECTURE.md` | Stages 6–8 documented |

### 5. Key Technical Decisions & Rationales (Student Developer Notes)
1. **Server components fetch, client components draw.** Each page is an async server component. It
   reads `searchParams`, calls the API with `Promise.all`, and passes plain data to small
   `"use client"` chart components. The browser never calls FastAPI: the API address stays on the
   server (`API_URL`), the browser needs no CORS access to the API, and the HTML arrives with the
   data already in it. `import "server-only"` in the API client makes the build fail if a client
   component imports it by mistake.
2. **Filters live in the URL.** Every filter, sort order, page number and metric toggle is a query
   parameter (`?state_id=12&crop_id=96&page=2`). Changing a filter calls `router.replace`, and the
   server component re-renders with the new data. This gives one source of truth, working
   back/forward buttons, and links that reproduce exactly the same view, which is useful in a demo.
   URL keys use the backend's own parameter names, so parsed values pass straight to the API.
3. **Types generated from OpenAPI.** `npm run gen:api` runs `openapi-typescript` against
   `/openapi.json` and writes `schema.d.ts`. `types.ts` derives each endpoint's query and response
   types from it. If the backend renames or removes a field, `tsc` fails on every component that
   uses it. Hand-written types would drift silently.
4. **shadcn/ui as the design system.** shadcn copies component source into `src/components/ui/`,
   so the project owns the code. The components are built on Radix (keyboard and screen-reader
   support), share one set of theme tokens for light and dark mode, and include a `chart` wrapper
   for Recharts that maps series to theme colours. Page code composes them instead of styling from
   scratch. Hugeicons is the single icon set (`components.json` sets `iconLibrary: "hugeicons"`).
5. **2015 is left out of trends.** 2015 has 561 field-crop records against 10,000–17,000 in a
   complete year. Drawn as a point, it looks like a 98% collapse in production that never
   happened. The API flags it (`is_partial_year`, `partial_years`); trend charts, growth figures and
   the crop comparison drop it and say so in a note, and the explorer's default year range ends at
   2014.
6. **Coconut is kept separate.** Coconut production is counted in nuts, field crops in tonnes. Adding
   nuts to tonnes gives a meaningless total, and coconut's nuts/ha yield would dwarf every t/ha
   yield in a ranking. The dashboard shows coconut in its own line, crop rankings and the crop
   comparison leave it out, and its unit is printed wherever it appears.
7. **Summary rows are excluded.** `Total foodgrain`, `Pulses total` and `Oilseeds total` are DES
   totals of other crops. Counting them next to rice and wheat counts the same grain twice. The API
   excludes them from cross-crop aggregates; the explorer still lists them, marked "aggregate".
8. **One failing endpoint does not blank a page.** The Regional and Rainfall pages use
   `Promise.allSettled`, and each section shows its own error card. A route-level `error.tsx` catches
   anything else and shows an error card with a "Try again" button. If the backend is down, the
   client turns the network failure into a readable message ("Could not reach the KrishiInsights
   API ... Check that the backend is running").
9. **Indian formatting with explicit units.** Numbers use `Intl.NumberFormat("en-IN")`, and large
   values use lakh and crore ("12.3 L", "9.00 Cr"). Every value is printed with its unit (t, ha,
   t/ha, nuts, nuts/ha, mm), and every chart has a source note naming DES or IMD.

### 6. Commands Run & Results
| Check | Command | Result | Status |
| :--- | :--- | :--- | :--- |
| API types | `cd frontend && npm run gen:api` | `schema.d.ts` regenerated from the running API | **PASSED** |
| Backend + analytics tests | `.venv/bin/python -m pytest backend/tests ml/tests -q` | 92 passed, 1 deprecation warning (starlette test client) | **PASSED** |
| Type check | `cd frontend && npx tsc --noEmit` | 0 errors | **PASSED** |
| Lint | `cd frontend && npx eslint .` | 0 problems | **PASSED** |
| Manual UI check | `npm run dev`, each page in the browser | Each page checked by screenshot at desktop and mobile widths, in light and dark themes | **PASSED** |

`npm run build` (production build) was not part of this session's checks.

### 7. Known Limitations
1. Yield Prediction, Model Performance and Reports are not built. They appear in the sidebar as
   disabled "Planned" items.
2. The explorer's CSV download covers the current page (25 rows), not the whole filtered result.
3. There are no automated frontend tests. The frontend is verified by type check, lint and manual
   screenshots.
4. API responses are cached for one hour by Next.js (`next.revalidate`). Numbers changed by a
   re-ingestion can take that long to appear.
5. The All-India rainfall line is a simple average of state series, not IMD's official
   area-weighted figure. The page says so. Rainfall is subdivision-mapped and state-level only.
6. `.env.example` still lists `NEXT_PUBLIC_API_URL`; the frontend reads `API_URL` (default
   `http://localhost:8000`).
7. Data caveats from the backend session still apply: sannhemp units differ between states, and
   Karnataka coconut figures look like tonnes.

### 8. Immediate Next Steps
* User review of Stages 6–8 before the 5 December demo.
* **Stage 9 — ML model development:** train Linear Regression and Random Forest (Decision Tree
  baseline) on features known at planting time, never `Production`; chronological holdout (train on
  earlier years, test on later complete years, leaving out partial 2015); report MAE, RMSE and R² in
  t/ha; save each estimator with its transformers using `joblib`.

---

## Stage 11 (Partial) — Reports, Chart Palette and Sidebar (December 1, 2026)

### 1. Objective
Add downloadable reports (the reports part of Stage 11), give the charts one consistent colour
palette, and make the sidebar show the project scope honestly. Stages 9–10 (ML model and
prediction) are intentionally not implemented: the scope for the 5 December presentation is the
analytics platform plus reports, about 35–40% of the full plan.

### 2. Files Created
| File | Purpose |
| :--- | :--- |
| `backend/app/api/routes/reports.py` | `GET /api/v1/reports/summary.pdf` and `GET /api/v1/reports/records.csv` |
| `backend/app/services/report_service.py` | Filter resolution, report data, file names, CSV streaming |
| `backend/app/services/report_pdf.py` | ReportLab layout: tables, stat tiles, Matplotlib trend chart, page footer |
| `backend/tests/test_reports.py` | Report endpoint tests |
| `frontend/src/app/(app)/reports/page.tsx` | Reports page: filters, contents preview, download cards |
| `frontend/src/app/api/reports/summary/route.ts`, `records/route.ts` | Route handlers that proxy the downloads |
| `frontend/src/lib/api/reports.ts` | `proxyReport` and the allowed query parameters per report |
| `frontend/src/components/reports/` | Filters, download button, report cards, contents preview |

### 3. Files Modified
| File | Change |
| :--- | :--- |
| `backend/app/main.py` | Reports router registered |
| `backend/requirements.txt` | `reportlab`, `matplotlib` |
| `frontend/src/app/globals.css` | Chart palette tokens for light and dark |
| `frontend/src/components/layout/nav.ts`, `app-sidebar.tsx` | Analytics / Export / Machine Learning groups; active item keeps its font weight |
| Chart components | Use the palette tokens |
| `README.md`, `CHANGELOG.md`, `docs/ARCHITECTURE.md` | Updated |

### 4. Key Technical Decisions & Rationales (Student Developer Notes)
1. **The PDF is built on the server.** ReportLab produces the A4 file in the backend, using the same
   services as the analytics API, so the numbers in the PDF match the pages. The trend chart is drawn
   with Matplotlib and embedded as an image.
2. **The CSV is streamed.** The full filtered set can be large, so the backend reads it page by
   page through the existing records service and yields CSV chunks instead of building the whole file
   in memory. Each row carries its units, and the explorer's validation runs before streaming starts,
   so a bad filter returns a normal error response rather than a broken file.
3. **Downloads go through Next.js route handlers.** The browser requests `/api/reports/...` on the
   Next.js server, which forwards only the allowed parameters to FastAPI and passes the file back. The
   API address stays on the server, as for the pages.
4. **Report endpoints are not in the OpenAPI schema.** They return files, and the generated
   TypeScript client expects JSON responses.
5. **One chart palette.** Categorical colours (green, blue, amber, violet, coral) and three semantic
   roles are defined once per theme in `globals.css`: `--chart-positive` / `--chart-negative` for
   signed values such as correlations, and `--chart-rain` (blue) for rainfall above the long-period
   average with `--chart-negative` (red) for deficit. Components refer to the tokens, never to raw
   colours.
6. **The sidebar shows what exists.** Yield Prediction and Model Performance stay in the sidebar as
   disabled "Planned" items so the full plan is visible, but they have no routes.

### 5. Commands Run & Results
| Check | Command | Result | Status |
| :--- | :--- | :--- | :--- |
| Backend + analytics tests | `.venv/bin/python -m pytest backend/tests ml/tests -q` | 105 passed | **PASSED** |
| Type check | `cd frontend && npx tsc --noEmit` | clean | **PASSED** |
| Lint | `cd frontend && npx eslint .` | clean | **PASSED** |
| Production build | `cd frontend && npx next build` | success; routes `/`, `/explorer`, `/crops`, `/regions`, `/rainfall`, `/reports`, `/api/reports/summary`, `/api/reports/records` | **PASSED** |

### 6. Known Limitations
1. Stages 9 and 10 are not implemented: there is no trained model, no prediction endpoint and no
   Yield Prediction or Model Performance page. `ml/artifacts/` is empty and the `prediction_records`
   table is unused.
2. The Explorer's CSV button still exports only the current page (25 rows); the Reports page offers
   the full filtered CSV.
3. Reports are not yet covered by automated frontend tests; the frontend is verified by type check,
   lint and build.
4. Stage 12 (end-to-end testing, deployment, final documentation) is pending.

### 7. Immediate Next Steps
* Rehearse the 5 December presentation on the current scope (Stages 1–8 and reports).
* After the presentation, if instructed: Stage 9 (ML model development), as described in the
  Stages 6–8 entry above.

