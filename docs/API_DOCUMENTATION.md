# KrishiInsights — API Documentation (Stage 5)

**Base URL (local):** `http://localhost:8000`  
**Versioned API base:** `/api/v1`  
**Interactive docs:** `/docs` (Swagger UI) and `/redoc`  
**OpenAPI schema:** `/openapi.json`

The Stage 5 API exposes the Stage 4 analytical engines in `ml/src/analytics/` over HTTP.
HTTP routing, validation, and serialisation live in `backend/`; analytical SQL remains in `ml/`.

---

## 1. Running the API

```bash
# 1. Start local PostgreSQL 17 (development database)
docker compose up -d postgres

# 2. Ensure schema and data exist
.venv/bin/alembic upgrade head
.venv/bin/python scripts/run_ingestion.py --full

# 3. Start the API
.venv/bin/python -m uvicorn app.main:app --app-dir backend --reload --port 8000
```

`DATABASE_URL` is required. See `.env.example` for the local Docker (Option A) and Neon
(Option B) configurations. The API fails fast at import if `DATABASE_URL` is missing.

---

## 2. Conventions

### Response and error envelope

Successful responses are endpoint-specific Pydantic models. Every failure uses:

```json
{
  "error": {
    "code": "invalid_filter",
    "message": "start_year must be less than or equal to end_year.",
    "details": null
  }
}
```

| Status | `code` | Meaning |
| ---: | :--- | :--- |
| 400 | `invalid_filter` | Semantically invalid but well-typed filters (reversed year range, conflicting filters, unknown crop names) |
| 404 | `not_found` | Unknown crop, state, district, or route |
| 422 | `validation_error` | Query/path schema violation (`details` lists field, message, type) |
| 503 | `database_unavailable` | Database connection/query failure. Driver details are logged server-side, never returned |
| 500 | `internal_error` | Unexpected failure; generic message only |

### Units and methodology

- **Field crops:** production in **Tonnes**, area in **Hectares**, yield in **Tonnes/Hectare**.
- **Fibre crops** (`Cotton(lint)`, `Jute`, `Mesta`, `Jute & mesta`, `Sannhamp`) are published by DES
  in bales (170 kg for cotton lint, 180 kg for the others). Preprocessing converts them to tonnes,
  so the API reports them in Tonnes like every other field crop (see `datasets/README.md`).
- **Coconut:** production in **Number of Nuts**, area in **Hectares**, yield in **Nuts/Hectare**.
- Field-crop totals and coconut totals are **never summed or averaged together**.
- **Aggregate yield is always `Sum(Production) / Sum(Cultivated Area)`**, never a mean of record yields.
- Rainfall is in **millimetres (mm)** and is **state-level**, mapped from IMD meteorological
  subdivisions. District-level rainfall does not exist in this dataset and is never fabricated.
