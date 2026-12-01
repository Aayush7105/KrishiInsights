"""
Regression tests for the December 2026 data-correctness fixes:

- fibre crops reported by DES in bales are converted to tonnes during preprocessing;
- DES summary crops (Total foodgrain, Pulses total, Oilseeds total) never enter
  cross-crop totals but stay queryable on their own;
- partial reporting years (2015) are left out of trend statistics;
- crop, diversity and correlation items carry state and district ids.
"""

import importlib.util
import os
import statistics
import sys

import pandas as pd
import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, text

backend_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
if backend_dir not in sys.path:
    sys.path.insert(0, backend_dir)

from app.core.config import root_dir, settings
from app.main import app

if root_dir not in sys.path:
    sys.path.insert(0, root_dir)

from ml.src.analytics import data_scope

API = settings.API_PREFIX + "/v1"
AGGREGATE_CROPS = {"Total foodgrain", "Pulses total", "Oilseeds total"}

# National lint/fibre yields in tonnes per hectare. DES reports Indian cotton lint at
# roughly 0.2-0.6 t/ha over 1997-2014 and jute at roughly 2-2.5 t/ha; the bounds are
# wide enough for state coverage gaps but exclude the unconverted bale figures
# (cotton about 1-2.8, jute 10-15, mesta 5.6-10.8 "t/ha").
PLAUSIBLE_FIBRE_YIELD_T_HA = {
    "Cotton(lint)": (0.15, 0.7),
    "Jute": (1.5, 3.0),
    "Mesta": (0.8, 2.0),
    "Jute & mesta": (1.0, 2.0),
    "Sannhamp": (0.1, 1.0),
}


def _engine():
    try:
        engine = create_engine(settings.DATABASE_URL, connect_args={"connect_timeout": 3})
        with engine.connect() as connection:
            connection.execute(text("SELECT 1"))
        return engine
    except Exception:
        return None


ENGINE = _engine()
requires_db = pytest.mark.skipif(
    ENGINE is None,
    reason="PostgreSQL is not reachable; these regression tests require the ingested database.",
)


@pytest.fixture(scope="module")
def client():
    with TestClient(app) as test_client:
        yield test_client


@pytest.fixture(scope="module")
def filters(client):
    return client.get(f"{API}/metadata/filters").json()


def _crop_id(filters, name):
    return next(crop["id"] for crop in filters["crops"] if crop["name"] == name)


# ---------------------------------------------------------------------------
# 1. Fibre crops: bales converted to tonnes
# ---------------------------------------------------------------------------

def _load_preprocess_module():
    path = os.path.join(root_dir, "scripts", "preprocess_data.py")
    spec = importlib.util.spec_from_file_location("preprocess_data", path)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


def test_preprocessing_converts_bales_to_tonnes(tmp_path):
    preprocess = _load_preprocess_module()
    raw = pd.DataFrame({
        "State_Name": ["Gujarat", "West Bengal", "Odisha", "Punjab"],
        "District_Name": ["AMRELI", "NADIA", "PURI", "LUDHIANA"],
        "Crop_Year": [2010, 2010, 2010, 2010],
        "Season": ["Kharif     ", "Kharif     ", "Kharif     ", "Rabi       "],
        "Crop": ["Cotton(lint)", "Jute", "Sannhamp", "Wheat"],
        "Area": [1000.0, 1000.0, 100.0, 1000.0],
        "Production": [2500.0, 13000.0, 150.0, 4500.0],
    })
    raw_path = tmp_path / "crop_production.csv"
    raw.to_csv(raw_path, index=False)

    clean = preprocess.clean_crop_data(str(raw_path)).set_index("Crop")

    assert clean.loc["Cotton(lint)", "Production"] == pytest.approx(2500 * 0.170)
    assert clean.loc["Cotton(lint)", "Yield"] == pytest.approx(0.425)
    assert clean.loc["Cotton(lint)", "Source_Production_Unit"] == "Bales of 170 kg"
    assert clean.loc["Jute", "Production"] == pytest.approx(13000 * 0.180)
    assert clean.loc["Jute", "Source_Production_Unit"] == "Bales of 180 kg"
    assert clean.loc["Sannhamp", "Yield"] == pytest.approx(0.27)
    assert clean.loc["Wheat", "Production"] == 4500.0
    assert clean.loc["Wheat", "Source_Production_Unit"] == "Tonnes"
    assert (clean["Production_Unit"] == "Tonnes").all()


