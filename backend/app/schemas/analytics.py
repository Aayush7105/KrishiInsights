"""Pydantic response models for the analytics API."""

from typing import List, Optional

from pydantic import BaseModel, Field

from app.schemas.common import AppliedFilters, Methodology, PaginationMeta, UnitTotals


# ---------------------------------------------------------------------------
# Overview
# ---------------------------------------------------------------------------

class DatasetCoverage(BaseModel):
    year_start: Optional[int] = None
    year_end: Optional[int] = None
    total_records: int
    field_crop_records: int
    coconut_records: int
    state_count: int
    district_count: int
    crop_count: int
    season_count: int
    available_years: List[int]
    partial_years: List[int] = Field(
        default_factory=list,
        description="Harvest years with under half the median records per year; trend statistics skip them.",
    )
    aggregate_crop_records: int = Field(
        0,
        description="Records of DES summary crops (is_aggregate) left out of every total above.",
    )


class DescriptiveStats(BaseModel):
    record_count: int
    total_production: Optional[float] = None
    total_area: Optional[float] = None
    aggregate_yield: Optional[float] = None
    mean_production: Optional[float] = None
    median_production: Optional[float] = None
    std_production: Optional[float] = None
    min_production: Optional[float] = None
    max_production: Optional[float] = None
    iqr_production: Optional[float] = None
    mean_area: Optional[float] = None
    median_area: Optional[float] = None
    std_area: Optional[float] = None
    min_area: Optional[float] = None
    max_area: Optional[float] = None
    iqr_area: Optional[float] = None
    mean_yield: Optional[float] = None
    median_yield: Optional[float] = None
    std_yield: Optional[float] = None
    min_yield: Optional[float] = None
    max_yield: Optional[float] = None
    iqr_yield: Optional[float] = None


class OverviewUnits(BaseModel):
    field_crops: str = "Tonnes / Hectares / Tonnes per Hectare"
    coconut: str = "Number of Nuts / Hectares / Nuts per Hectare"
    rainfall: str = "Millimetres (mm)"


class OverviewResponse(BaseModel):
    coverage: DatasetCoverage
    field_crops: DescriptiveStats
    coconut: DescriptiveStats
    units: OverviewUnits
    seasons: "List[SeasonSummary]"
    methodology: Methodology


# ---------------------------------------------------------------------------
# Annual trends and seasons
# ---------------------------------------------------------------------------

class AnnualTrendPoint(BaseModel):
    year: int
    production: Optional[float] = None
    area: Optional[float] = None
    aggregate_yield: Optional[float] = None
    record_count: int
    production_yoy_pct: Optional[float] = None
    area_yoy_pct: Optional[float] = None
    yield_yoy_pct: Optional[float] = None
    production_index_base: Optional[float] = None
    area_index_base: Optional[float] = None
    yield_index_base: Optional[float] = None
    is_partial_year: bool = False


class AnnualTrendSummary(BaseModel):
    base_year: Optional[int] = None
    final_year: Optional[int] = None
    complete_period_end_year: Optional[int] = None
    partial_years: List[int] = Field(default_factory=list)
    total_records: int
    production_change_pct: Optional[float] = None
    area_change_pct: Optional[float] = None
    yield_change_pct: Optional[float] = None


class AnnualTrendsResponse(BaseModel):
    filters: AppliedFilters
    unit: str
    index_base_note: str
    partial_year_note: str
    summary: AnnualTrendSummary
    points: List[AnnualTrendPoint]


class SeasonSummary(BaseModel):
    season: str
    record_count: int
    total_production: Optional[float] = None
    total_area: Optional[float] = None
    aggregate_yield: Optional[float] = None
    distinct_crops: int
    distinct_states: int
    production_share_pct: Optional[float] = None
    area_share_pct: Optional[float] = None


class SeasonResponse(BaseModel):
    filters: AppliedFilters
    unit: str
    exclude_coconut: bool = True
    total_production: Optional[float] = None
    total_area: Optional[float] = None
    aggregate_yield: Optional[float] = None
    items: List[SeasonSummary]


# ---------------------------------------------------------------------------
# Crop analytics
# ---------------------------------------------------------------------------

class CropRankingItem(BaseModel):
    rank: int
    crop_id: int
    crop_name: str
    crop_category: Optional[str] = None
    metric: str
    metric_value: Optional[float] = None
    metric_unit: str
    total_production: Optional[float] = None
    total_area: Optional[float] = None
    aggregate_yield: Optional[float] = None
    observations: int