- Rainfall correlations are **associations, not causation**; every correlation response carries
  the established caveats (irrigation, fertiliser, soil, management, Simpson's paradox).
- **DES summary crops are excluded from aggregates.** `Total foodgrain`, `Pulses total` and
  `Oilseeds total` (`is_aggregate: true` in `/metadata/filters`, 880 records) repeat the production
  of the crops they sum. Every cross-crop total, trend, season split, state and district leaderboard,
  state detail, diversity index, crop ranking and seasonal correlation leaves them out. They are
  returned only when requested directly: `/agriculture/records?crop_id=…`,
  `/analytics/crops/{crop_id}/performance`, or a `crop_id` filter on trends, seasons, states and
  districts. `methodology.aggregate_crop_exclusion` states the rule in every response that carries
  `methodology`.
- **Partial reporting years** are derived from the data, not hardcoded: a harvest year with fewer
  than half the median number of records per year is partial. Today that is **2015** (561 records
  versus 8,860–17,139 in complete years). Trend responses keep the 2015 point and flag
  `is_partial_year`, but its YoY changes and indices are `null`, change percentages run through the
  last complete year (2014), crop-performance extremes and CV use complete years only, and
  correlations use 1997–2014. Totals over all records (overview, leaderboards) still include 2015;
  `coverage.partial_years` lists the partial years.
- LPA (long-period average) departures in rainfall trends are relative to the **returned period and
  scope**, not the fixed 115-year national baseline. This is stated in `lpa_basis`.

### Pagination

Paginated endpoints return:

```json
{
  "pagination": {
    "page": 1,
    "page_size": 50,
    "total_records": 242296,
    "total_pages": 4846,
    "has_next": true,
    "has_previous": false
  }
}
```

`page` starts at 1. `page_size` is capped at 200. Out-of-range pages return an empty `items` array,
not an error.

---

## 3. Endpoint Reference

### 3.1 Health

#### `GET /api/health`

Returns service status, version, database connectivity, and a UTC timestamp.

```json
{
  "status": "healthy",
  "service": "KrishiInsights API",
  "version": "0.1.0",
  "database": "connected",
  "timestamp": "2026-11-26T14:02:52.800864+00:00"
}
```

---

### 3.2 Analytics

#### `GET /api/v1/analytics/overview`

Dataset coverage plus descriptive statistics for field crops and coconut, seasonal shares, and unit
definitions.

No parameters.

Key fields: `coverage.{year_start, year_end, total_records, field_crop_records, coconut_records,
state_count, district_count, crop_count, season_count, available_years, partial_years,
aggregate_crop_records}`,
`field_crops` / `coconut` (`record_count`, `total_production`, `total_area`, `aggregate_yield`,
mean/median/std/min/max/IQR for production, area, and yield), `seasons[]`, `units`, `methodology`.

---

#### `GET /api/v1/analytics/trends/annual`

| Parameter | Type | Default | Notes |
| :--- | :--- | :--- | :--- |
| `crop_id` | int ≥ 1 | – | Unknown id → 404 |
| `state_id` | int ≥ 1 | – | Unknown id → 404 |
| `season` | string | – | e.g. `Kharif`, `Rabi` |
| `start_year` | int 1901–2100 | first data year | |
| `end_year` | int 1901–2100 | last data year | Must be ≥ `start_year` |

Field crops only (`Tonnes/Hectare`). Returns `summary` (`base_year`, `final_year`,
`complete_period_end_year`, `partial_years`, change percentages) and `points[]` with production,
area, `aggregate_yield`, record count, YoY changes, indices base 1997, and `is_partial_year`.
YoY values are `null` on a partial-year point and on the point after it; indices are `null` on
partial-year points.

---

#### `GET /api/v1/analytics/seasons`

| Parameter | Type | Default |
| :--- | :--- | :--- |
| `crop_id` | int ≥ 1 | – |
| `state_id` | int ≥ 1 | – |
| `start_year` | int | data minimum |
| `end_year` | int | data maximum |

Coconut excluded. Returns per-season production, area, aggregate yield, distinct crops/states, and
`production_share_pct` / `area_share_pct` (shares sum to ~100).

---

#### `GET /api/v1/analytics/crops/rankings`

| Parameter | Type | Default | Notes |
| :--- | :--- | :--- | :--- |
| `metric` | `production` \| `area` \| `yield` | `production` | |
| `limit` | int 1–100 | 10 | |
| `min_observations` | int ≥ 1 | 100 | Filters low-sample crops |
| `crop_category` | string | – | e.g. `Cereal`, `Pulse`, `Oilseed` |

Field crops only; coconut and the DES summary crops never appear. Each item includes `rank`, ids, `metric_value`,
`aggregate_yield`, `total_production`, `total_area`, and `observations`.

---

#### `GET /api/v1/analytics/crops/{crop_id}/performance`

| Parameter | Type | Default | Notes |
| :--- | :--- | :--- | :--- |
| `crop_id` (path) | int ≥ 1 | required | Unknown id → 404 |
| `top_limit` | int 1–20 | 5 | Number of top states/districts |

Returns the crop's production/yield units, `partial_years`, summary (`max_production_year`,
`min_production_year`, mean annual production, production CV%, all over complete years only),
`annual_trend[]` (every year, partial ones flagged), `top_states[]` (`state_id`, `state_name`, …),
`top_districts[]` (`state_id`, `state_name`, `district_id`, `district_name`, …), and
`seasonal_breakdown[]`. Works for every crop, including the DES summary crops.

---

### 3.3 Regions

#### `GET /api/v1/analytics/regions/states`

| Parameter | Type | Default |
| :--- | :--- | :--- |
| `crop_category` | string | – |
| `crop_id` | int ≥ 1 | – |
| `season` | string | – |
| `start_year` | int | data minimum |
| `end_year` | int | data maximum |
| `sort_by` | `production` \| `area` \| `yield` \| `diversity` | `production` |
| `sort_order` | `asc` \| `desc` | `desc` |

Field-crop leaderboard across 33 states/UTs. Response includes the echoed filters, unit label,
national `total_production` / `total_area` / `aggregate_yield`, and ranked `items[]` with state id,
name, totals, diversity count, district count, and record count.

