# KrishiInsights — System Architecture

This document describes the system architecture, component boundaries, data flow pipelines, and database design of the **KrishiInsights** platform.

---

## 1. Monorepo Architectural Overview

KrishiInsights adopts a modular monorepo pattern that cleanly separates the user interface, backend application programming interface, machine learning training workflows, database persistence, and canonical dataset tiers:

```
┌─────────────────────────────────────────────────────────────┐
│                   Next.js Frontend (UI)                     │
│  (App Router, React 19, TypeScript, Tailwind, shadcn/ui,    │
│   Recharts)                                                 │
└──────────────────────────────┬──────────────────────────────┘
                               │
                       HTTP / JSON (REST)
                               │
┌──────────────────────────────▼──────────────────────────────┐
│                    FastAPI Backend (API)                    │
│      (Routing, Pydantic Validation, Analytics Services)     │
└──────────────┬──────────────────────────────┬───────────────┘
               │                              │
        SQL / Queries                 Pipeline Loading
               │                              │
┌──────────────▼──────────────┐ ┌─────────────▼───────────────┐
│     PostgreSQL Database     │ │   Trained Model Artifacts   │
│  (local PG 17; Neon option) │ │   (PLANNED, Stage 9: none)  │
└──────────────▲──────────────┘ └─────────────▲───────────────┘
               │ Ingestion Pipeline           │ Feature Matrix
┌──────────────┴──────────────────────────────┴───────────────┐
│            Canonical Datasets (`datasets/`)                 │
│  ├── raw/ (agriculture/, rainfall/)                         │
│  ├── interim/                                               │
│  ├── processed/ (clean_crop_data.csv, combined_data.csv)    │
│  └── metadata/ (profiles, sources, codebooks)               │
└─────────────────────────────────────────────────────────────┘
```

The model-artifact branch is the planned design for Stages 9–10. No model has been trained and the
backend loads no model; everything else in the diagram is implemented.

---

## 2. Canonical Dataset Storage & Pipeline Flow

### 2.1 Storage Organization
* **Canonical Root (`datasets/`):** All agricultural and rainfall data is stored in the root `datasets/` directory.
* **No Redundant Copies:** The `ml/` module references `datasets/` directly via relative paths, eliminating duplicate files in `ml/data/` and preventing data drift.

### 2.2 Data Pipeline from Raw Source to PostgreSQL
```
[Official Sources: data.gov.in / NDAP / IMD]
                       │
                       ▼
         datasets/raw/crop_production.csv (15.3 MB)
         datasets/raw/rainfall.csv (524 KB)
                       │
                       ▼
         scripts/preprocess_data.py
         ├── Missing production filtering (1.52%)
         ├── Positive area verification (Area > 0)
         ├── Unit categorization (Coconut nuts vs. Field crop tonnes)
         ├── Yield derivation (Yield = Production / Area)
         └── Subdivision-to-State seasonal rainfall alignment
                       │
                       ▼
         datasets/processed/clean_crop_data.csv (242,296 rows)
         datasets/processed/combined_data.csv (242,296 rows)
                       │
                       ▼
         backend/app/services/ingestion_service.py
         ├── Reference caching (states, districts, crops)
         ├── Record validation & duplicate rejection
         └── Batch PostgreSQL ingestion (Alembic managed schema)
                       │
                       ▼
         Neon Serverless PostgreSQL (`neondb` on AWS us-east-1)
         (states, districts, crops, agricultural_records, rainfall_records)
```

---

## 3. Database Entity-Relationship Design

The relational schema is configured in `backend/app/models/agriculture.py` and versioned via Alembic migrations (`database/migrations/`):

1. **`states`:** Unique state registry (`id`, `state_name`, `source_code`).
2. **`districts`:** District records linked via `state_id` with cascading delete and composite uniqueness `(state_id, district_name)`.
3. **`crops`:** Normalized crop master table (`id`, `crop_name`, `crop_category`, `is_aggregate`). `is_aggregate` (migration `002_crop_is_aggregate`) marks the DES summary rows `Total foodgrain`, `Pulses total` and `Oilseeds total`.
4. **`agricultural_records`:** Granular time-series observations linking `state_id`, `district_id`, `crop_id`, `season`, `year`, `area`, `production`, and `yield_amount`. Composite unique constraint prevents duplicate entries.
5. **`rainfall_records`:** Climate metrics linking `state_id`, `year`, `annual_rainfall_mm`, and seasonal totals (`monsoon_rainfall_mm`, `rabi_rainfall_mm`, `pre_monsoon_rainfall_mm`).
6. **`prediction_records`:** Reserved for a future prediction log (`input_features` JSON, `predicted_yield`, `model_name`, `model_version`, `created_at`). The table exists in the schema but is unused: no model or prediction endpoint has been built (Stages 9–10).

