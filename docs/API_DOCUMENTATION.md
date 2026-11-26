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
- **Coconut:** production in **Number of Nuts**, area in **Hectares**, yield in **Nuts/Hectare**.
- Field-crop totals and coconut totals are **never summed or averaged together**.
- **Aggregate yield is always `Sum(Production) / Sum(Cultivated Area)`**, never a mean of record yields.
- Rainfall is in **millimetres (mm)** and is **state-level**, mapped from IMD meteorological
  subdivisions. District-level rainfall does not exist in this dataset and is never fabricated.
- Rainfall correlations are **associations, not causation**; every correlation response carries
  the established caveats (irrigation, fertiliser, soil, management, Simpson's paradox).
- **2015 is a partial DES reporting year** (561 field-crop records versus ~10,000–17,000 in complete
  years). Trend responses keep the 2015 point but flag `is_partial_year` and compute change
  percentages through the last complete year (2014).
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
state_count, district_count, crop_count, season_count, available_years}`,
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

Field crops only; coconut never appears. Each item includes `rank`, ids, `metric_value`,
`aggregate_yield`, `total_production`, `total_area`, and `observations`.

---

#### `GET /api/v1/analytics/crops/{crop_id}/performance`

| Parameter | Type | Default | Notes |
| :--- | :--- | :--- | :--- |
| `crop_id` (path) | int ≥ 1 | required | Unknown id → 404 |
| `top_limit` | int 1–20 | 5 | Number of top states/districts |

Returns the crop's production/yield units, `partial_years`, summary (`max_production_year`,
`min_production_year`, mean annual production, production CV%), `annual_trend[]`,
`top_states[]`, `top_districts[]`, and `seasonal_breakdown[]`.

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

Each item includes `crop_richness`, `shannon_diversity_index`, `effective_crops_count`,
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

Analysis window is fixed to the 1997–2015 overlap of the two datasets. The response always contains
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
category), `seasons[]`, agricultural `years` and `rainfall_years` (min/max/values), `units`, and
`geographic_notes`.

---

## 4. Verified Response Values

These values were asserted against the local database during the Stage 5 test run:

| Metric | Value |
| :--- | ---: |
| Agricultural records | 242,296 |
| Field-crop records | 240,338 |
| Coconut records | 1,958 |
| States / districts / crops / seasons | 33 / 652 / 124 / 6 |
| Agricultural years | 1997–2015 |
| Rainfall years | 1901–2015 |
| National field-crop production | 10,866,446,416.10 Tonnes |
| National field-crop aggregate yield | 3.7211 T/Ha |
| Karnataka Shannon index | ≈ 2.94 (highest) |
| Punjab Shannon index | ≈ 1.19 (monoculture) |
| Rice max production year | 2014 (104,018,196 Tonnes) |

The 2015 partial year and unit isolation rules are asserted directly in `backend/tests/test_stage5_api.py`.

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
.venv/bin/python -m pytest backend/tests -q
.venv/bin/python -m pytest ml/tests/test_analytics.py -q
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

The suite skips automatically when PostgreSQL is unreachable. It performs no writes.

---

## 7. Known Limitations

1. The API is synchronous (`def` handlers) because the Stage 4 analytics layer is pandas/SQLAlchemy
   synchronous. Async endpoints would add complexity without throughput benefit at this scale.
2. Rainfall is state-level only; district rainfall endpoints are intentionally absent.
3. Correlation scope is fixed to 1997–2015, the overlap between crop and rainfall datasets.
4. `/analytics/overview` recomputes full-table statistics per request; frontend caching or a
   materialized summary is the appropriate Stage 6 optimization if needed.
5. Machine-learning prediction endpoints are deliberately **not** implemented in Stage 5.