---

#### `GET /api/v1/analytics/regions/states/{state_id}`

| Parameter | Type | Default |
| :--- | :--- | :--- |
| `state_id` (path) | int ≥ 1 | required |
| `top_limit` | int 1–25 | 10 |

Returns `coverage` (first/last year, records, districts, crops), separate `field_crops` and
`coconut` unit totals, Shannon `diversity`, `annual_trend`, `seasonal_breakdown`, `top_crops`,
`top_districts`, the mapped `rainfall` profile (with resolution and mapping notes), and
`methodology`.

Coconut is `null` for states without coconut records.

---

#### `GET /api/v1/analytics/regions/districts`

| Parameter | Type | Default |
| :--- | :--- | :--- |
| `state_id` | int ≥ 1 | – |
| `crop_id` | int ≥ 1 | – |
| `season` | string | – |
| `start_year` | int | data minimum |
| `end_year` | int | data maximum |
| `sort_by` | `production` \| `area` \| `yield` \| `crop_count` \| `record_count` | `production` |
| `sort_order` | `asc` \| `desc` | `desc` |
| `page` | int ≥ 1 | 1 |
| `page_size` | int 1–200 | 20 |

Paginated district aggregates. Districts are identified by their database id plus `state_id` and
`state_name`, preserving the composite `(state, district)` identity used in Stage 4.

---

#### `GET /api/v1/analytics/regions/diversity`

No parameters. Returns all 33 states ranked by Shannon index

```
H' = -Σ p_i · ln(p_i)        p_i = crop area share
effective_crops = exp(H')
```

Each item includes `state_id`, `state_name`, `crop_richness`, `shannon_diversity_index`, `effective_crops_count`,
`primary_crop`, and `total_cultivated_area`. `methodology` explains the formula.

---

### 3.4 Rainfall

#### `GET /api/v1/analytics/rainfall/trends`

| Parameter | Type | Default |
| :--- | :--- | :--- |
| `state_id` | int ≥ 1 | national scope |
| `start_year` | int 1901–2100 | 1901 |
| `end_year` | int 1901–2100 | 2015 |

National (unweighted mean of state series) or single-state annual rainfall. Points include annual,
monsoon, rabi, pre-monsoon rainfall, reporting states, LPA deviation (mm and %), YoY change, and an
IMD-style category (`Normal`, `Drought / Deficit`, `Excess / Flood`). `summary` includes LPA,
median/std, monsoon share, driest/wettest year, and drought/excess counts.

---

#### `GET /api/v1/analytics/rainfall/regions`

| Parameter | Type | Default |
| :--- | :--- | :--- |
| `sort_by` | `annual` \| `monsoon` \| `variability` \| `cv` | `annual` |
| `sort_order` | `asc` \| `desc` | `desc` |

State rainfall rankings with annual/monsoon/rabi/pre-monsoon averages, standard deviation, CV%,
reporting years, and `source_id`. Includes geographic-resolution and subdivision-mapping notes.

---

#### `GET /api/v1/analytics/rainfall/correlations`

| Parameter | Type | Default | Notes |
| :--- | :--- | :--- | :--- |
| `scope` | `seasonal` \| `crop` \| `state` \| `all` | `seasonal` | |
| `season` | string | – | Filters seasonal results |
| `crop_id` | int ≥ 1 | Rice | Crop used for state sensitivity |
| `crops` | comma-separated names | Stage 4 top-crop list | Crop-scope only; unknown names → 400 |

The analysis window is the complete harvest years shared by the two datasets (currently
1997–2014); `excluded_partial_years` lists the partial years left out (`[2015]`). Seasonal
correlations exclude the DES summary crops. `state[]` items include `state_id`. The response always contains
`caveats` and `limitations`, including the correlation-is-not-causation statement and the
district-rainfall limitation. Depending on `scope`, one or more of `seasonal`, `crop`, and `state`
arrays are populated; the others are `null`.

---

### 3.5 Records explorer

#### `GET /api/v1/agriculture/records`

| Parameter | Type | Default | Notes |
| :--- | :--- | :--- | :--- |
| `state_id` | int ≥ 1 | – | Unknown → 404 |
| `district_id` | int ≥ 1 | – | Unknown → 404 |
| `crop_id` | int ≥ 1 | – | Unknown → 404 |
| `season` | string | – | |
| `year` | int 1901–2100 | – | Exact year; cannot be combined with a range |
| `start_year` | int | – | |
| `end_year` | int | – | |
| `sort_by` | `year` \| `production` \| `area` \| `yield` \| `crop_name` \| `state_name` \| `district_name` | `year` | |
| `sort_order` | `asc` \| `desc` | `desc` | |
| `page` | int ≥ 1 | 1 | |
| `page_size` | int 1–200 | 50 | |

