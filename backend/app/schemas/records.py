"""Pydantic schemas for the agricultural data explorer."""

from typing import List, Optional

from pydantic import BaseModel

from app.schemas.common import AppliedFilters, PaginationMeta


class AgriculturalRecordItem(BaseModel):
    id: int
    state_id: int
    state_name: str
    district_id: int
    district_name: str
    crop_id: int
    crop_name: str
    crop_category: Optional[str] = None
    season: str
    year: int
    area: float
    production: float
    yield_amount: float
    area_unit: str
    production_unit: str
    yield_unit: str


class AgriculturalRecordsResponse(BaseModel):
    filters: AppliedFilters
    sort_by: str
    sort_order: str
    pagination: PaginationMeta
    items: List[AgriculturalRecordItem]
