"""
KrishiInsights - Stage 5 API Integration Tests

Covers every Stage 5 endpoint against the local Docker PostgreSQL instance,
including pagination, dependent filters, empty results, invalid parameters,
and database failure handling.

The suite skips cleanly when the database is unavailable so that a checkout
without a running PostgreSQL instance does not fail for environmental reasons.
These are read-only tests: no endpoint under test writes to the database.
"""

import os
import sys

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, text
from sqlalchemy.exc import OperationalError

# Add backend directory to sys.path (matches the existing test modules).
backend_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
if backend_dir not in sys.path:
    sys.path.insert(0, backend_dir)

from app.core.config import settings
from app.database.session import get_db
from app.main import app

API = settings.API_PREFIX + "/v1"


def _database_available() -> bool:
    try:
        engine = create_engine(settings.DATABASE_URL, connect_args={"connect_timeout": 3})
        with engine.connect() as connection:
            connection.execute(text("SELECT 1"))
        engine.dispose()
        return True
    except Exception:
        return False


DATABASE_AVAILABLE = _database_available()
pytestmark = pytest.mark.skipif(
    not DATABASE_AVAILABLE,
    reason="PostgreSQL is not reachable; Stage 5 API tests require the ingested database.",
)


@pytest.fixture(scope="module")
def client():
    with TestClient(app) as test_client:
        yield test_client


@pytest.fixture(scope="module")
def filters(client):
    response = client.get(f"{API}/metadata/filters")
    assert response.status_code == 200
    return response.json()


def _find(options, name):
    return next(option for option in options if option["name"] == name)


# ---------------------------------------------------------------------------
# Health and API inventory
# ---------------------------------------------------------------------------

def test_health_endpoint(client):
    response = client.get(f"{settings.API_PREFIX}/health")
    assert response.status_code == 200
    body = response.json()
    assert body["status"] == "healthy"
    assert body["database"] == "connected"


def test_openapi_documents_required_endpoints(client):
    paths = set(client.get("/openapi.json").json()["paths"])
    required = {
        f"{API}/analytics/overview",
        f"{API}/analytics/trends/annual",
        f"{API}/analytics/seasons",
        f"{API}/analytics/crops/rankings",
        f"{API}/analytics/crops/{{crop_id}}/performance",
        f"{API}/analytics/regions/states",
        f"{API}/analytics/regions/states/{{state_id}}",
        f"{API}/analytics/regions/districts",
        f"{API}/analytics/regions/diversity",
        f"{API}/analytics/rainfall/trends",
        f"{API}/analytics/rainfall/regions",
        f"{API}/analytics/rainfall/correlations",
        f"{API}/agriculture/records",
        f"{API}/metadata/filters",
    }
    assert required.issubset(paths)


# ---------------------------------------------------------------------------
# Overview
# ---------------------------------------------------------------------------

def test_overview_returns_real_database_coverage(client):
    response = client.get(f"{API}/analytics/overview")
    assert response.status_code == 200
    body = response.json()

    coverage = body["coverage"]
    assert coverage["year_start"] == 1997
    assert coverage["year_end"] == 2015
    # DES summary crops (880 records of 3 crops) are left out of every total.
    assert coverage["aggregate_crop_records"] == 880
    assert coverage["total_records"] + coverage["aggregate_crop_records"] == 242296
    assert coverage["field_crop_records"] == 239458
    assert coverage["coconut_records"] == 1958
    assert coverage["field_crop_records"] + coverage["coconut_records"] == coverage["total_records"]
    assert coverage["state_count"] == 33
    assert coverage["district_count"] == 652
    assert coverage["crop_count"] == 121
    assert coverage["partial_years"] == [2015]
    assert coverage["season_count"] == 6

    field = body["field_crops"]
    coconut = body["coconut"]
    assert field["record_count"] == coverage["field_crop_records"]
    assert coconut["record_count"] == coverage["coconut_records"]

    # Aggregate yield must be Sum(Production) / Sum(Area), not a mean of yields.
    assert field["aggregate_yield"] == pytest.approx(
        field["total_production"] / field["total_area"], abs=1e-4
    )

    # Unit isolation: coconut totals are counted in nuts and are numerically larger
    # than field-crop tonnes, which is exactly why the two must never be summed.
    assert "Tonnes" in body["units"]["field_crops"]
    assert "Nuts" in body["units"]["coconut"]
    assert coconut["aggregate_yield"] == pytest.approx(
        coconut["total_production"] / coconut["total_area"], abs=1e-4
    )
    assert "Sum(Production) / Sum(Cultivated Area)" in body["methodology"]["aggregate_yield_formula"]

    metadata = client.get(f"{API}/metadata/filters").json()
    seasons = {item["season"] for item in body["seasons"]}
    assert seasons == set(metadata["seasons"])