@requires_db
@pytest.mark.parametrize("crop_name", sorted(PLAUSIBLE_FIBRE_YIELD_T_HA))
def test_converted_fibre_yields_are_plausible(client, filters, crop_name):
    body = client.get(f"{API}/analytics/crops/{_crop_id(filters, crop_name)}/performance").json()
    assert body["production_unit"] == "Tonnes"
    assert body["yield_unit"] == "Tonnes/Hectare"

    complete = [point for point in body["annual_trend"] if not point["is_partial_year"]]
    national_yield = sum(p["production"] for p in complete) / sum(p["area"] for p in complete)
    low, high = PLAUSIBLE_FIBRE_YIELD_T_HA[crop_name]
    assert low <= national_yield <= high


@requires_db
def test_cotton_2010_is_in_tonnes_of_lint(client, filters):
    body = client.get(f"{API}/analytics/crops/{_crop_id(filters, 'Cotton(lint)')}/performance").json()
    point_2010 = next(point for point in body["annual_trend"] if point["year"] == 2010)
    # 273 lakh bales of 170 kg are 4.64 Mt of lint (official 2010-11: 330 lakh bales, 5.6 Mt).
    assert point_2010["production"] == pytest.approx(27_317_346 * 0.170, rel=1e-6)


# ---------------------------------------------------------------------------
# 2. DES summary crops are excluded from every cross-crop aggregate
# ---------------------------------------------------------------------------

def _non_aggregate_field_totals(where: str = "", params=None):
    with ENGINE.connect() as connection:
        return connection.execute(text(f"""
            SELECT SUM(a.production), SUM(a.area), COUNT(*)
            FROM agricultural_records a JOIN crops c ON c.id = a.crop_id
            WHERE a.yield_unit = 'Tonnes/Hectare' AND NOT c.is_aggregate {where}
        """), params or {}).one()


@requires_db
def test_aggregate_crops_are_flagged(filters):
    flagged = {crop["name"] for crop in filters["crops"] if crop["is_aggregate"]}
    assert flagged == AGGREGATE_CROPS


@requires_db
def test_national_total_is_the_sum_over_individual_crops(client):
    production, area, count = _non_aggregate_field_totals()
    field = client.get(f"{API}/analytics/overview").json()["field_crops"]
    assert field["total_production"] == pytest.approx(production, rel=1e-9)
    assert field["total_area"] == pytest.approx(area, rel=1e-9)
    assert field["record_count"] == count

    states = client.get(f"{API}/analytics/regions/states").json()
    assert states["total_production"] == pytest.approx(production, rel=1e-6)

    seasons = client.get(f"{API}/analytics/seasons").json()
    assert seasons["total_production"] == pytest.approx(production, rel=1e-6)

    trend = client.get(f"{API}/analytics/trends/annual").json()
    assert sum(point["production"] for point in trend["points"]) == pytest.approx(production, rel=1e-6)


@requires_db
def test_state_detail_and_districts_exclude_aggregate_crops(client, filters):
    uttar_pradesh = next(state for state in filters["states"] if state["name"] == "Uttar Pradesh")
    production, _, _ = _non_aggregate_field_totals("AND a.state_id = :state_id", {"state_id": uttar_pradesh["id"]})

    detail = client.get(f"{API}/analytics/regions/states/{uttar_pradesh['id']}").json()
    assert detail["field_crops"]["total_production"] == pytest.approx(production, rel=1e-9)
    assert not {crop["crop_name"] for crop in detail["top_crops"]} & AGGREGATE_CROPS

    districts = client.get(
        f"{API}/analytics/regions/districts",
        params={"state_id": uttar_pradesh["id"], "page_size": 100},
    ).json()
    assert districts["pagination"]["total_pages"] == 1
    assert sum(item["total_production"] for item in districts["items"]) == pytest.approx(production, rel=1e-6)


@requires_db
@pytest.mark.parametrize("metric", ["production", "area", "yield"])
def test_crop_rankings_never_list_aggregate_crops(client, metric):
    params = {"metric": metric, "limit": 100, "min_observations": 1}
    body = client.get(f"{API}/analytics/crops/rankings", params=params).json()
    assert not {item["crop_name"] for item in body["items"]} & AGGREGATE_CROPS

    for category in ("Total Foodgrain", "Pulse Total", "Oilseed Total"):
        body = client.get(f"{API}/analytics/crops/rankings", params={**params, "crop_category": category}).json()
        assert body["items"] == []