Individual historical records with joined state/district/crop names and explicit
`area_unit` / `production_unit` / `yield_unit`. Filter values are echoed in `filters`.

---

### 3.6 Metadata

#### `GET /api/v1/metadata/filters`

| Parameter | Type | Notes |
| :--- | :--- | :--- |
| `state_id` | int ≥ 1 | Optionally narrow the district list to one state; unknown → 404 |

Returns `states[]`, `districts[]` (each with `state_id` for dependent selection), `crops[]` (with
category and `is_aggregate`), `seasons[]`, agricultural `years` and `rainfall_years` (min/max/values), `units`, and
`geographic_notes`.

---

### 3.7 Reports (Stage 11)

Downloads, served as attachments (`Content-Disposition: attachment; filename="..."`, `Cache-Control: no-store`).
Failures use the normal JSON error envelope. These routes are left out of `/openapi.json` because the frontend's
generated client types assume JSON success responses; the frontend reaches them through the Next.js proxies
`/api/reports/summary` and `/api/reports/records`.

#### `GET /api/v1/reports/summary.pdf`

| Parameter | Type | Notes |
| :--- | :--- | :--- |
| `state_id` | int ≥ 1 | Unknown → 404 `not_found` |
| `crop_id` | int ≥ 1 | Unknown → 404 `not_found` |
| `season` | string | Exact season name |
| `start_year`, `end_year` | int | Inclusive; `start_year > end_year` → 400 `invalid_filter` |

`application/pdf`, A4, usually 2–3 pages, built with ReportLab from the existing analytics services (no new SQL).
Contents: title and scope; applied filters and data sources; summary tiles and table (production in t, area in ha,
aggregate yield in t/ha, records in the totals, records matching the CSV, yield change between the first and last
complete years, partial-year note); annual trend chart (matplotlib: production and aggregate yield, partial year
2015 left out and labelled); season table (when no season is chosen); top 10 states, or top 10 districts when a state
is chosen; top 10 crops (only when no crop, season or year filter is set, because the crop rankings are unfiltered);
the state's IMD rainfall profile, the crop's Kharif/Autumn yield vs June–September rainfall correlation (when a crop
is chosen) and the correlation caveats (when a state is chosen); method notes. Coconut reports use nuts and nuts/ha
and leave out the tonne-based rankings. Every page has a footer with the page number,
"KrishiInsights · generated <timestamp IST>" and the source line. Filename:
`krishiinsights_summary_<state>_<crop>_<season>_<years>_<date>.pdf` (only the filters that are set).

#### `GET /api/v1/reports/records.csv`

Same parameters, validation and ordering as `GET /api/v1/agriculture/records` (`state_id`, `district_id`, `crop_id`,
`season`, `year` or `start_year`/`end_year`, `sort_by`, `sort_order`), without pagination: every matching record is
streamed (`text/csv; charset=utf-8`, UTF-8 BOM for Excel). The `X-Total-Records` header equals
`pagination.total_records` from the explorer endpoint.

Columns: `record_id, state, district, crop, crop_category, season, year, area, area_unit, production,
production_unit, source_production_unit, yield, yield_unit`. `source_production_unit` is the unit DES published
(`Bales of 170 kg` for Cotton(lint), `Bales of 180 kg` for Jute, Mesta, Jute & mesta and Sannhamp, otherwise the
same as `production_unit`), taken from `BALE_WEIGHT_KG` in `scripts/preprocess_data.py`. The full national export
(242,296 rows, about 28 MB) takes about 5 s locally. Filename:
`krishiinsights_records_<filters>_<date>.csv`.

---

## 4. Verified Response Values

These values were asserted against the local database after the December 2026 data-correctness
fixes (bale conversion, summary-crop exclusion, partial-year handling):