# ---------------------------------------------------------------------------
# Annual trends and seasons
# ---------------------------------------------------------------------------

def test_annual_trends_are_consistent_and_flag_partial_year(client):
    response = client.get(f"{API}/analytics/trends/annual")
    assert response.status_code == 200
    body = response.json()

    points = body["points"]
    assert [point["year"] for point in points] == list(range(1997, 2016))
    assert body["unit"] == "Tonnes/Hectare"

    # Every point must satisfy the strict aggregate yield definition.
    for point in points:
        assert point["aggregate_yield"] == pytest.approx(
            point["production"] / point["area"], abs=1e-4
        )
        assert point["record_count"] > 0

    assert points[-1]["is_partial_year"] is True
    assert sum(1 for point in points if point["is_partial_year"]) == 1

    summary = body["summary"]
    assert summary["base_year"] == 1997
    assert summary["final_year"] == 2015
    assert summary["complete_period_end_year"] == 2014
    assert summary["partial_years"] == [2015]
    assert summary["total_records"] == 239458
    assert "partial reporting sample" in body["partial_year_note"]


def test_annual_trends_respect_filters(client, filters):
    rice = _find(filters["crops"], "Rice")
    punjab = _find(filters["states"], "Punjab")

    response = client.get(
        f"{API}/analytics/trends/annual",
        params={
            "crop_id": rice["id"],
            "state_id": punjab["id"],
            "start_year": 2000,
            "end_year": 2005,
        },
    )
    assert response.status_code == 200
    body = response.json()

    assert [point["year"] for point in body["points"]] == [2000, 2001, 2002, 2003, 2004, 2005]
    assert body["filters"]["crop_id"] == rice["id"]
    assert body["filters"]["crop_name"] == "Rice"
    assert body["filters"]["state_id"] == punjab["id"]
    assert body["filters"]["state_name"] == "Punjab"
    assert body["filters"]["start_year"] == 2000
    assert body["filters"]["end_year"] == 2005


def test_seasons_exclude_coconut_and_shares_sum_to_100(client):
    response = client.get(f"{API}/analytics/seasons")
    assert response.status_code == 200
    body = response.json()

    assert body["exclude_coconut"] is True
    assert body["unit"] == "Tonnes/Hectare"
    assert body["items"]
    assert sum(item["production_share_pct"] for item in body["items"]) == pytest.approx(100.0, abs=0.5)
    assert body["aggregate_yield"] == pytest.approx(
        body["total_production"] / body["total_area"], abs=1e-4
    )
    for item in body["items"]:
        assert item["aggregate_yield"] == pytest.approx(
            item["total_production"] / item["total_area"], abs=1e-4
        )


# ---------------------------------------------------------------------------
# Crop analytics
# ---------------------------------------------------------------------------

@pytest.mark.parametrize("metric", ["production", "area", "yield"])
def test_crop_rankings_are_sorted_by_requested_metric(client, metric):
    response = client.get(
        f"{API}/analytics/crops/rankings", params={"metric": metric, "limit": 10}
    )
    assert response.status_code == 200
    body = response.json()

    assert body["metric"] == metric
    assert len(body["items"]) == 10
    values = [item["metric_value"] for item in body["items"]]
    assert values == sorted(values, reverse=True)
    assert [item["rank"] for item in body["items"]] == list(range(1, 11))

    for item in body["items"]:
        assert item["observations"] >= body["min_observations"]
        assert item["aggregate_yield"] == pytest.approx(
            item["total_production"] / item["total_area"], abs=1e-4
        )

    # Coconut (Nuts/Hectare) must never appear in tonne-based field-crop rankings.
    assert all(item["crop_name"] != "Coconut" for item in body["items"])