---

## 4. Component Boundaries & Responsibilities

### 4.1 Frontend (`frontend/`)
* Built with Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4, shadcn/ui and Recharts 3.
* Communicates with the backend only through the `/api/v1` REST endpoints, called from Next.js server
  components (the browser never calls FastAPI directly).
* Houses reusable UI components (KPI cards, chart cards, filter bars, tables, pagination), five
  analytics pages and the Reports page. Report downloads go through Next.js route handlers, which
  call the backend. The yield estimation form is not built (Stage 10). See section 7.

### 4.2 Backend API (`backend/`)
* Built with Python FastAPI, Pydantic, and SQLAlchemy 2.x.
* Connects to PostgreSQL using `psycopg2-binary` with connection pooling (`pool_pre_ping=True`).
* Provides decoupled environment configuration supporting both local development PostgreSQL and future hosted instances (Supabase, AWS RDS, Neon) without application code changes.
* Enforces CORS policies for `http://localhost:3000`.

### 4.3 Machine Learning & Analytics Module (`ml/`)
* Houses offline analytical engines (`ml/src/analytics/`), chart visualization tools (`ml/src/visualization/`), and automated test suites (`ml/tests/`).
* Directly queries Neon Serverless PostgreSQL (`neondb`) via `ml/src/database/connection.py` for all exploratory data analysis and aggregations.
* Houses executed programmatic Jupyter exploration notebooks (`ml/notebooks/01`–`05`).
* `ml/artifacts/` is reserved for trained regression pipelines (`.joblib`, Stage 9). It is empty: no model has been trained.

---

## 5. Analytics & Visualization Pipeline Architecture (Stage 4)

Stage 4 established an end-to-end analytical computing layer decoupling database queries from presentation:

```
┌─────────────────────────────────────────────────────────────┐
│                 Neon PostgreSQL (`neondb`)                  │
│       agricultural_records (242k) | rainfall_records (3.7k) │
└──────────────────────────────┬──────────────────────────────┘
                               │ SQLAlchemy Pooled / Unpooled
┌──────────────────────────────▼──────────────────────────────┐
│              `ml/src/database/connection.py`                │
│    Dialect Normalization, Engine Cache, Query Runners       │
└──────────────────────────────┬──────────────────────────────┘
                               │ DataFrames
┌──────────────────────────────▼──────────────────────────────┐
│                  `ml/src/analytics/`                        │
│  ├── agricultural_eda.py (Descriptive stats, annual trends) │
│  ├── crop_analysis.py    (Top-10 rankings, CV variability)  │
│  ├── regional_analysis.py(State performance, Shannon index) │
│  ├── rainfall_analysis.py(115-yr trends, LPA deviations)    │
│  ├── correlation_analysis(Seasonal, crop, state sensitivity)│
│  └── outlier_analysis.py (IQR, Z-score, anomaly classify)   │
└──────────────┬──────────────────────────────┬───────────────┘
               │ Analytical DataFrames        │ Validated Findings
┌──────────────▼──────────────┐ ┌─────────────▼───────────────┐
│   `ml/src/visualization/`   │ │       `ml/notebooks/`       │
│  (15 High-Res Figures)      │ │  (5 Executed Notebooks)     │
│  Saved in ml/reports/figures│ │  01_eda to 05_correlation   │
└─────────────────────────────┘ └─────────────────────────────┘
```