@requires_db
def test_aggregate_crops_remain_queryable_on_their_own(client, filters):
    crop_id = _crop_id(filters, "Total foodgrain")
    performance = client.get(f"{API}/analytics/crops/{crop_id}/performance")
    assert performance.status_code == 200
    assert performance.json()["annual_trend"]

    records = client.get(f"{API}/agriculture/records", params={"crop_id": crop_id}).json()
    assert records["pagination"]["total_records"] > 0


# ---------------------------------------------------------------------------
# 3. Partial reporting years are left out of trend statistics
# ---------------------------------------------------------------------------

def test_partial_years_are_derived_from_record_counts(monkeypatch):
    counts = pd.DataFrame({"year": [2012, 2013, 2014, 2015], "record_count": [13000, 13400, 10800, 561]})
    monkeypatch.setattr(data_scope, "run_query", lambda *args, **kwargs: counts)
    coverage = data_scope.get_year_coverage()
    assert coverage.partial_years == [2015]
    assert coverage.complete_years == [2012, 2013, 2014]


@requires_db
def test_crop_cv_and_extreme_years_ignore_partial_years(client, filters):
    body = client.get(f"{API}/analytics/crops/{_crop_id(filters, 'Rice')}/performance").json()
    assert body["partial_years"] == [2015]

    complete = [point for point in body["annual_trend"] if not point["is_partial_year"]]
    production = [point["production"] for point in complete]
    summary = body["summary"]

    assert summary["min_production_year"] != 2015
    assert summary["min_production"] == pytest.approx(min(production))
    assert summary["max_production"] == pytest.approx(max(production))
    expected_cv = statistics.stdev(production) / statistics.mean(production) * 100
    assert summary["production_cv_pct"] == pytest.approx(expected_cv, abs=0.01)


@requires_db
def test_trend_changes_are_null_for_partial_years(client):
    points = client.get(f"{API}/analytics/trends/annual").json()["points"]
    partial = [point for point in points if point["is_partial_year"]]
    assert [point["year"] for point in partial] == [2015]
    for field in (
        "production_yoy_pct", "area_yoy_pct", "yield_yoy_pct",
        "production_index_base", "area_index_base", "yield_index_base",
    ):
        assert partial[0][field] is None


@requires_db
def test_correlations_stop_at_the_last_complete_year(client):
    body = client.get(f"{API}/analytics/rainfall/correlations", params={"scope": "state"}).json()
    assert body["excluded_partial_years"] == [2015]
    assert body["analysis_window"].startswith("1997-2014")
    # Rice records span 1997-2015; only the 18 complete years can be paired.
    assert all(item["years_analyzed"] <= 18 for item in body["state"])


# ---------------------------------------------------------------------------
# 4. State and district ids on crop, diversity and correlation items
# ---------------------------------------------------------------------------

@requires_db
def test_crop_performance_items_carry_ids(client, filters):
    state_names = {state["id"]: state["name"] for state in filters["states"]}
    districts = {district["id"]: district for district in filters["districts"]}

    body = client.get(f"{API}/analytics/crops/{_crop_id(filters, 'Wheat')}/performance").json()
    assert body["top_states"] and body["top_districts"]
    for item in body["top_states"]:
        assert state_names[item["state_id"]] == item["state_name"]
    for item in body["top_districts"]:
        assert state_names[item["state_id"]] == item["state_name"]
        district = districts[item["district_id"]]
        assert district["state_id"] == item["state_id"]
        assert district["name"] == item["district_name"]


@requires_db
def test_diversity_and_correlation_items_carry_state_ids(client, filters):
    state_names = {state["id"]: state["name"] for state in filters["states"]}

    diversity = client.get(f"{API}/analytics/regions/diversity").json()["items"]
    assert diversity
    for item in diversity:
        assert state_names[item["state_id"]] == item["state_name"]

    correlations = client.get(f"{API}/analytics/rainfall/correlations", params={"scope": "state"}).json()["state"]
    assert correlations
    for item in correlations:
        assert state_names[item["state_id"]] == item["state_name"]
