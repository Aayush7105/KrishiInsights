"""Agricultural data explorer routes."""

from typing import Literal, Optional

from fastapi import APIRouter, Query

from app.api.deps import DbSession
from app.schemas.records import AgriculturalRecordsResponse
from app.services import records_service

router = APIRouter(tags=["Agriculture"])


@router.get(
    "/agriculture/records",
    response_model=AgriculturalRecordsResponse,
    summary="Paginated, filterable agricultural records",
)
def get_records(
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
    page: int = Query(1, ge=1),
    page_size: int = Query(50, ge=1, le=200),
) -> AgriculturalRecordsResponse:
    """Explore individual historical records with dependent filters and pagination."""
    return records_service.get_records(
        db,
        state_id=state_id,
        district_id=district_id,
        crop_id=crop_id,
        season=season,
        year=year,
        start_year=start_year,
        end_year=end_year,
        sort_by=sort_by,
        sort_order=sort_order,
        page=page,
        page_size=page_size,
    )