### Architectural Principles Applied in Stage 4:
1. **Mathematical Aggregate Yield:** All queries evaluate national/regional yield as $\frac{\sum \text{Production}}{\sum \text{Area}}$ to eliminate spatial weighting bias.
2. **Strict Unit Isolation:** Field crops ($\text{Tonnes/Ha}$) are never averaged with tree crops ($\text{Nuts/Ha}$).
3. **Composite Spatial Identity:** To prevent district name collisions, districts are queried and indexed as composite pairs `(state_name, district_name)`.
4. **Simpson's Paradox Resolution:** Cross-state spatial pooling is explicitly differentiated from within-state temporal sensitivity.
5. **One record scope for every aggregate** (`ml/src/analytics/data_scope.py`): cross-crop queries add `NON_AGGREGATE_CROP_FILTER` so summary crops are never counted twice, and `get_year_coverage()` derives partial reporting years (fewer than half the median records per year, currently 2015) so variability, extremes, YoY changes and correlations use complete years only.
6. **Units fixed at preprocessing:** fibre crops published in bales are converted to tonnes in `scripts/preprocess_data.py`; the published unit is kept in `Source_Production_Unit` of the processed CSVs.

---

## 6. Stage 5 API Architecture

Stage 5 wraps the Stage 4 analytical engines in a versioned HTTP API without duplicating analytical
SQL or breaking notebook/script usage of `ml/`.

```
┌────────────────────────────────────────────────────────────────────┐
│  Next.js frontend (Stages 6–8, see section 7)                      │
└───────────────────────────────┬────────────────────────────────────┘
                                │ JSON over HTTP
┌───────────────────────────────▼────────────────────────────────────┐
│  FastAPI routes — backend/app/api/routes/                          │
│  analytics.py · agriculture.py · metadata.py · health.py           │
│  HTTP concerns: Query/Path validation, status codes, response_model│
└───────────────────────────────┬────────────────────────────────────┘
                                │ dependency-injected Session
┌───────────────────────────────▼────────────────────────────────────┐
│  Services — backend/app/services/                                  │
│  analytics_service · records_service · metadata_service            │
│  filter resolution · pagination · DataFrame → schema conversion    │
└───────────────┬───────────────────────────────┬────────────────────┘
                │ bind_engine(session.engine)   │ SQLAlchemy select/count
┌───────────────▼──────────────────┐ ┌──────────▼────────────────────┐
│  ml/src/analytics/ (Stage 4 SQL) │ │  ORM models (records explorer, │
│  agricultural · crop · regional  │ │  districts, metadata filters)  │
│  rainfall · correlation          │ │                                │
└───────────────┬──────────────────┘ └──────────┬────────────────────┘
                └───────────────┬────────────────┘
┌───────────────────────────────▼────────────────────────────────────┐
│  PostgreSQL 17 (local Docker dev) or Neon (supported deployment)   │
│  agricultural_records 242,296 · rainfall_records 3,772             │
└────────────────────────────────────────────────────────────────────┘
```

### 6.1 Layering rules

1. **Routes** never contain SQL, pandas, or analytical formulas. They validate parameters, declare
   `response_model`, and delegate to one service function.
2. **Services** own filter resolution (id → name, partial year → database bounds), pagination
   metadata, and conversion of analytical DataFrames into Pydantic models.
3. **`ml/src/analytics/`** remains the single source of analytical truth. Stage 5 added optional
   filters and empty-result handling; default behaviour is unchanged for notebooks and scripts.
4. **Schemas** are the API contract. Units (`Tonnes`, `Hectares`, `Nuts`, `mm`), applied filters,
   pagination, and methodology are explicit fields rather than implicit frontend assumptions.

### 6.2 Request-scoped engine binding

`ml/src/database/connection.py` keeps a module-level cached engine for scripts and notebooks. Using
that engine inside FastAPI would create a second pool per worker. Instead:

```python
with bind_engine(_connection_engine(db)):
    df = get_annual_production_trends(...)
```

`bind_engine` sets a `ContextVar[Engine | None]`. `run_query()` checks the ContextVar first, falls
back to the cached engine, and the context manager restores the previous value on exit. This is
request-safe under concurrency and requires no change to Stage 4 call sites.

### 6.3 Query strategy

| Concern | Strategy |
| :--- | :--- |
| Records explorer | SQLAlchemy `select` with joins, `count`, ordering, `offset`/`limit` |
| District leaderboard | Database `GROUP BY` with `SUM`, `NULLIF`, `COUNT(DISTINCT)` plus pagination |
| Multi-year aggregates | Stage 4 SQL (`PERCENTILE_CONT`, `STDDEV`, window-free grouping) |
| Metadata filters | Lightweight distinct selects; no full-table loads |
| Serialization | `to_native()` converts NumPy scalars, NaN, and NaT before validation |

### 6.4 Error contract

