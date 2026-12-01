"""
Regression tests for divisions whose denominator can be zero or undefined for a
filtered subset (shares, coefficients of variation, correlations). Undefined
values must be returned as null or omitted, never raised as a 500 and never
replaced with a fabricated 0.
"""

import math
import os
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

from ml.src.analytics import correlation_analysis, rainfall_analysis

API = settings.API_PREFIX + "/v1"
pytestmark = pytest.mark.filterwarnings("ignore::scipy.stats.ConstantInputWarning")


def _crop_ids():
    """Returns (all crop ids, ids of crops whose national production sums to 0), or None."""
    try:
        engine = create_engine(settings.DATABASE_URL, connect_args={"connect_timeout": 3})
        with engine.connect() as connection:
            all_ids = connection.execute(text("SELECT id FROM crops ORDER BY id")).scalars().all()
            zero_ids = connection.execute(text(
                "SELECT crop_id FROM agricultural_records GROUP BY crop_id "
                "HAVING SUM(production) = 0 ORDER BY crop_id"
            )).scalars().all()
        engine.dispose()
        return list(all_ids), list(zero_ids)
    except Exception:
        return None


CROP_IDS = _crop_ids()
requires_db = pytest.mark.skipif(
    CROP_IDS is None,
    reason="PostgreSQL is not reachable; these regression tests require the ingested database.",
)


@pytest.fixture(scope="module")
def client():
    with TestClient(app) as test_client:
        yield test_client


@requires_db
def test_crop_performance_succeeds_for_every_crop(client):
    all_ids, _ = CROP_IDS
    failures = {}
    for crop_id in all_ids:
        response = client.get(f"{API}/analytics/crops/{crop_id}/performance", params={"top_limit": 20})
        if response.status_code != 200:
            failures[crop_id] = response.status_code
    assert failures == {}


@requires_db
def test_zero_production_crops_report_null_share_and_cv(client):
    _, zero_ids = CROP_IDS
    assert zero_ids, "expected the ingested data to contain crops with zero total production"
    for crop_id in zero_ids:
        response = client.get(f"{API}/analytics/crops/{crop_id}/performance", params={"top_limit": 20})
        assert response.status_code == 200, crop_id
        body = response.json()
        assert body["summary"]["mean_annual_production"] == 0
        assert body["summary"]["production_cv_pct"] is None
        assert body["top_states"]
        assert all(state["national_share_pct"] is None for state in body["top_states"])


@requires_db
def test_producing_crop_shares_are_still_computed(client):
    all_ids, zero_ids = CROP_IDS
    crop_id = next(crop_id for crop_id in all_ids if crop_id not in zero_ids)
    response = client.get(f"{API}/analytics/crops/{crop_id}/performance", params={"top_limit": 20})
    assert response.status_code == 200
    shares = [state["national_share_pct"] for state in response.json()["top_states"]]
    assert shares and all(share is not None for share in shares)
    assert sum(shares) <= 100.01


@requires_db
@pytest.mark.parametrize("scope", ["crop", "state"])
def test_correlations_for_crops_with_insufficient_data_return_empty_lists(client, scope):
    _, zero_ids = CROP_IDS
    names = client.get(f"{API}/metadata/filters").json()["crops"]
    zero_crop = next(crop for crop in names if crop["id"] == zero_ids[0])
    params = {"scope": scope}
    if scope == "crop":
        params["crops"] = zero_crop["name"]
    else:
        params["crop_id"] = zero_crop["id"]
    response = client.get(f"{API}/analytics/rainfall/correlations", params=params)
    assert response.status_code == 200
    assert response.json()[scope] == []


def _constant_yield_frame(rows, **extra):
    frame = pd.DataFrame({
        "state_id": [17] * rows,
        "state_name": ["Kerala"] * rows,
        "year": list(range(1997, 1997 + rows)),
        "production": [0.0] * rows,
        "area": [20000.0] * rows,
        "aggregate_yield": [0.0] * rows,
        "monsoon_rainfall_mm": [1500.0 + 10 * i for i in range(rows)],
    })
    for column, value in extra.items():
        frame[column] = value
    return frame


def test_state_sensitivity_omits_zero_variance_correlations(monkeypatch):
    monkeypatch.setattr(correlation_analysis, "run_query", lambda *args, **kwargs: _constant_yield_frame(15))
    df = correlation_analysis.calculate_state_level_rainfall_sensitivity("Apple")
    assert df.empty
    assert "yield_pearson_r" in df.columns


def test_crop_correlations_omit_zero_variance_correlations(monkeypatch):
    frame = _constant_yield_frame(
        25,
        crop_name="Apple",
        crop_category="Fruit",
        season="Whole Year",
        annual_rainfall_mm=2000.0,
        rabi_rainfall_mm=300.0,
    )
    monkeypatch.setattr(correlation_analysis, "run_query", lambda *args, **kwargs: frame)
    df = correlation_analysis.calculate_crop_rainfall_correlations(["Apple"])
    assert df.empty
    assert "yield_pearson_r" in df.columns


def test_seasonal_correlations_omit_zero_variance_pairs(monkeypatch):
    frame = _constant_yield_frame(
        15,
        season="Kharif",
        annual_rainfall_mm=2000.0,
        rabi_rainfall_mm=300.0,
        pre_monsoon_rainfall_mm=200.0,
    )
    monkeypatch.setattr(correlation_analysis, "run_query", lambda *args, **kwargs: frame)
    df = correlation_analysis.calculate_seasonal_correlations()
    assert df.empty
    assert "pearson_r" in df.columns


def test_state_rainfall_cv_is_null_when_mean_is_zero(monkeypatch):
    frame = pd.DataFrame({
        "year": [2000, 2001, 2002],
        "annual_rainfall_mm": [0.0, 0.0, 0.0],
        "monsoon_rainfall_mm": [0.0, 0.0, 0.0],
        "rabi_rainfall_mm": [0.0, 0.0, 0.0],
        "pre_monsoon_rainfall_mm": [0.0, 0.0, 0.0],
        "source_id": ["IMD"] * 3,
    })
    monkeypatch.setattr(rainfall_analysis, "run_query", lambda *args, **kwargs: frame)
    profile = rainfall_analysis.get_state_rainfall_profile("Nowhere")
    assert profile["cv_pct"] is None
    assert not math.isnan(profile["mean_annual_mm"])