| Metric | Value |
| :--- | ---: |
| Agricultural records in the database | 242,296 |
| Records in analytics totals (excluding 880 summary-crop records) | 241,416 |
| Field-crop records | 239,458 |
| Coconut records | 1,958 |
| States / districts / crops (excluding summary crops) / seasons | 33 / 652 / 121 / 6 |
| Agricultural years | 1997–2015 (2015 partial) |
| Rainfall years | 1901–2015 |
| National field-crop production | 10,357,696,685.52 Tonnes |
| National field-crop aggregate yield | 3.6771 T/Ha |
| Karnataka Shannon index | ≈ 2.99 (highest) |
| Punjab Shannon index | ≈ 1.19 (monoculture) |
| Rice max / min production year (complete years) | 2014 (104,018,196 t) / 1997 (65,602,404 t) |
| Rice production CV (1997–2014) | 12.08% |
| Cotton (lint) / Jute national yield, 1997–2014 | 0.32 / 2.22 T/Ha |

The partial-year, summary-crop and unit rules are asserted in `backend/tests/test_stage5_api.py`
and `backend/tests/test_data_correctness.py`.

---

## 5. Performance Benchmark

Command (repeatable, read-only):

```bash
.venv/bin/python scripts/benchmark_api.py --iterations 10
```

Method: 1 warm-up + 10 measured requests per endpoint through the in-process FastAPI TestClient,
local PostgreSQL 17, macOS. Network transport latency is excluded.

| Endpoint | Params | Median (ms) | p95 (ms) |
| :--- | :--- | ---: | ---: |
| `/analytics/overview` | – | 312.1 | 315.6 |
| `/analytics/trends/annual` | – | 17.4 | 20.6 |
| `/analytics/trends/annual` | Rice + Punjab, 2000–2015 | 5.5 | 6.1 |
| `/analytics/seasons` | – | 103.3 | 106.6 |
| `/analytics/crops/rankings` | production, limit 10 | 23.4 | 25.1 |
| `/analytics/crops/96/performance` | – | 34.2 | 35.4 |
| `/analytics/regions/states` | production | 86.4 | 91.4 |
| `/analytics/regions/states/25` | – | 24.0 | 46.9 |
| `/analytics/regions/districts` | page 1, size 50 | 82.6 | 94.9 |
| `/analytics/regions/districts` | Punjab + Rice | 5.0 | 6.9 |
| `/analytics/regions/diversity` | – | 54.4 | 57.2 |
| `/analytics/rainfall/trends` | – | 6.0 | 6.4 |
| `/analytics/rainfall/regions` | – | 3.9 | 4.1 |
| `/analytics/rainfall/correlations` | scope=all | 126.3 | 128.6 |
| `/agriculture/records` | page 1, size 50, production | 38.2 | 40.6 |
| `/agriculture/records` | Punjab + Rice | 6.3 | 9.4 |
| `/metadata/filters` | – | 52.7 | 86.3 |
| `/api/health` | – | 1.4 | 1.6 |

Interpretation: filtered endpoints are single-digit milliseconds. Unfiltered multi-year
aggregations range from ~55 ms to ~126 ms. `/analytics/overview` is the slowest because it computes
full-table descriptive statistics with `PERCENTILE_CONT` across 242k rows; it is a dashboard
summary endpoint intended for caching at the frontend layer.

---

## 6. Testing

```bash
.venv/bin/python -m pytest backend/tests ml/tests -q
```

`backend/tests/test_stage5_api.py` covers:

- health and OpenAPI endpoint inventory;
- every analytics, records, and metadata endpoint;
- unit isolation and aggregate-yield invariants on live responses;
- pagination metadata, page disjointness, and empty pages;
- dependent state → district metadata filtering;
- empty result sets (`year=1901`, valid-but-sparse state/crop combination);
- 400/404/422 error paths and the consistent error envelope;
- a broken database session returning 503 without leaking driver details.

`backend/tests/test_data_correctness.py` covers the bale-to-tonne conversion, the exclusion of
summary crops from national, state and district totals and rankings, partial-year handling in
crop CV, extremes, trends and correlations, and the `state_id` / `district_id` fields.

The suites skip automatically when PostgreSQL is unreachable. They perform no writes.

---

## 7. Known Limitations

1. The API is synchronous (`def` handlers) because the Stage 4 analytics layer is pandas/SQLAlchemy
   synchronous. Async endpoints would add complexity without throughput benefit at this scale.
2. Rainfall is state-level only; district rainfall endpoints are intentionally absent.
3. Correlation scope is the complete harvest years in the overlap between the crop and rainfall
   datasets (1997–2014).
4. `/analytics/overview` recomputes full-table statistics per request; frontend caching or a
   materialized summary is the appropriate Stage 6 optimization if needed.
5. Machine-learning prediction endpoints are deliberately **not** implemented in Stage 5.