| Exception | Status | Behaviour |
| :--- | ---: | :--- |
| `InvalidFilterError` | 400 | Semantic filter errors (reversed years, conflicting filters, unknown crop names) |
| `NotFoundError` | 404 | Unknown crop/state/district/route |
| `RequestValidationError` | 422 | Field-level details under `error.details` |
| `SQLAlchemyError` | 503 | Logged with stack trace server-side; generic message returned |
| Unhandled `Exception` | 500 | Logged server-side; generic message returned |

The envelope is `{"error": {"code", "message", "details"}}`. SQL, hostnames, and credentials never
reach the client.

### 6.5 Data integrity decisions encoded in the API

1. **Aggregate yield** is computed as `Sum(Production) / Sum(Area)` in every aggregation, including
   per-year trend points, seasonal groups, state/district groups, and crop profiles.
2. **Unit isolation** is enforced by filtering `yield_unit = 'Tonnes/Hectare'` for all field-crop
   comparisons and exposing coconut separately (`Nuts/Hectare`, `Number of Nuts`).
3. **Partial-year honesty:** 2015 points remain visible but are flagged, and growth summaries end at
   2014 (the last complete DES year).
4. **No fabricated district rainfall:** rainfall endpoints are state-scoped, and every rainfall
   response states that values are subdivision-mapped, not district observations.
5. **Correlation caveats** are part of the response body, not documentation-only, so the frontend
   cannot render correlation charts without them.

### 6.6 Deployment and configuration

- `DATABASE_URL` (pooled) is used by the API; `DATABASE_URL_DIRECT` is reserved for Alembic.
- Local PostgreSQL 17 is the development default, run either with Docker (`docker-compose.yml`) or
  Homebrew (`postgresql@17`) using the same database, user and port; Neon remains supported by
  swapping environment values only.
- CORS allows the local Next.js origins (`localhost:3000`, `127.0.0.1:3000`).
- `/docs`, `/redoc`, and `/openapi.json` are enabled for frontend contract discovery.

### 6.7 Scope boundary

Stage 5 does **not** include frontend pages, ML training, model artifacts, or prediction endpoints.
Those belong to Stages 6 and 9–10. The frontend (Stages 6–8) is described in section 7 and the
reports (Stage 11, partial) in section 8; ML and prediction are not built.

---

## 7. Frontend Architecture (Stages 6–8)

The frontend lives in `frontend/` and is a Next.js 16 App Router application. It renders five
analytics pages and a Reports page from the Stage 5 API. Conventions for contributors are in `frontend/README.md`.

### 7.1 Route structure

```
frontend/src/app/
├── layout.tsx              Root: fonts, ThemeProvider (light/dark/system), TooltipProvider, <title> template
├── globals.css             Tailwind 4 + shadcn theme tokens, chart colour roles per theme
└── (app)/                  Route group: shares the sidebar shell, adds no URL segment
    ├── layout.tsx          SidebarProvider + AppSidebar + SiteHeader
    ├── loading.tsx         Skeleton while a page's server fetches run
    ├── error.tsx           Error card with "Try again" for any uncaught error
    ├── page.tsx            /          Dashboard            (Stage 6)
    ├── explorer/page.tsx   /explorer  Data Explorer        (Stage 7)
    ├── crops/page.tsx      /crops     Crop Analysis        (Stage 7)
    ├── regions/page.tsx    /regions   Regional Comparison  (Stage 7)
    ├── rainfall/page.tsx   /rainfall  Rainfall Analysis    (Stage 8)
    └── reports/page.tsx    /reports   Reports              (Stage 11, partial)
frontend/src/app/api/reports/
├── summary/route.ts        GET /api/reports/summary  → backend /api/v1/reports/summary.pdf
└── records/route.ts        GET /api/reports/records  → backend /api/v1/reports/records.csv
```

The sidebar (`components/layout/nav.ts`) has three groups: Analytics (the five analytics pages),
Export (Reports) and Machine Learning. Yield Prediction and Model Performance are disabled
"Planned" items under Machine Learning; they have no routes.

### 7.2 Data flow