def test_crop_rankings_support_category_filter(client):
    response = client.get(
        f"{API}/analytics/crops/rankings",
        params={"metric": "production", "crop_category": "Cereal", "limit": 5},
    )
    assert response.status_code == 200
    body = response.json()
    assert body["crop_category"] == "Cereal"
    assert body["items"]
    assert all(item["crop_category"] == "Cereal" for item in body["items"])


def test_crop_performance_profile(client, filters):
    rice = _find(filters["crops"], "Rice")
    response = client.get(f"{API}/analytics/crops/{rice['id']}/performance")
    assert response.status_code == 200
    body = response.json()

    assert body["crop_id"] == rice["id"]
    assert body["crop_name"] == "Rice"
    assert body["yield_unit"] == "Tonnes/Hectare"
    assert body["production_unit"] == "Tonnes"
    assert len(body["annual_trend"]) == 19
    assert body["top_states"] and body["top_districts"] and body["seasonal_breakdown"]
    assert body["summary"]["max_production_year"] is not None
    assert body["summary"]["production_cv_pct"] > 0

    for point in body["annual_trend"]:
        assert point["aggregate_yield"] == pytest.approx(
            point["production"] / point["area"], abs=1e-4
        )
    assert body["partial_years"] == [2015]


def test_crop_performance_unknown_crop_returns_404(client):
    response = client.get(f"{API}/analytics/crops/999999/performance")
    assert response.status_code == 404
    assert response.json()["error"]["code"] == "not_found"


# ---------------------------------------------------------------------------
# Regional analytics
# ---------------------------------------------------------------------------

def test_state_leaderboard_is_sorted_and_totals_reconcile(client):
    response = client.get(
        f"{API}/analytics/regions/states", params={"sort_by": "production", "sort_order": "desc"}
    )
    assert response.status_code == 200
    body = response.json()

    assert len(body["items"]) == 33
    productions = [item["total_production"] for item in body["items"]]
    assert productions == sorted(productions, reverse=True)
    assert body["total_production"] == pytest.approx(sum(productions), abs=1)
    assert body["aggregate_yield"] == pytest.approx(
        body["total_production"] / body["total_area"], abs=1e-4
    )
    for item in body["items"]:
        assert item["aggregate_yield"] == pytest.approx(
            item["total_production"] / item["total_area"], abs=1e-4
        )


def test_state_leaderboard_supports_filters(client, filters):
    kharif = "Kharif"
    response = client.get(
        f"{API}/analytics/regions/states",
        params={"season": kharif, "start_year": 2010, "end_year": 2014},
    )
    assert response.status_code == 200
    body = response.json()
    assert body["season"] == kharif
    assert body["start_year"] == 2010
    assert body["end_year"] == 2014
    assert body["items"]


def test_state_detail_separates_units_and_includes_rainfall(client, filters):
    karnataka = _find(filters["states"], "Karnataka")
    response = client.get(f"{API}/analytics/regions/states/{karnataka['id']}")
    assert response.status_code == 200
    body = response.json()

    assert body["state_name"] == "Karnataka"
    assert body["field_crops"]["yield_unit"] == "Tonnes/Hectare"
    assert body["field_crops"]["production_unit"] == "Tonnes"
    # Karnataka is one of the coconut-producing states in the dataset.
    assert body["coconut"] is not None
    assert body["coconut"]["yield_unit"] == "Nuts/Hectare"
    assert body["coconut"]["production_unit"] == "Number of Nuts"
    assert body["coconut"]["total_production"] != body["field_crops"]["total_production"]

    assert body["coverage"]["first_year"] == 1997
    # Karnataka's last fully reported harvest year in the DES extract is 2014.
    assert body["coverage"]["last_year"] == 2014
    assert body["diversity"]["shannon_diversity_index"] > 0
    assert body["annual_trend"] and body["seasonal_breakdown"]
    assert body["top_crops"] and body["top_districts"]
    assert body["rainfall"]["geographic_resolution"].startswith("State level")
    assert body["rainfall"]["mean_annual_mm"] > 0
    assert "Sum(Production) / Sum(Cultivated Area)" in body["methodology"]["aggregate_yield_formula"]


def test_state_detail_unknown_state_returns_404(client):
    response = client.get(f"{API}/analytics/regions/states/999999")
    assert response.status_code == 404
    assert response.json()["error"]["code"] == "not_found"