class CropRankingsResponse(BaseModel):
    metric: str
    metric_unit: str
    min_observations: int
    crop_category: Optional[str] = None
    items: List[CropRankingItem]


class CropAnnualPoint(BaseModel):
    year: int
    production: Optional[float] = None
    area: Optional[float] = None
    aggregate_yield: Optional[float] = None
    record_count: int
    is_partial_year: bool = False


class CropStateShare(BaseModel):
    state_id: int
    state_name: str
    total_production: Optional[float] = None
    total_area: Optional[float] = None
    aggregate_yield: Optional[float] = None
    national_share_pct: Optional[float] = None


class CropDistrictShare(BaseModel):
    state_id: int
    state_name: str
    district_id: int
    district_name: str
    total_production: Optional[float] = None
    total_area: Optional[float] = None
    aggregate_yield: Optional[float] = None


class CropSeasonShare(BaseModel):
    season: str
    total_production: Optional[float] = None
    total_area: Optional[float] = None
    aggregate_yield: Optional[float] = None
    record_count: int


class CropProfileSummary(BaseModel):
    max_production_year: Optional[int] = None
    max_production: Optional[float] = None
    min_production_year: Optional[int] = None
    min_production: Optional[float] = None
    mean_annual_production: Optional[float] = None
    production_cv_pct: Optional[float] = None


class CropPerformanceResponse(BaseModel):
    crop_id: int
    crop_name: str
    production_unit: Optional[str] = None
    yield_unit: Optional[str] = None
    partial_years: List[int] = Field(default_factory=list)
    summary: CropProfileSummary
    annual_trend: List[CropAnnualPoint]
    top_states: List[CropStateShare]
    top_districts: List[CropDistrictShare]
    seasonal_breakdown: List[CropSeasonShare]


# ---------------------------------------------------------------------------
# Regional analytics
# ---------------------------------------------------------------------------

class StateRankingItem(BaseModel):
    rank: int
    state_id: int
    state_name: str
    total_production: Optional[float] = None
    total_area: Optional[float] = None
    aggregate_yield: Optional[float] = None
    crop_diversity_count: int
    districts_count: int
    record_count: int


class StateListResponse(BaseModel):
    crop_category: Optional[str] = None
    crop_id: Optional[int] = None
    season: Optional[str] = None
    start_year: Optional[int] = None
    end_year: Optional[int] = None
    exclude_coconut: bool = True
    sort_by: str
    sort_order: str
    unit: str
    total_production: Optional[float] = None
    total_area: Optional[float] = None
    aggregate_yield: Optional[float] = None
    items: List[StateRankingItem]


class StateDiversitySummary(BaseModel):
    rank: Optional[int] = None
    crop_richness: int
    shannon_diversity_index: float
    effective_crops_count: float
    primary_crop: Optional[str] = None
    total_cultivated_area: Optional[float] = None


class StateRainfallProfile(BaseModel):
    source_id: str
    geographic_resolution: str
    mapping_note: str
    unit: str = "Millimetres (mm)"
    mean_annual_mm: Optional[float] = None
    std_annual_mm: Optional[float] = None
    cv_pct: Optional[float] = None
    min_year: Optional[int] = None
    min_rainfall: Optional[float] = None
    max_year: Optional[int] = None
    max_rainfall: Optional[float] = None


class StateDetailCoverage(BaseModel):
    first_year: Optional[int] = None
    last_year: Optional[int] = None
    record_count: int
    district_count: int
    crop_count: int


class StateDetailResponse(BaseModel):
    state_id: int
    state_name: str
    coverage: StateDetailCoverage
    field_crops: Optional[UnitTotals] = None
    coconut: Optional[UnitTotals] = None
    diversity: Optional[StateDiversitySummary] = None
    annual_trend_unit: str = "Tonnes per Hectare"
    annual_trend: List[AnnualTrendPoint]
    seasonal_breakdown: List[SeasonSummary]
    top_crops: List[CropRankingItem]
    top_districts: List["DistrictRankingItem"]
    rainfall: Optional[StateRainfallProfile] = None
    methodology: Methodology


class DistrictRankingItem(BaseModel):
    rank: int
    district_id: int
    district_name: str
    state_id: int
    state_name: str
    total_production: Optional[float] = None
    total_area: Optional[float] = None
    aggregate_yield: Optional[float] = None
    crop_count: int
    record_count: int