```
Browser ── GET /crops?crop_id=96&metric=yield ──▶ Next.js server (Node)
                                                   │ page.tsx (async server component)
                                                   │  1. await searchParams; parse with getInt/getEnum/getString
                                                   │  2. call lib/api functions (Promise.all / allSettled)
                                                   ▼
                                     lib/api/client.ts  fetch(API_URL + path, { next: { revalidate: 3600 } })
                                                   │ JSON over HTTP
                                                   ▼
                                     FastAPI /api/v1/...  ──▶  services ──▶ ml/src/analytics ──▶ PostgreSQL 17
                                                   │
                                                   ▼
                                     page.tsx passes plain data as props
                                     to "use client" chart components (Recharts)
                                                   │
Browser ◀── HTML with data + client JS for charts ─┘

Filter change in the browser:
  FilterSelect / FilterCombobox ── useQueryParams().setParams ── router.replace(?new query)
  ── the server component re-runs with the new searchParams ── new data streamed back
```

* **Fetching happens only on the server.** `lib/api/client.ts` imports `server-only` and reads
  `API_URL` (default `http://localhost:8000`). The browser needs no access to the API.
* **The URL is the state.** Filters, sort, page and metric toggles are query parameters named after
  the backend parameters (`state_id`, `crop_id`, `season`, `start_year`, `end_year`, `sort_by`,
  `sort_order`, `page`, `metric`, `scope`, `compare`). Changing a filter resets `page`.
* **Caching.** Successful responses are cached by Next.js for one hour (`next.revalidate = 3600`).
  Error responses are not cached.
* **Errors.** Non-2xx responses are parsed from the API error envelope into `ApiError`
  (`lib/api/errors.ts`); network failures become a 503 `network_error` that tells the user to start
  the backend. The Regional and Rainfall pages use `Promise.allSettled`, so a failing endpoint
  replaces one section with an error card instead of the whole page.
* **Streaming.** The Crop Analysis page wraps each section (rankings, profile, comparison) in
  `<Suspense>` with a skeleton, so sections appear as their own requests finish.

### 7.3 API type generation

```
FastAPI Pydantic schemas ──▶ /openapi.json ──▶ npm run gen:api (openapi-typescript)
    ──▶ src/lib/api/schema.d.ts (generated, not edited by hand)
    ──▶ src/lib/api/types.ts   ApiPath, QueryOf<P>, ResponseOf<P>, named aliases (OverviewResponse, RecordsParams, ...)
    ──▶ src/lib/api/endpoints.ts  one typed function per endpoint (getOverview, getRecords, ...)
```

`apiGet<P>(path, { path, query })` only accepts paths that exist in the OpenAPI spec, and its
return type is that path's 200 response. A backend field change shows up as a `tsc` error in every
component that uses the field. Regenerate after any backend schema change, with the backend running.

### 7.4 Component layers

| Layer | Location | Contents |
| :--- | :--- | :--- |
| Design system | `components/ui/` | shadcn/ui (style `radix-nova`, base colour `neutral`) generated from `components.json`: sidebar, card, table, chart, select, command, popover, tabs, toggle group, pagination, skeleton, ... |
| Layout | `components/layout/` | `AppSidebar`, `SiteHeader`, `ModeToggle`, `ThemeProvider` (next-themes), nav config |
| Shared analytics UI | `components/shared/` | `KpiCard`/`KpiGrid`, `ChartCard`, `FilterBar`/`FilterSelect`/`FilterCombobox`/`ClearFiltersButton`, `MetricToggle`, `SortableHead`, `QueryPagination`, `EmptyState`, `ErrorState`, `PageHeader`, `SectionHeading`, `SourceNote` + `SOURCES` |
| Page sections | `components/{dashboard,explorer,crops,regions,rainfall}/` | Cards, tables and Recharts charts for one page |
| Helpers | `lib/format.ts`, `lib/measures.ts`, `lib/search-params.ts`, `lib/filter-options.ts`, `lib/years.ts` | `en-IN` number formatting and units, measure labels, URL parsing, filter options |

Icons come from Hugeicons (free set). Chart colours are defined once per theme in `globals.css`
and components refer only to the tokens:

| Token | Use |
| :--- | :--- |
| `--chart-1` … `--chart-5` | Categorical series: green, blue, amber, violet, coral (`--chart-primary`/`-secondary`/`-tertiary` alias the first three) |
| `--chart-positive` / `--chart-negative` | Signed values, e.g. positive and negative correlation |
| `--chart-rain` / `--chart-negative` | Rainfall above (blue) and below (red) the long-period average |
| `--chart-muted` | De-emphasised bars when one item is highlighted |

