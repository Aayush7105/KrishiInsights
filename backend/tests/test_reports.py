"""Stage 11 report endpoints: summary PDF and records CSV."""

import csv
import io
import os
import re
import sys

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, text

backend_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
if backend_dir not in sys.path:
    sys.path.insert(0, backend_dir)

from app.core.config import settings
from app.main import app
from app.services.report_service import CSV_COLUMNS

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


pytestmark = pytest.mark.skipif(
    not _database_available(),
    reason="PostgreSQL is not reachable; report tests require the ingested database.",
)


@pytest.fixture(scope="module")
def client():
    with TestClient(app) as test_client:
        yield test_client


@pytest.fixture(scope="module")
def ids(client):
    filters = client.get(f"{API}/metadata/filters").json()
    by_name = lambda items, name: next(item["id"] for item in items if item["name"] == name)  # noqa: E731
    return {
        "punjab": by_name(filters["states"], "Punjab"),
        "rice": by_name(filters["crops"], "Rice"),
        "cotton": by_name(filters["crops"], "Cotton(lint)"),
    }


def _page_count(content: bytes) -> int:
    return len(re.findall(rb"/Type\s*/Page[^s]", content))


def test_national_summary_pdf(client):
    response = client.get(f"{API}/reports/summary.pdf")
    assert response.status_code == 200
    assert response.headers["content-type"] == "application/pdf"
    assert response.content.startswith(b"%PDF")
    assert _page_count(response.content) > 1
    assert 'filename="krishiinsights_summary_' in response.headers["content-disposition"]


def test_filtered_summary_pdf(client, ids):
    response = client.get(
        f"{API}/reports/summary.pdf",
        params={"state_id": ids["punjab"], "crop_id": ids["rice"], "season": "Kharif",
                "start_year": 2000, "end_year": 2014},
    )
    assert response.status_code == 200
    assert response.content.startswith(b"%PDF")
    assert "punjab_rice_kharif_2000-2014" in response.headers["content-disposition"]


def test_summary_pdf_with_no_matching_records(client, ids):
    response = client.get(f"{API}/reports/summary.pdf", params={"crop_id": ids["rice"], "season": "No such season"})
    assert response.status_code == 200
    assert response.content.startswith(b"%PDF")


@pytest.mark.parametrize(
    ("params", "status", "code"),
    [
        ({"state_id": 999_999}, 404, "not_found"),
        ({"crop_id": 999_999}, 404, "not_found"),
        ({"start_year": 2012, "end_year": 2001}, 400, "invalid_filter"),
        ({"start_year": "abc"}, 422, "validation_error"),
    ],
)
def test_summary_pdf_rejects_invalid_filters(client, params, status, code):
    response = client.get(f"{API}/reports/summary.pdf", params=params)
    assert response.status_code == status
    assert response.json()["error"]["code"] == code


def test_records_csv_matches_explorer_total(client, ids):
    params = {"state_id": ids["punjab"], "crop_id": ids["rice"], "start_year": 2008, "end_year": 2014}
    explorer = client.get(f"{API}/agriculture/records", params={**params, "page_size": 1}).json()
    response = client.get(f"{API}/reports/records.csv", params=params)

    assert response.status_code == 200
    assert response.headers["content-type"].startswith("text/csv")
    assert "krishiinsights_records_punjab_rice_2008-2014_" in response.headers["content-disposition"]
    rows = list(csv.reader(io.StringIO(response.content.decode("utf-8-sig"))))
    assert rows[0] == CSV_COLUMNS
    assert len(rows) - 1 == explorer["pagination"]["total_records"]
    assert int(response.headers["x-total-records"]) == explorer["pagination"]["total_records"]


def test_records_csv_follows_explorer_sort(client, ids):
    params = {"state_id": ids["punjab"], "crop_id": ids["rice"], "year": 2010,
              "sort_by": "production", "sort_order": "asc"}
    explorer = client.get(f"{API}/agriculture/records", params={**params, "page_size": 200}).json()
    rows = list(csv.DictReader(io.StringIO(client.get(f"{API}/reports/records.csv", params=params).content.decode("utf-8-sig"))))
    assert [int(row["record_id"]) for row in rows] == [item["id"] for item in explorer["items"]]


def test_records_csv_keeps_published_bale_unit(client, ids):
    response = client.get(f"{API}/reports/records.csv", params={"crop_id": ids["cotton"], "year": 2010})
    rows = list(csv.DictReader(io.StringIO(response.content.decode("utf-8-sig"))))
    assert rows
    assert {row["source_production_unit"] for row in rows} == {"Bales of 170 kg"}
    assert {row["production_unit"] for row in rows} == {"Tonnes"}


@pytest.mark.parametrize(
    ("params", "status"),
    [({"district_id": 999_999}, 404), ({"year": 2001, "start_year": 2000}, 400), ({"sort_by": "bogus"}, 422)],
)
def test_records_csv_rejects_invalid_filters(client, params, status):
    assert client.get(f"{API}/reports/records.csv", params=params).status_code == status