def test_district_pagination_has_no_overlap(client):
    first = client.get(f"{API}/analytics/regions/districts", params={"page": 1, "page_size": 5})
    second = client.get(f"{API}/analytics/regions/districts", params={"page": 2, "page_size": 5})
    assert first.status_code == second.status_code == 200

    first_body, second_body = first.json(), second.json()
    assert first_body["pagination"]["total_records"] == 652
    assert first_body["pagination"]["total_pages"] == 131
    assert first_body["pagination"]["has_next"] is True
    assert first_body["pagination"]["has_previous"] is False
    assert second_body["pagination"]["has_previous"] is True
    assert len(first_body["items"]) == len(second_body["items"]) == 5

    first_ids = {item["district_id"] for item in first_body["items"]}
    second_ids = {item["district_id"] for item in second_body["items"]}
    assert first_ids.isdisjoint(second_ids)


def test_districts_support_state_and_crop_filters(client, filters):
    punjab = _find(filters["states"], "Punjab")
    rice = _find(filters["crops"], "Rice")

    response = client.get(
        f"{API}/analytics/regions/districts",
        params={"state_id": punjab["id"], "crop_id": rice["id"], "page_size": 10},
    )
    assert response.status_code == 200
    body = response.json()

    assert body["state_name"] == "Punjab"
    assert body["crop_name"] == "Rice"
    assert body["items"]
    assert all(item["state_id"] == punjab["id"] for item in body["items"])
    for item in body["items"]:
        assert item["aggregate_yield"] == pytest.approx(
            item["total_production"] / item["total_area"], abs=1e-4
        )


def test_districts_empty_result_is_a_valid_response(client):
    # Valid state and crop ids, but no shared records in the dataset.
    response = client.get(
        f"{API}/analytics/regions/districts",
        params={"state_id": 1, "crop_id": 1},
    )
    assert response.status_code == 200
    body = response.json()
    assert body["items"] == []
    assert body["pagination"]["total_records"] == 0
    assert body["pagination"]["total_pages"] == 0
    assert body["pagination"]["has_next"] is False


def test_diversity_index_is_ranked_and_bounded(client):
    response = client.get(f"{API}/analytics/regions/diversity")
    assert response.status_code == 200
    body = response.json()

    items = body["items"]
    assert len(items) == 33
    indices = [item["shannon_diversity_index"] for item in items]
    assert indices == sorted(indices, reverse=True)
    for item in items:
        # Source metrics are rounded to 2 decimals, so allow rounding tolerance.
        assert item["effective_crops_count"] == pytest.approx(
            pow(2.718281828459045, item["shannon_diversity_index"]), rel=1e-2
        )
    karnataka = next(item for item in items if item["state_name"] == "Karnataka")
    assert karnataka["shannon_diversity_index"] > 2.5
    assert "Shannon" in body["methodology"]


# ---------------------------------------------------------------------------
# Rainfall analytics
# ---------------------------------------------------------------------------

def test_rainfall_trends_cover_full_history(client):
    response = client.get(f"{API}/analytics/rainfall/trends")
    assert response.status_code == 200
    body = response.json()

    points = body["points"]
    assert body["scope"] == "national"
    assert points[0]["year"] == 1901
    assert points[-1]["year"] == 2015
    assert len(points) == 115
    assert body["summary"]["total_years"] == 115
    assert body["summary"]["drought_years_count"] + body["summary"]["excess_years_count"] > 0
    assert "unweighted mean" in body["lpa_basis"]
    assert "district-level rainfall measurements" in body["geographic_resolution"]
    for point in points:
        assert point["annual_rainfall_mm"] > 0
        assert point["rainfall_category"] in {"Normal", "Drought / Deficit", "Excess / Flood"}


def test_rainfall_trends_state_scope(client, filters):
    kerala = _find(filters["states"], "Kerala")
    response = client.get(
        f"{API}/analytics/rainfall/trends",
        params={"state_id": kerala["id"], "start_year": 1997, "end_year": 2015},
    )
    assert response.status_code == 200
    body = response.json()

    assert body["scope"] == "state"
    assert body["state_name"] == "Kerala"
    assert len(body["points"]) == 19
    assert body["summary"]["lpa_mm"] == pytest.approx(
        sum(point["annual_rainfall_mm"] for point in body["points"]) / 19, abs=0.01
    )