class DistrictListResponse(BaseModel):
    state_id: Optional[int] = None
    state_name: Optional[str] = None
    crop_id: Optional[int] = None
    crop_name: Optional[str] = None
    season: Optional[str] = None
    start_year: Optional[int] = None
    end_year: Optional[int] = None
    exclude_coconut: bool = True
    sort_by: str
    sort_order: str
    unit: str
    pagination: PaginationMeta
    items: List[DistrictRankingItem]


class DiversityItem(BaseModel):
    rank: int
    state_id: int
    state_name: str
    crop_richness: int
    shannon_diversity_index: float
    effective_crops_count: float
    primary_crop: Optional[str] = None
    total_cultivated_area: Optional[float] = None


class DiversityResponse(BaseModel):
    methodology: str
    items: List[DiversityItem]


# ---------------------------------------------------------------------------
# Rainfall analytics
# ---------------------------------------------------------------------------

class RainfallTrendPoint(BaseModel):
    year: int
    annual_rainfall_mm: Optional[float] = None
    monsoon_rainfall_mm: Optional[float] = None
    rabi_rainfall_mm: Optional[float] = None
    pre_monsoon_rainfall_mm: Optional[float] = None
    reporting_states: int
    lpa_deviation_mm: Optional[float] = None
    lpa_deviation_pct: Optional[float] = None
    annual_yoy_pct: Optional[float] = None
    rainfall_category: Optional[str] = None


class RainfallExtremeYear(BaseModel):
    year: Optional[int] = None
    rainfall_mm: Optional[float] = None
    deviation_pct: Optional[float] = None


class RainfallTrendSummary(BaseModel):
    time_period: str
    total_years: int
    lpa_mm: Optional[float] = None
    mean_annual_rainfall_mm: Optional[float] = None
    median_annual_rainfall_mm: Optional[float] = None
    std_annual_rainfall_mm: Optional[float] = None
    mean_monsoon_share_pct: Optional[float] = None
    driest_year: RainfallExtremeYear
    wettest_year: RainfallExtremeYear
    drought_years_count: int
    excess_years_count: int


class RainfallTrendsResponse(BaseModel):
    scope: str
    state_id: Optional[int] = None
    state_name: Optional[str] = None
    start_year: Optional[int] = None
    end_year: Optional[int] = None
    unit: str = "Millimetres (mm)"
    lpa_basis: str
    geographic_resolution: str
    mapping_note: str
    summary: RainfallTrendSummary
    points: List[RainfallTrendPoint]


class RainfallRegionItem(BaseModel):
    rank: int
    state_id: int
    state_name: str
    avg_annual_rainfall_mm: Optional[float] = None
    avg_monsoon_rainfall_mm: Optional[float] = None
    avg_rabi_rainfall_mm: Optional[float] = None
    avg_pre_monsoon_rainfall_mm: Optional[float] = None
    rainfall_variability_std: Optional[float] = None
    cv_pct: Optional[float] = None
    first_year: Optional[int] = None
    last_year: Optional[int] = None
    years_recorded: int
    source_id: Optional[str] = None


class RainfallRegionsResponse(BaseModel):
    sort_by: str
    sort_order: str
    unit: str = "Millimetres (mm)"
    geographic_resolution: str
    mapping_note: str
    items: List[RainfallRegionItem]


class SeasonalCorrelationItem(BaseModel):
    relationship: str
    season: str
    sample_size: int
    pearson_r: float
    pearson_p_value: float
    spearman_rho: float
    spearman_p_value: float
    significance_at_5pct: bool


class CropCorrelationItem(BaseModel):
    crop_name: str
    crop_category: Optional[str] = None
    aligned_rainfall: str
    sample_size: int
    yield_pearson_r: float
    yield_pearson_p: float
    yield_spearman_rho: float
    prod_pearson_r: float
    statistically_significant: bool


class StateSensitivityItem(BaseModel):
    state_id: int
    state_name: str
    crop: str
    years_analyzed: int
    yield_pearson_r: float
    yield_spearman_rho: float
    p_value: float
    mean_monsoon_rainfall_mm: Optional[float] = None
    mean_yield: Optional[float] = None


class RainfallCorrelationsResponse(BaseModel):
    scope: str
    analysis_window: str
    excluded_partial_years: List[int] = Field(default_factory=list)
    seasonal: Optional[List[SeasonalCorrelationItem]] = None
    crop: Optional[List[CropCorrelationItem]] = None
    state: Optional[List[StateSensitivityItem]] = None
    caveats: List[str]
    limitations: List[str]


# Resolve forward references after all models are declared.
OverviewResponse.model_rebuild()
StateDetailResponse.model_rebuild()