### 7.5 Page data sources

| Page | Endpoints (all under `/api/v1`) | Notes |
| :--- | :--- | :--- |
| Dashboard `/` | `analytics/overview`, `analytics/trends/annual`, `analytics/seasons`, `analytics/crops/rankings` (`metric=production`, `limit=20`), `analytics/regions/states` (by production), `analytics/rainfall/trends` | Six requests in parallel. KPIs and growth use complete years only; coconut shown on its own line |
| Data Explorer `/explorer` | `metadata/filters`, `analytics/trends/annual`, `agriculture/records` (`page_size=25`) | Trends supply `partial_years` and the default end year (2014). Districts are filtered by the chosen state. CSV is built in the browser from the current page; the full filtered CSV is on the Reports page |
| Crop Analysis `/crops` | `metadata/filters`, `analytics/crops/rankings` (`limit=100`, top 15 shown, coconut removed), `analytics/crops/{crop_id}/performance` (profile), the same endpoint once per compared crop (2–4) | Default crop: Rice. Comparison drops partial years |
| Regional Comparison `/regions` | `metadata/filters`, `analytics/regions/diversity`, `analytics/overview` (partial years); then either `analytics/regions/states` (leaderboard) or `analytics/regions/states/{state_id}` + `analytics/regions/districts` (`page_size=10`) when a state is chosen | State detail includes the mapped IMD rainfall profile |
| Rainfall Analysis `/rainfall` | `analytics/rainfall/trends` (optional `state_id`, year range), `analytics/rainfall/regions`, `analytics/rainfall/correlations` (`scope=all`; `crop_id` for the by-state view), `metadata/filters` | Caveats from the response are shown in full; All-India is a simple mean of state series |

### 7.6 Data-integrity rules in the UI

1. **Units are always printed** (t, ha, t/ha, nuts, nuts/ha, mm) via `lib/format.ts`.
2. **Coconut is never mixed with tonnes.** It has its own KPI line, is removed from crop rankings,
   and cannot be added to the yield comparison.
3. **Partial years** (`partial_years`, `is_partial_year` from the API; currently 2015) are left out of
   trend lines and growth figures, with a note saying so, and labelled in year filters.
4. **Summary crops** (`is_aggregate`) are excluded from aggregates by the API and marked in the
   explorer table.
5. **Source notes** name DES (1997–2015) or IMD (1901–2015, subdivisions mapped to states) on every
   chart; fibre crops carry the bale-to-tonne conversion note.
6. **Correlation caveats** returned by the API are rendered with every correlation view.

---

## 8. Reports (Stage 11, partial)

```
Browser ── click "Download" ──▶ Next.js route handler /api/reports/{summary,records}
                                  │ lib/api/reports.ts proxyReport(): copy only allowed query params,
                                  │ fetch with cache: "no-store", pass the body and file headers through
                                  ▼
                FastAPI /api/v1/reports/summary.pdf      /api/v1/reports/records.csv
                     │ routes/reports.py                      │ routes/reports.py
                     ▼                                        ▼
         report_service.build_summary_pdf()       validate_records_query() (explorer validation, count)
           ├─ analytics_service / records data    stream_records_csv(): records_service page by page,
           └─ report_pdf.py: ReportLab A4 layout,   one CSV chunk per page, units on every row,
              Matplotlib trend chart, footer         X-Total-Records header
```

* **Summary PDF** filters: `state_id`, `crop_id`, `season`, `start_year`, `end_year`. Contents:
  filters, coverage, totals, annual trend chart, rankings, rainfall profile and method notes.
* **Records CSV** filters and sort: the same as `/agriculture/records` (`state_id`, `district_id`,
  `crop_id`, `season`, `year`, `start_year`, `end_year`, `sort_by`, `sort_order`), without
  pagination.
* Both endpoints return `Content-Disposition: attachment` with a file name built from the filters,
  and `Cache-Control: no-store`. They are excluded from the OpenAPI schema
  (`include_in_schema=False`) because the generated frontend types expect JSON responses.
* The Reports page (`app/(app)/reports/page.tsx`, `components/reports/`) uses `metadata/filters`,
  `analytics/trends/annual` and `agriculture/records` to show the filters, a preview of the PDF's
  contents and the matching record count before download.
* Backend dependencies: `reportlab`, `matplotlib`.

