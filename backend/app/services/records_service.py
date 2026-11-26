"""Data-access service for the paginated agricultural records explorer."""

from typing import Dict, List, Optional

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.core.errors import InvalidFilterError, NotFoundError
from app.models.agriculture import AgriculturalRecord, Crop, District, State
from app.schemas.common import AppliedFilters, PaginationMeta
from app.schemas.records import AgriculturalRecordItem, AgriculturalRecordsResponse
from app.utils.serialization import to_native

RECORD_SORT_COLUMNS = {
    "year": AgriculturalRecord.year,
    "production": AgriculturalRecord.production,
    "area": AgriculturalRecord.area,
    "yield": AgriculturalRecord.yield_amount,
    "crop_name": Crop.crop_name,
    "state_name": State.state_name,
    "district_name": District.district_name,
}


def get_records(
    db: Session,
    *,
    state_id: Optional[int] = None,
    district_id: Optional[int] = None,
    crop_id: Optional[int] = None,
    season: Optional[str] = None,
    year: Optional[int] = None,
    start_year: Optional[int] = None,
    end_year: Optional[int] = None,
    sort_by: str = "year",
    sort_order: str = "desc",
    page: int = 1,
    page_size: int = 50,
) -> AgriculturalRecordsResponse:
    if start_year is not None and end_year is not None and start_year > end_year:
        raise InvalidFilterError("start_year must be less than or equal to end_year.")
    if year is not None and (start_year is not None or end_year is not None):
        raise InvalidFilterError("Use either 'year' or a start_year/end_year range, not both.")

    if state_id is not None and db.get(State, state_id) is None:
        raise NotFoundError(f"State with id {state_id} was not found.")
    if district_id is not None and db.get(District, district_id) is None:
        raise NotFoundError(f"District with id {district_id} was not found.")
    if crop_id is not None and db.get(Crop, crop_id) is None:
        raise NotFoundError(f"Crop with id {crop_id} was not found.")

    conditions = []
    if state_id is not None:
        conditions.append(AgriculturalRecord.state_id == state_id)
    if district_id is not None:
        conditions.append(AgriculturalRecord.district_id == district_id)
    if crop_id is not None:
        conditions.append(AgriculturalRecord.crop_id == crop_id)
    if season:
        conditions.append(AgriculturalRecord.season == season)
    if year is not None:
        conditions.append(AgriculturalRecord.year == year)
    if start_year is not None:
        conditions.append(AgriculturalRecord.year >= start_year)
    if end_year is not None:
        conditions.append(AgriculturalRecord.year <= end_year)

    total = int(
        db.execute(
            select(func.count()).select_from(AgriculturalRecord).where(*conditions)
        ).scalar_one() or 0
    )

    sort_expression = RECORD_SORT_COLUMNS[sort_by]
    ordering = sort_expression.asc() if sort_order == "asc" else sort_expression.desc()

    stmt = (
        select(
            AgriculturalRecord.id,
            AgriculturalRecord.state_id,
            State.state_name,
            AgriculturalRecord.district_id,
            District.district_name,
            AgriculturalRecord.crop_id,
            Crop.crop_name,
            Crop.crop_category,
            AgriculturalRecord.season,
            AgriculturalRecord.year,
            AgriculturalRecord.area,
            AgriculturalRecord.production,
            AgriculturalRecord.yield_amount,
            AgriculturalRecord.area_unit,
            AgriculturalRecord.production_unit,
            AgriculturalRecord.yield_unit,
        )
        .join(State, AgriculturalRecord.state_id == State.id)
        .join(District, AgriculturalRecord.district_id == District.id)
        .join(Crop, AgriculturalRecord.crop_id == Crop.id)
        .where(*conditions)
        .order_by(ordering, AgriculturalRecord.id.desc())
        .offset((page - 1) * page_size)
        .limit(page_size)
    )

    rows = db.execute(stmt).mappings().all()
    items: List[AgriculturalRecordItem] = []
    for row in rows:
        items.append(AgriculturalRecordItem(
            id=int(to_native(row["id"])),
            state_id=int(to_native(row["state_id"])),
            state_name=str(to_native(row["state_name"])),
            district_id=int(to_native(row["district_id"])),
            district_name=str(to_native(row["district_name"])),
            crop_id=int(to_native(row["crop_id"])),
            crop_name=str(to_native(row["crop_name"])),
            crop_category=to_native(row.get("crop_category")),
            season=str(to_native(row["season"])),
            year=int(to_native(row["year"])),
            area=float(to_native(row["area"])),
            production=float(to_native(row["production"])),
            yield_amount=float(to_native(row["yield_amount"])),
            area_unit=str(to_native(row["area_unit"])),
            production_unit=str(to_native(row["production_unit"])),
            yield_unit=str(to_native(row["yield_unit"])),
        ))

    total_pages = (total + page_size - 1) // page_size if total else 0
    pagination = PaginationMeta(
        page=page,
        page_size=page_size,
        total_records=total,
        total_pages=total_pages,
        has_next=page * page_size < total,
        has_previous=page > 1 and total > 0,
    )

    return AgriculturalRecordsResponse(
        filters=AppliedFilters(
            crop_id=crop_id,
            state_id=state_id,
            season=season,
            start_year=start_year if start_year is not None else year,
            end_year=end_year if end_year is not None else year,
        ),
        sort_by=sort_by,
        sort_order=sort_order,
        pagination=pagination,
        items=items,
    )