def test_rainfall_regions_cover_all_states(client):
    response = client.get(f"{API}/analytics/rainfall/regions")
    assert response.status_code == 200
    body = response.json()

    items = body["items"]
    assert len(items) == 33
    values = [item["avg_annual_rainfall_mm"] for item in items]
    assert values == sorted(values, reverse=True)
    assert "does not contain district-level rainfall measurements" in body["geographic_resolution"]
    for item in items:
        assert item["years_recorded"] > 0
        # Mapped state series start at different years depending on the subdivision
        # record, but can never fall outside the IMD 1901-2015 archive.
        assert 1901 <= item["first_year"] <= item["last_year"] <= 2015
        assert item["years_recorded"] <= item["last_year"] - item["first_year"] + 1


@pytest.mark.parametrize("scope", ["seasonal", "crop", "state", "all"])
def test_rainfall_correlations_include_caveats(client, scope):
    response = client.get(f"{API}/analytics/rainfall/correlations", params={"scope": scope})
    assert response.status_code == 200
    body = response.json()

    assert body["scope"] == scope
    assert body["analysis_window"].startswith("1997-2014")
    assert body["excluded_partial_years"] == [2015]
    assert any("causation" in caveat.lower() for caveat in body["caveats"])
    assert any("Irrigation" in caveat for caveat in body["caveats"])

    if scope in ("seasonal", "all"):
        assert body["seasonal"]
        for item in body["seasonal"]:
            assert -1 <= item["pearson_r"] <= 1
    if scope in ("crop", "all"):
        assert body["crop"]
        for item in body["crop"]:
            assert -1 <= item["yield_pearson_r"] <= 1
    if scope in ("state", "all"):
        assert body["state"]
        for item in body["state"]:
            assert item["years_analyzed"] > 0


def test_correlations_reject_unknown_crops(client):
    response = client.get(
        f"{API}/analytics/rainfall/correlations", params={"scope": "crop", "crops": "NotACrop"}
    )
    assert response.status_code == 400
    error = response.json()["error"]
    assert error["code"] == "invalid_filter"
    assert error["details"] == ["NotACrop"]


# ---------------------------------------------------------------------------
# Records explorer and metadata
# ---------------------------------------------------------------------------

def test_records_pagination_and_sorting(client):
    response = client.get(
        f"{API}/agriculture/records",
        params={"sort_by": "production", "sort_order": "desc", "page": 1, "page_size": 25},
    )
    assert response.status_code == 200
    body = response.json()

    pagination = body["pagination"]
    assert pagination["page"] == 1
    assert pagination["page_size"] == 25
    assert pagination["total_records"] == 242296
    assert pagination["total_pages"] == 9692
    assert len(body["items"]) == 25
    productions = [item["production"] for item in body["items"]]
    assert productions == sorted(productions, reverse=True)

    item = body["items"][0]
    # Stored yields carry 4 decimal places.
    assert item["yield_amount"] == pytest.approx(item["production"] / item["area"], abs=1e-3)
    assert item["area_unit"] == "Hectares"


def test_records_filters_are_applied_and_echoed(client, filters):
    punjab = _find(filters["states"], "Punjab")
    rice = _find(filters["crops"], "Rice")

    response = client.get(
        f"{API}/agriculture/records",
        params={
            "state_id": punjab["id"],
            "crop_id": rice["id"],
            "season": "Kharif",
            "start_year": 2010,
            "end_year": 2012,
            "page_size": 10,
        },
    )
    assert response.status_code == 200
    body = response.json()

    assert body["items"]
    for item in body["items"]:
        assert item["state_id"] == punjab["id"]
        assert item["state_name"] == "Punjab"
        assert item["crop_id"] == rice["id"]
        assert item["season"] == "Kharif"
        assert 2010 <= item["year"] <= 2012
    assert body["filters"]["start_year"] == 2010
    assert body["filters"]["end_year"] == 2012


def test_records_empty_result(client):
    response = client.get(f"{API}/agriculture/records", params={"year": 1901})
    assert response.status_code == 200
    body = response.json()
    assert body["items"] == []
    assert body["pagination"]["total_records"] == 0


