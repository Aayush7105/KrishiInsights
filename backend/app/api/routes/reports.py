"""Downloadable reports: summary PDF and full records CSV."""

from typing import Literal, Optional

from fastapi import APIRouter, Query
from fastapi.responses import Response, StreamingResponse

from app.api.deps import DbSession
from app.services import report_service
from app.services.report_service import ReportFilters

# Kept out of the OpenAPI schema: the frontend's generated client types expect JSON 200 responses.
router = APIRouter(tags=["Reports"], include_in_schema=False)


def _attachment(filename: str) -> dict:
    return {"Content-Disposition": f'attachment; filename="{filename}"', "Cache-Control": "no-store"}


@router.get(
    "/reports/summary.pdf",
    response_class=Response,
    summary="Filtered agricultural summary report (PDF)",
)
def get_summary_pdf(
    db: DbSession,
    state_id: Optional[int] = Query(None, ge=1),
    crop_id: Optional[int] = Query(None, ge=1),
    season: Optional[str] = Query(None, min_length=1, max_length=30),
    start_year: Optional[int] = Query(None, ge=1901, le=2100, description="Inclusive start year."),
    end_year: Optional[int] = Query(None, ge=1901, le=2100, description="Inclusive end year."),
) -> Response:
    """A4 report: filters, coverage, totals, annual trend chart, rankings, rainfall profile and method notes."""
    filters = ReportFilters(
        state_id=state_id, crop_id=crop_id, season=season, start_year=start_year, end_year=end_year,
    )
    content = report_service.build_summary_pdf(db, filters)
    filename = report_service.report_filename(db, "summary", filters, "pdf")
    return Response(content=content, media_type="application/pdf", headers=_attachment(filename))


@router.get(
    "/reports/records.csv",
    response_class=StreamingResponse,
    summary="Every agricultural record matching the explorer filters (CSV)",
)
def get_records_csv(
    db: DbSession,
    state_id: Optional[int] = Query(None, ge=1),
    district_id: Optional[int] = Query(None, ge=1),
    crop_id: Optional[int] = Query(None, ge=1),
    season: Optional[str] = Query(None, min_length=1, max_length=30),
    year: Optional[int] = Query(None, ge=1901, le=2100, description="Exact harvest year."),
    start_year: Optional[int] = Query(None, ge=1901, le=2100, description="Inclusive start year."),
    end_year: Optional[int] = Query(None, ge=1901, le=2100, description="Inclusive end year."),
    sort_by: Literal[
        "year", "production", "area", "yield", "crop_name", "state_name", "district_name"
    ] = Query("year"),
    sort_order: Literal["asc", "desc"] = Query("desc"),
) -> StreamingResponse:
    """Same filters and ordering as /agriculture/records, without pagination; unit columns on every row."""
    filters = ReportFilters(
        state_id=state_id, district_id=district_id, crop_id=crop_id, season=season,
        year=year, start_year=start_year, end_year=end_year,
    )
    total = report_service.validate_records_query(db, filters, sort_by, sort_order)
    filename = report_service.report_filename(db, "records", filters, "csv")
    return StreamingResponse(
        report_service.stream_records_csv(filters, sort_by, sort_order, total),
        media_type="text/csv; charset=utf-8",
        headers={**_attachment(filename), "X-Total-Records": str(total)},
    )

