"""Schemas shared across API modules."""

from typing import Any, List, Optional

from pydantic import BaseModel, Field


class ErrorDetail(BaseModel):
    code: str
    message: str
    details: Optional[Any] = None


class ErrorResponse(BaseModel):
    """Consistent error envelope returned by all API failures."""

    error: ErrorDetail


class Methodology(BaseModel):
    aggregate_yield_formula: str = Field(
        ...,
        description="Aggregate yield definition used by every aggregation.",
    )
    unit_isolation: str = Field(
        ...,
        description="How incompatible measurement units are kept separate.",
    )
    data_scope: str = Field(
        ...,
        description="Historical coverage and provenance caveat.",
    )
    aggregate_crop_exclusion: str = Field(
        ...,
        description="Why DES summary rows such as 'Total foodgrain' are left out of cross-crop totals.",
    )


class AppliedFilters(BaseModel):
    """Filters echoed back so frontend state and responses cannot drift apart."""

    crop_id: Optional[int] = None
    crop_name: Optional[str] = None
    state_id: Optional[int] = None
    state_name: Optional[str] = None
    season: Optional[str] = None
    start_year: Optional[int] = None
    end_year: Optional[int] = None


class PaginationMeta(BaseModel):
    page: int
    page_size: int
    total_records: int
    total_pages: int
    has_next: bool
    has_previous: bool


class UnitTotals(BaseModel):
    """Totals for a single, self-consistent measurement unit group."""

    yield_unit: str
    production_unit: str
    area_unit: str = "Hectares"
    record_count: int
    total_production: Optional[float] = None
    total_area: Optional[float] = None
    aggregate_yield: Optional[float] = None
    first_year: Optional[int] = None
    last_year: Optional[int] = None
    district_count: Optional[int] = None
    crop_count: Optional[int] = None


class YearOptions(BaseModel):
    min: Optional[int] = None
    max: Optional[int] = None
    values: List[int] = Field(default_factory=list)