def test_metadata_filters_are_dependent(client):
    body = client.get(f"{API}/metadata/filters").json()
    assert len(body["states"]) == 33
    assert len(body["districts"]) == 652
    assert len(body["crops"]) == 124
    assert body["seasons"] == ["Autumn", "Kharif", "Rabi", "Summer", "Whole Year", "Winter"]
    assert body["years"]["min"] == 1997 and body["years"]["max"] == 2015
    assert body["rainfall_years"]["min"] == 1901 and body["rainfall_years"]["max"] == 2015
    assert "Tonnes/Hectare" in body["units"]["yield_units"]
    assert "Nuts/Hectare" in body["units"]["yield_units"]

    punjab = _find(body["states"], "Punjab")
    narrowed = client.get(f"{API}/metadata/filters", params={"state_id": punjab["id"]}).json()
    assert narrowed["districts"]
    assert all(d["state_id"] == punjab["id"] for d in narrowed["districts"])
    assert len(narrowed["districts"]) < len(body["districts"])


def test_metadata_unknown_state_returns_404(client):
    response = client.get(f"{API}/metadata/filters", params={"state_id": 999999})
    assert response.status_code == 404


# ---------------------------------------------------------------------------
# Validation failures
# ---------------------------------------------------------------------------

@pytest.mark.parametrize(
    "path,params",
    [
        (f"{API}/analytics/crops/rankings", {"metric": "bogus"}),
        (f"{API}/analytics/regions/states", {"sort_by": "bogus"}),
        (f"{API}/analytics/regions/districts", {"sort_order": "sideways"}),
        (f"{API}/analytics/rainfall/correlations", {"scope": "bogus"}),
        (f"{API}/agriculture/records", {"page": 0}),
        (f"{API}/agriculture/records", {"page_size": 500}),
        (f"{API}/agriculture/records", {"year": 1800}),
        (f"{API}/analytics/trends/annual", {"crop_id": 0}),
    ],
)
def test_invalid_query_parameters_return_422(client, path, params):
    response = client.get(path, params=params)
    assert response.status_code == 422
    error = response.json()["error"]
    assert error["code"] == "validation_error"
    assert error["details"]


def test_invalid_year_range_returns_400(client):
    response = client.get(
        f"{API}/analytics/trends/annual", params={"start_year": 2010, "end_year": 2000}
    )
    assert response.status_code == 400
    assert response.json()["error"]["code"] == "invalid_filter"


def test_conflicting_year_filters_return_400(client):
    response = client.get(
        f"{API}/agriculture/records", params={"year": 2000, "start_year": 1999}
    )
    assert response.status_code == 400
    assert response.json()["error"]["code"] == "invalid_filter"


def test_unknown_entities_return_404(client):
    assert client.get(f"{API}/agriculture/records", params={"state_id": 999999}).status_code == 404
    assert client.get(f"{API}/agriculture/records", params={"crop_id": 999999}).status_code == 404
    assert client.get(f"{API}/analytics/regions/districts", params={"state_id": 999999}).status_code == 404
    assert client.get(f"{API}/analytics/rainfall/trends", params={"state_id": 999999}).status_code == 404


def test_unknown_route_uses_error_envelope(client):
    response = client.get(f"{API}/does-not-exist")
    assert response.status_code == 404
    assert response.json()["error"]["code"] == "not_found"


# ---------------------------------------------------------------------------
# Database failure handling
# ---------------------------------------------------------------------------

class BrokenSession:
    """Session stand-in whose every database operation fails at the driver level."""

    def _fail(self):
        raise OperationalError("SELECT 1", {}, Exception("connection refused"))

    def get_bind(self):
        self._fail()

    def execute(self, *args, **kwargs):
        self._fail()

    def get(self, *args, **kwargs):
        self._fail()

    def close(self):
        return None


def test_database_failure_returns_503_without_leaking_details(client):
    def broken_db():
        yield BrokenSession()

    app.dependency_overrides[get_db] = broken_db
    try:
        response = client.get(f"{API}/agriculture/records", params={"page_size": 5})
        assert response.status_code == 503
        error = response.json()["error"]
        assert error["code"] == "database_unavailable"
        assert "connection refused" not in error["message"].lower()
        assert "SELECT" not in error["message"]

        analytics_response = client.get(f"{API}/analytics/overview")
        assert analytics_response.status_code == 503
        assert analytics_response.json()["error"]["code"] == "database_unavailable"
    finally:
        app.dependency_overrides.pop(get_db, None)
