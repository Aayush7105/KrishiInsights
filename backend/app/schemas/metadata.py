"""Pydantic schemas for dashboard filter metadata."""

from typing import List, Optional

from pydantic import BaseModel

from app.schemas.common import YearOptions


class NamedOption(BaseModel):
    id: int
    name: str


class CropOption(BaseModel):
    id: int
    name: str
    category: Optional[str] = None
    is_aggregate: bool = False


class DistrictOption(BaseModel):
    id: int
    state_id: int
    name: str


class UnitOptions(BaseModel):
    area_units: List[str]
    production_units: List[str]
    yield_units: List[str]
    rainfall_units: List[str]


class MetadataFiltersResponse(BaseModel):
    states: List[NamedOption]
    districts: List[DistrictOption]
    crops: List[CropOption]
    seasons: List[str]
    years: YearOptions
    rainfall_years: YearOptions
    units: UnitOptions
    geographic_notes: List[str]
