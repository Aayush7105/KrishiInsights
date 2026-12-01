"""
Service layer for agricultural, regional, crop, rainfall, and correlation analytics.

Analytical calculations are delegated to the Stage 4 modules in
``ml/src/analytics``. Those modules receive the request-scoped SQLAlchemy engine
through ``ml.src.database.connection.bind_engine`` so the API uses the existing
connection pool rather than opening a second one.
"""

import sys
from contextlib import contextmanager
from typing import Any, Dict, Iterable, List, Optional, Tuple

import pandas as pd
from sqlalchemy import func, select
from sqlalchemy.engine import Connection
from sqlalchemy.orm import Session

from app.core.config import root_dir

# Make the repository root importable when uvicorn is started with --app-dir backend.
if root_dir not in sys.path:
    sys.path.insert(0, root_dir)

from app.core.errors import InvalidFilterError, NotFoundError
from app.models.agriculture import AgriculturalRecord, Crop, District, RainfallRecord, State
from app.schemas.analytics import (
    AnnualTrendPoint,
    AnnualTrendsResponse,
    AnnualTrendSummary,
    CropAnnualPoint,
    CropCorrelationItem,
    CropDistrictShare,
    CropPerformanceResponse,
    CropProfileSummary,
    CropRankingItem,
    CropRankingsResponse,
    CropSeasonShare,
    CropStateShare,
    DatasetCoverage,
    DescriptiveStats,
    DiversityItem,
    DiversityResponse,
    DistrictListResponse,
    DistrictRankingItem,
    OverviewResponse,
    OverviewUnits,
    RainfallCorrelationsResponse,
    RainfallExtremeYear,
    RainfallRegionItem,
    RainfallRegionsResponse,
    RainfallTrendPoint,
    RainfallTrendSummary,
    RainfallTrendsResponse,
    SeasonalCorrelationItem,
    SeasonResponse,
    SeasonSummary,
    StateDetailCoverage,
    StateDetailResponse,
    StateDiversitySummary,
    StateListResponse,
    StateRainfallProfile,
    StateRankingItem,
    StateSensitivityItem,
)
from app.schemas.common import AppliedFilters, Methodology, PaginationMeta, UnitTotals
from app.utils.serialization import dataframe_to_records, safe_float, to_native
from ml.src.database.connection import bind_engine
from ml.src.analytics.agricultural_eda import (
    calculate_overall_summary_statistics,
    get_annual_production_trends,
    get_seasonal_distribution,
)
from ml.src.analytics.correlation_analysis import (
    calculate_crop_rainfall_correlations,
    calculate_seasonal_correlations,
    calculate_state_level_rainfall_sensitivity,
)
from ml.src.analytics.data_scope import get_year_coverage
from ml.src.analytics.crop_analysis import (
    get_crop_historical_profile,
    get_top_crops_rankings,
)
from ml.src.analytics.rainfall_analysis import (
    get_national_annual_rainfall_trends,
    get_state_rainfall_profile,
    get_state_rainfall_summary,
)
from ml.src.analytics.regional_analysis import (
    calculate_state_crop_diversity,
    get_state_crop_performance,
    get_state_district_performance,
    get_state_performance_summary,
    get_state_totals_by_unit,
)

FIELD_YIELD_UNIT = "Tonnes/Hectare"
COCONUT_YIELD_UNIT = "Nuts/Hectare"
FIELD_UNIT_LABEL = "Tonnes, Hectares and Tonnes per Hectare"
COCONUT_UNIT_LABEL = "Number of Nuts, Hectares and Nuts per Hectare"



def _partial_year_note(partial_years: List[int]) -> str:
    if not partial_years:
        return "Every harvest year in the dataset is a complete reporting year."
    years = ", ".join(str(year) for year in partial_years)
    return (
        f"Harvest year(s) {years} are partial reporting samples (fewer than half the median "
        "number of records per year). Trend points include them for transparency, but "
        "year-over-year changes, indices and change percentages that would compare against "
        "them are null, and summaries end at the last complete year."
    )


METHODOLOGY = Methodology(
    aggregate_yield_formula=(
        "Aggregate yield is always Sum(Production) / Sum(Cultivated Area). "
        "It is never an arithmetic mean of individual record yields."
    ),
    unit_isolation=(
        "Field crops (Tonnes/Hectare) are aggregated separately from coconut "
        "(Nuts/Hectare). Field and tree-crop production values are never summed."
    ),
    data_scope=(
        "Historical DES crop statistics (1997-2015) and IMD rainfall statistics "
        "(1901-2015) already ingested in PostgreSQL. No real-time government data "
        "sync or fabricated records are used."
    ),
    aggregate_crop_exclusion=(
        "DES summary rows (Total foodgrain, Pulses total, Oilseeds total) repeat the "
        "production of the crops they sum and are reported for only a few states, so "
        "they are excluded from every cross-crop total, trend, ranking, diversity index "
        "and correlation. They remain available as individual records and when the "
        "crop is selected directly."
    ),
)

RAINFALL_GEOGRAPHIC_RESOLUTION = (
    "State level, derived from IMD meteorological subdivision observations. "
    "The database does not contain district-level rainfall measurements."
)
RAINFALL_MAPPING_NOTE = (
    "Rainfall is ingested per IMD meteorological subdivision and mapped to states "
    "using the documented SUBDIVISION_TO_STATES table in the ingestion service. "
    "Where a subdivision spans multiple states, its value is applied to each state; "
    "where a state spans multiple subdivisions, their values are equally averaged. "
    "These are mapped state values, not direct district observations."
)


# ---------------------------------------------------------------------------
# Shared helpers
# ---------------------------------------------------------------------------

def _connection_engine(db: Session):
    """Returns the Engine behind a Session (unwrapping a Connection if needed)."""
    bind = db.get_bind()
    return bind.engine if isinstance(bind, Connection) else bind


@contextmanager
def analytics_session(db: Session):
    """Routes Stage 4 analytics queries through the request's engine/pool."""
    with bind_engine(_connection_engine(db)):
        yield


def _base_year_bounds(db: Session) -> Tuple[Optional[int], Optional[int]]:
    return db.execute(
        select(func.min(AgriculturalRecord.year), func.max(AgriculturalRecord.year))
    ).one()


def _rainfall_year_bounds(db: Session) -> Tuple[Optional[int], Optional[int]]:
    return db.execute(
        select(func.min(RainfallRecord.year), func.max(RainfallRecord.year))
    ).one()


def _resolve_year_range(
    db: Session,
    start_year: Optional[int],
    end_year: Optional[int],
    *,
    rainfall: bool = False,
) -> Optional[Tuple[int, int]]:
    if start_year is not None and end_year is not None:
        if start_year > end_year:
            raise InvalidFilterError("start_year must be less than or equal to end_year.")
        return (start_year, end_year)
    if start_year is None and end_year is None:
        return None

    db_min, db_max = _rainfall_year_bounds(db) if rainfall else _base_year_bounds(db)
    start = start_year if start_year is not None else db_min
    end = end_year if end_year is not None else db_max
    if start is None or end is None:
        # Empty database: preserve the supplied bound so the response stays predictable.
        start = start_year if start_year is not None else end_year
        end = end_year if end_year is not None else start_year
    if start is not None and end is not None and start > end:
        raise InvalidFilterError("start_year must be less than or equal to end_year.")
    return (start, end) if start is not None and end is not None else None


def _resolve_crop(db: Session, crop_id: int) -> Crop:
    crop = db.get(Crop, crop_id)
    if crop is None:
        raise NotFoundError(f"Crop with id {crop_id} was not found.")
    return crop


def _resolve_state(db: Session, state_id: int) -> State:
    state = db.get(State, state_id)
    if state is None:
        raise NotFoundError(f"State with id {state_id} was not found.")
    return state


def _filters(**kwargs: Any) -> AppliedFilters:
    return AppliedFilters(**{key: to_native(value) for key, value in kwargs.items()})


def _descriptive(raw: Dict[str, Any]) -> DescriptiveStats:
    return DescriptiveStats(
        record_count=int(to_native(raw.get("count")) or 0),
        total_production=safe_float(raw.get("total_production"), 2),
        total_area=safe_float(raw.get("total_area"), 2),
        aggregate_yield=safe_float(raw.get("aggregate_yield"), 4),
        mean_production=safe_float(raw.get("mean_production"), 2),
        median_production=safe_float(raw.get("median_production"), 2),
        std_production=safe_float(raw.get("std_production"), 2),
        min_production=safe_float(raw.get("min_production"), 2),
        max_production=safe_float(raw.get("max_production"), 2),
        iqr_production=safe_float(raw.get("iqr_production"), 2),
        mean_area=safe_float(raw.get("mean_area"), 2),
        median_area=safe_float(raw.get("median_area"), 2),
        std_area=safe_float(raw.get("std_area"), 2),
        min_area=safe_float(raw.get("min_area"), 2),
        max_area=safe_float(raw.get("max_area"), 2),
        iqr_area=safe_float(raw.get("iqr_area"), 2),
        mean_yield=safe_float(raw.get("mean_yield"), 4),
        median_yield=safe_float(raw.get("median_yield"), 4),
        std_yield=safe_float(raw.get("std_yield"), 4),
        min_yield=safe_float(raw.get("min_yield"), 4),
        max_yield=safe_float(raw.get("max_yield"), 4),
        iqr_yield=safe_float(raw.get("iqr_yield"), 4),
    )


def _annual_points(df: pd.DataFrame) -> List[AnnualTrendPoint]:
    if df is None or df.empty:
        return []
    points: List[AnnualTrendPoint] = []
    for row in df.to_dict(orient="records"):
        year = int(to_native(row["year"]))
        points.append(AnnualTrendPoint(
            year=year,
            production=safe_float(row.get("total_production"), 2),
            area=safe_float(row.get("total_area"), 2),
            aggregate_yield=safe_float(row.get("aggregate_yield"), 4),
            record_count=int(to_native(row.get("record_count")) or 0),
            production_yoy_pct=safe_float(row.get("production_yoy_pct"), 2),
            area_yoy_pct=safe_float(row.get("area_yoy_pct"), 2),
            yield_yoy_pct=safe_float(row.get("yield_yoy_pct"), 2),
            production_index_base=safe_float(row.get("production_index_1997"), 2),
            area_index_base=safe_float(row.get("area_index_1997"), 2),
            yield_index_base=safe_float(row.get("yield_index_1997"), 2),
            is_partial_year=bool(row.get("is_partial_year")),
        ))
    return points


def _season_items(df: pd.DataFrame) -> List[SeasonSummary]:
    if df is None or df.empty:
        return []
    items: List[SeasonSummary] = []
    for row in df.to_dict(orient="records"):
        items.append(SeasonSummary(
            season=str(to_native(row["season"])),
            record_count=int(to_native(row.get("record_count")) or 0),
            total_production=safe_float(row.get("total_production"), 2),
            total_area=safe_float(row.get("total_area"), 2),
            aggregate_yield=safe_float(row.get("aggregate_yield"), 4),
            distinct_crops=int(to_native(row.get("distinct_crops")) or 0),
            distinct_states=int(to_native(row.get("distinct_states")) or 0),
            production_share_pct=safe_float(row.get("production_share_pct"), 2),
            area_share_pct=safe_float(row.get("area_share_pct"), 2),
        ))
    return items


def _unit_totals(row: Dict[str, Any]) -> UnitTotals:
    return UnitTotals(
        yield_unit=str(to_native(row.get("yield_unit")) or ""),
        production_unit=str(to_native(row.get("production_unit")) or ""),
        record_count=int(to_native(row.get("record_count")) or 0),
        total_production=safe_float(row.get("total_production"), 2),
        total_area=safe_float(row.get("total_area"), 2),
        aggregate_yield=safe_float(row.get("aggregate_yield"), 4),
        first_year=to_native(row.get("first_year")),
        last_year=to_native(row.get("last_year")),
        district_count=to_native(row.get("district_count")),
        crop_count=to_native(row.get("crop_count")),
    )


# ---------------------------------------------------------------------------
# General analytics
# ---------------------------------------------------------------------------

def get_overview(db: Session) -> OverviewResponse:
    with analytics_session(db):
        stats = calculate_overall_summary_statistics()
        seasons_df = get_seasonal_distribution()
        year_coverage = get_year_coverage()

    meta = stats["metadata"]
    aggregate_crop_records = db.execute(
        select(func.count()).select_from(AgriculturalRecord).join(Crop).where(Crop.is_aggregate)
    ).scalar_one()

    field_stats = stats["field_crops"]
    coconut_stats = stats["coconut"]

    coverage = DatasetCoverage(
        year_start=to_native(meta.get("min_year")),
        year_end=to_native(meta.get("max_year")),
        total_records=int(to_native(meta.get("total_records")) or 0),
        field_crop_records=int(to_native(field_stats.get("count")) or 0),
        coconut_records=int(to_native(coconut_stats.get("count")) or 0),
        state_count=int(to_native(meta.get("num_states")) or 0),
        district_count=int(to_native(meta.get("num_districts")) or 0),
        crop_count=int(to_native(meta.get("num_crops")) or 0),
        season_count=int(to_native(meta.get("num_seasons")) or 0),
        available_years=year_coverage.years,
        partial_years=year_coverage.partial_years,
        aggregate_crop_records=int(aggregate_crop_records),
    )

    return OverviewResponse(
        coverage=coverage,
        field_crops=_descriptive(field_stats),
        coconut=_descriptive(coconut_stats),
        units=OverviewUnits(),
        seasons=_season_items(seasons_df),
        methodology=METHODOLOGY,
    )


def get_annual_trends(
    db: Session,
    crop_id: Optional[int] = None,
    state_id: Optional[int] = None,
    season: Optional[str] = None,
    start_year: Optional[int] = None,
    end_year: Optional[int] = None,
) -> AnnualTrendsResponse:
    crop = _resolve_crop(db, crop_id) if crop_id is not None else None
    state = _resolve_state(db, state_id) if state_id is not None else None
    year_range = _resolve_year_range(db, start_year, end_year)

    with analytics_session(db):
        partial_years = get_year_coverage().partial_years
        df = get_annual_production_trends(
            unit_filter=FIELD_YIELD_UNIT,
            crop_name=crop.crop_name if crop else None,
            state_name=state.state_name if state else None,
            season=season,
            year_range=year_range,
        )

    points = _annual_points(df)
    if points:
        first = points[0]
        complete_points = [point for point in points if not point.is_partial_year] or points
        last_complete = complete_points[-1]
        summary = {
            "base_year": first.year,
            "final_year": points[-1].year,
            "complete_period_end_year": last_complete.year,
            "partial_years": sorted({point.year for point in points if point.is_partial_year}),
            "total_records": sum(point.record_count for point in points),
            "production_change_pct": safe_float(
                (last_complete.production_index_base - 100)
                if last_complete.production_index_base is not None else None,
                2,
            ),
            "area_change_pct": safe_float(
                (last_complete.area_index_base - 100)
                if last_complete.area_index_base is not None else None,
                2,
            ),
            "yield_change_pct": safe_float(
                (last_complete.yield_index_base - 100)
                if last_complete.yield_index_base is not None else None,
                2,
            ),
        }
    else:
        summary = {
            "base_year": None,
            "final_year": None,
            "complete_period_end_year": None,
            "partial_years": [],
            "total_records": 0,
            "production_change_pct": None,
            "area_change_pct": None,
            "yield_change_pct": None,
        }

    return AnnualTrendsResponse(
        filters=_filters(
            crop_id=crop_id,
            crop_name=crop.crop_name if crop else None,
            state_id=state_id,
            state_name=state.state_name if state else None,
            season=season,
            start_year=year_range[0] if year_range else None,
            end_year=year_range[1] if year_range else None,
        ),
        unit=FIELD_YIELD_UNIT,
        index_base_note=(
            "Indices are relative to the first year in the returned series "
            "(1997 when unfiltered)."
        ),
        partial_year_note=_partial_year_note(partial_years),
        summary=AnnualTrendSummary(**summary),
        points=points,
    )


def get_seasons(
    db: Session,
    crop_id: Optional[int] = None,
    state_id: Optional[int] = None,
    start_year: Optional[int] = None,
    end_year: Optional[int] = None,
) -> SeasonResponse:
    crop = _resolve_crop(db, crop_id) if crop_id is not None else None
    state = _resolve_state(db, state_id) if state_id is not None else None
    year_range = _resolve_year_range(db, start_year, end_year)

    with analytics_session(db):
        df = get_seasonal_distribution(
            exclude_coconut=True,
            crop_name=crop.crop_name if crop else None,
            state_name=state.state_name if state else None,
            year_range=year_range,
        )

    total_production = float(df["total_production"].sum()) if not df.empty else 0.0
    total_area = float(df["total_area"].sum()) if not df.empty else 0.0

    return SeasonResponse(
        filters=_filters(
            crop_id=crop_id,
            crop_name=crop.crop_name if crop else None,
            state_id=state_id,
            state_name=state.state_name if state else None,
            start_year=year_range[0] if year_range else None,
            end_year=year_range[1] if year_range else None,
        ),
        unit=FIELD_YIELD_UNIT,
        exclude_coconut=True,
        total_production=safe_float(total_production, 2),
        total_area=safe_float(total_area, 2),
        aggregate_yield=safe_float((total_production / total_area) if total_area else None, 4),
        items=_season_items(df),
    )


# ---------------------------------------------------------------------------
# Crop analytics
# ---------------------------------------------------------------------------

RANKING_METRIC_CONFIG = {
    "production": ("total_production", "Tonnes", 2),
    "area": ("total_area", "Hectares", 2),
    "yield": ("aggregate_yield", "Tonnes per Hectare", 4),
}


def get_crop_rankings(
    db: Session,
    metric: str = "production",
    limit: int = 10,
    min_observations: int = 100,
    crop_category: Optional[str] = None,
) -> CropRankingsResponse:
    value_column, unit_label, digits = RANKING_METRIC_CONFIG[metric]
    with analytics_session(db):
        df = get_top_crops_rankings(
            metric=metric,
            limit=limit,
            min_observations=min_observations,
            crop_category=crop_category,
        )

    items: List[CropRankingItem] = []
    for index, row in enumerate(df.to_dict(orient="records"), start=1):
        items.append(CropRankingItem(
            rank=index,
            crop_id=int(to_native(row["crop_id"])),
            crop_name=str(to_native(row["crop_name"])),
            crop_category=to_native(row.get("crop_category")),
            metric=metric,
            metric_value=safe_float(row.get(value_column), digits),
            metric_unit=unit_label,
            total_production=safe_float(row.get("total_production"), 2),
            total_area=safe_float(row.get("total_area"), 2),
            aggregate_yield=safe_float(row.get("aggregate_yield"), 4),
            observations=int(to_native(row.get("observations")) or 0),
        ))

    return CropRankingsResponse(
        metric=metric,
        metric_unit=unit_label,
        min_observations=min_observations,
        crop_category=crop_category,
        items=items,
    )


def get_crop_performance(db: Session, crop_id: int, top_limit: int = 5) -> CropPerformanceResponse:
    crop = _resolve_crop(db, crop_id)
    with analytics_session(db):
        try:
            profile = get_crop_historical_profile(crop.crop_name, top_limit=top_limit)
        except ValueError as exc:
            raise NotFoundError(str(exc)) from exc

    annual_trend = [
        CropAnnualPoint(
            year=int(to_native(row["year"])),
            production=safe_float(row.get("production"), 2),
            area=safe_float(row.get("area"), 2),
            aggregate_yield=safe_float(row.get("aggregate_yield"), 4),
            record_count=int(to_native(row.get("record_count")) or 0),
            is_partial_year=int(to_native(row["year"])) in profile["partial_years"],
        )
        for row in profile["annual_trend"].to_dict(orient="records")
    ]
    top_states = [
        CropStateShare(
            state_id=int(to_native(row["state_id"])),
            state_name=str(to_native(row["state_name"])),
            total_production=safe_float(row.get("total_production"), 2),
            total_area=safe_float(row.get("total_area"), 2),
            aggregate_yield=safe_float(row.get("aggregate_yield"), 4),
            national_share_pct=safe_float(row.get("national_share_pct"), 2),
        )
        for row in profile["top_states"].to_dict(orient="records")
    ]
    top_districts = [
        CropDistrictShare(
            state_id=int(to_native(row["state_id"])),
            state_name=str(to_native(row["state_name"])),
            district_id=int(to_native(row["district_id"])),
            district_name=str(to_native(row["district_name"])),
            total_production=safe_float(row.get("total_production"), 2),
            total_area=safe_float(row.get("total_area"), 2),
            aggregate_yield=safe_float(row.get("aggregate_yield"), 4),
        )
        for row in profile["top_districts"].to_dict(orient="records")
    ]
    seasonal_breakdown = [
        CropSeasonShare(
            season=str(to_native(row["season"])),
            total_production=safe_float(row.get("total_production"), 2),
            total_area=safe_float(row.get("total_area"), 2),
            aggregate_yield=safe_float(row.get("aggregate_yield"), 4),
            record_count=int(to_native(row.get("record_count")) or 0),
        )
        for row in profile["seasonal_breakdown"].to_dict(orient="records")
    ]

    return CropPerformanceResponse(
        crop_id=crop_id,
        crop_name=crop.crop_name,
        production_unit=profile.get("production_unit"),
        yield_unit=profile.get("yield_unit"),
        partial_years=[point.year for point in annual_trend if point.is_partial_year],
        summary=CropProfileSummary(
            max_production_year=profile.get("max_production_year"),
            max_production=safe_float(profile.get("max_production"), 2),
            min_production_year=profile.get("min_production_year"),
            min_production=safe_float(profile.get("min_production"), 2),
            mean_annual_production=safe_float(profile.get("mean_annual_production"), 2),
            production_cv_pct=safe_float(profile.get("production_cv_pct"), 2),
        ),
        annual_trend=annual_trend,
        top_states=top_states,
        top_districts=top_districts,
        seasonal_breakdown=seasonal_breakdown,
    )


# ---------------------------------------------------------------------------
# Regional analytics
# ---------------------------------------------------------------------------

STATE_SORT_COLUMNS = {
    "production": "total_production",
    "area": "total_area",
    "yield": "aggregate_yield",
    "diversity": "crop_diversity_count",
}


def get_states(
    db: Session,
    crop_category: Optional[str] = None,
    crop_id: Optional[int] = None,
    season: Optional[str] = None,
    start_year: Optional[int] = None,
    end_year: Optional[int] = None,
    sort_by: str = "production",
    sort_order: str = "desc",
) -> StateListResponse:
    crop = _resolve_crop(db, crop_id) if crop_id is not None else None
    year_range = _resolve_year_range(db, start_year, end_year)

    with analytics_session(db):
        df = get_state_performance_summary(
            crop_category=crop_category,
            exclude_coconut=True,
            crop_name=crop.crop_name if crop else None,
            season=season,
            year_range=year_range,
        )

    if not df.empty:
        df = df.sort_values(
            by=STATE_SORT_COLUMNS[sort_by],
            ascending=(sort_order == "asc"),
            na_position="last",
        ).reset_index(drop=True)

    items = [
        StateRankingItem(
            rank=index,
            state_id=int(to_native(row["state_id"])),
            state_name=str(to_native(row["state_name"])),
            total_production=safe_float(row.get("total_production"), 2),
            total_area=safe_float(row.get("total_area"), 2),
            aggregate_yield=safe_float(row.get("aggregate_yield"), 4),
            crop_diversity_count=int(to_native(row.get("crop_diversity_count")) or 0),
            districts_count=int(to_native(row.get("districts_count")) or 0),
            record_count=int(to_native(row.get("record_count")) or 0),
        )
        for index, row in enumerate(df.to_dict(orient="records"), start=1)
    ]

    total_production = sum(item.total_production or 0 for item in items)
    total_area = sum(item.total_area or 0 for item in items)

    return StateListResponse(
        crop_category=crop_category,
        crop_id=crop_id,
        season=season,
        start_year=year_range[0] if year_range else None,
        end_year=year_range[1] if year_range else None,
        exclude_coconut=True,
        sort_by=sort_by,
        sort_order=sort_order,
        unit=FIELD_UNIT_LABEL,
        total_production=safe_float(total_production, 2),
        total_area=safe_float(total_area, 2),
        aggregate_yield=safe_float((total_production / total_area) if total_area else None, 4),
        items=items,
    )


def get_state_detail(db: Session, state_id: int, top_limit: int = 10) -> StateDetailResponse:
    state = _resolve_state(db, state_id)

    with analytics_session(db):
        totals_df = get_state_totals_by_unit(state.state_name)
        diversity_df = calculate_state_crop_diversity(state.state_name)
        trend_df = get_annual_production_trends(state_name=state.state_name)
        seasons_df = get_seasonal_distribution(state_name=state.state_name)
        crops_df = get_state_crop_performance(state.state_name, limit=top_limit)
        districts_df = get_state_district_performance(state.state_name, limit=top_limit)
        summary_df = get_state_performance_summary(state_name=state.state_name)
        try:
            rainfall_profile = get_state_rainfall_profile(state.state_name)
        except ValueError:
            rainfall_profile = None

    field_totals = None
    coconut_totals = None
    if not totals_df.empty:
        for row in totals_df.to_dict(orient="records"):
            if to_native(row.get("yield_unit")) == FIELD_YIELD_UNIT and field_totals is None:
                field_totals = _unit_totals(row)
            elif to_native(row.get("yield_unit")) == COCONUT_YIELD_UNIT and coconut_totals is None:
                coconut_totals = _unit_totals(row)

    summary_row = summary_df.iloc[0].to_dict() if not summary_df.empty else {}

    diversity = None
    if not diversity_df.empty:
        row = diversity_df.iloc[0].to_dict()
        diversity = StateDiversitySummary(
            rank=None,
            crop_richness=int(to_native(row.get("crop_richness")) or 0),
            shannon_diversity_index=float(to_native(row.get("shannon_diversity_index")) or 0.0),
            effective_crops_count=float(to_native(row.get("effective_crops_count")) or 0.0),
            primary_crop=to_native(row.get("primary_crop")),
            total_cultivated_area=safe_float(row.get("total_cultivated_area"), 2),
        )

    first_year = None
    last_year = None
    if not totals_df.empty:
        first_years = [to_native(value) for value in totals_df["first_year"].tolist() if to_native(value) is not None]
        last_years = [to_native(value) for value in totals_df["last_year"].tolist() if to_native(value) is not None]
        first_year = min(first_years) if first_years else None
        last_year = max(last_years) if last_years else None

    coverage = StateDetailCoverage(
        first_year=first_year,
        last_year=last_year,
        record_count=int(to_native(summary_row.get("record_count")) or 0),
        district_count=int(to_native(summary_row.get("districts_count")) or 0),
        crop_count=int(to_native(summary_row.get("crop_diversity_count")) or 0),
    )

    top_crops = [
        CropRankingItem(
            rank=index,
            crop_id=int(to_native(row["crop_id"])),
            crop_name=str(to_native(row["crop_name"])),
            crop_category=to_native(row.get("crop_category")),
            metric="production",
            metric_value=safe_float(row.get("total_production"), 2),
            metric_unit="Tonnes",
            total_production=safe_float(row.get("total_production"), 2),
            total_area=safe_float(row.get("total_area"), 2),
            aggregate_yield=safe_float(row.get("aggregate_yield"), 4),
            observations=int(to_native(row.get("record_count")) or 0),
        )
        for index, row in enumerate(crops_df.to_dict(orient="records"), start=1)
    ]

    top_districts = [
        DistrictRankingItem(
            rank=index,
            district_id=int(to_native(row["district_id"])),
            district_name=str(to_native(row["district_name"])),
            state_id=state_id,
            state_name=state.state_name,
            total_production=safe_float(row.get("total_production"), 2),
            total_area=safe_float(row.get("total_area"), 2),
            aggregate_yield=safe_float(row.get("aggregate_yield"), 4),
            crop_count=int(to_native(row.get("crop_count")) or 0),
            record_count=int(to_native(row.get("record_count")) or 0),
        )
        for index, row in enumerate(districts_df.to_dict(orient="records"), start=1)
    ]

    rainfall = None
    if rainfall_profile is not None:
        rainfall = StateRainfallProfile(
            source_id=str(rainfall_profile.get("source_id") or "IMD"),
            geographic_resolution=RAINFALL_GEOGRAPHIC_RESOLUTION,
            mapping_note=RAINFALL_MAPPING_NOTE,
            mean_annual_mm=safe_float(rainfall_profile.get("mean_annual_mm"), 2),
            std_annual_mm=safe_float(rainfall_profile.get("std_annual_mm"), 2),
            cv_pct=safe_float(rainfall_profile.get("cv_pct"), 2),
            min_year=to_native(rainfall_profile.get("min_year")),
            min_rainfall=safe_float(rainfall_profile.get("min_rainfall"), 2),
            max_year=to_native(rainfall_profile.get("max_year")),
            max_rainfall=safe_float(rainfall_profile.get("max_rainfall"), 2),
        )

    return StateDetailResponse(
        state_id=state_id,
        state_name=state.state_name,
        coverage=coverage,
        field_crops=field_totals,
        coconut=coconut_totals,
        diversity=diversity,
        annual_trend=_annual_points(trend_df),
        seasonal_breakdown=_season_items(seasons_df),
        top_crops=top_crops,
        top_districts=top_districts,
        rainfall=rainfall,
        methodology=METHODOLOGY,
    )


DISTRICT_SORT_COLUMNS = {
    "production": "total_production",
    "area": "total_area",
    "yield": "aggregate_yield",
    "crop_count": "crop_count",
    "record_count": "record_count",
}


def get_districts(
    db: Session,
    state_id: Optional[int] = None,
    crop_id: Optional[int] = None,
    season: Optional[str] = None,
    start_year: Optional[int] = None,
    end_year: Optional[int] = None,
    sort_by: str = "production",
    sort_order: str = "desc",
    page: int = 1,
    page_size: int = 20,
) -> DistrictListResponse:
    state = _resolve_state(db, state_id) if state_id is not None else None
    crop = _resolve_crop(db, crop_id) if crop_id is not None else None
    year_range = _resolve_year_range(db, start_year, end_year)

    conditions = [AgriculturalRecord.yield_unit == FIELD_YIELD_UNIT]
    if state is not None:
        conditions.append(AgriculturalRecord.state_id == state.id)
    if crop is not None:
        conditions.append(AgriculturalRecord.crop_id == crop.id)
    else:
        conditions.append(AgriculturalRecord.crop_id.not_in(select(Crop.id).where(Crop.is_aggregate)))
    if season:
        conditions.append(AgriculturalRecord.season == season)
    if year_range:
        conditions.append(AgriculturalRecord.year >= year_range[0])
        conditions.append(AgriculturalRecord.year <= year_range[1])

    # Count distinct districts matching the filters (database-side, no table load).
    count_subquery = (
        select(District.id)
        .join(AgriculturalRecord, AgriculturalRecord.district_id == District.id)
        .where(*conditions)
        .group_by(District.id)
        .subquery()
    )
    total = int(db.execute(select(func.count()).select_from(count_subquery)).scalar_one() or 0)

    total_production = func.sum(AgriculturalRecord.production).label("total_production")
    total_area = func.sum(AgriculturalRecord.area).label("total_area")
    aggregate_yield = (
        func.sum(AgriculturalRecord.production) / func.nullif(func.sum(AgriculturalRecord.area), 0)
    ).label("aggregate_yield")
    crop_count = func.count(func.distinct(AgriculturalRecord.crop_id)).label("crop_count")
    record_count = func.count().label("record_count")

    sort_expression = {
        "production": total_production,
        "area": total_area,
        "yield": aggregate_yield,
        "crop_count": crop_count,
        "record_count": record_count,
    }[sort_by]
    ordering = (sort_expression.asc() if sort_order == "asc" else sort_expression.desc()).nulls_last()

    stmt = (
        select(
            District.id.label("district_id"),
            District.district_name,
            State.id.label("state_id"),
            State.state_name,
            total_production,
            total_area,
            aggregate_yield,
            crop_count,
            record_count,
        )
        .join(AgriculturalRecord, AgriculturalRecord.district_id == District.id)
        .join(State, AgriculturalRecord.state_id == State.id)
        .where(*conditions)
        .group_by(District.id, District.district_name, State.id, State.state_name)
        .order_by(ordering, State.state_name.asc(), District.district_name.asc())
        .offset((page - 1) * page_size)
        .limit(page_size)
    )

    rows = db.execute(stmt).mappings().all()
    items: List[DistrictRankingItem] = []
    for index, row in enumerate(rows, start=(page - 1) * page_size + 1):
        items.append(DistrictRankingItem(
            rank=index,
            district_id=int(to_native(row["district_id"])),
            district_name=str(to_native(row["district_name"])),
            state_id=int(to_native(row["state_id"])),
            state_name=str(to_native(row["state_name"])),
            total_production=safe_float(row.get("total_production"), 2),
            total_area=safe_float(row.get("total_area"), 2),
            aggregate_yield=safe_float(row.get("aggregate_yield"), 4),
            crop_count=int(to_native(row.get("crop_count")) or 0),
            record_count=int(to_native(row.get("record_count")) or 0),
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

    return DistrictListResponse(
        state_id=state_id,
        state_name=state.state_name if state else None,
        crop_id=crop_id,
        crop_name=crop.crop_name if crop else None,
        season=season,
        start_year=year_range[0] if year_range else None,
        end_year=year_range[1] if year_range else None,
        exclude_coconut=True,
        sort_by=sort_by,
        sort_order=sort_order,
        unit=FIELD_UNIT_LABEL,
        pagination=pagination,
        items=items,
    )


def get_diversity(db: Session) -> DiversityResponse:
    with analytics_session(db):
        df = calculate_state_crop_diversity()

    items = [
        DiversityItem(
            rank=index,
            state_id=int(to_native(row["state_id"])),
            state_name=str(to_native(row["state_name"])),
            crop_richness=int(to_native(row.get("crop_richness")) or 0),
            shannon_diversity_index=float(to_native(row.get("shannon_diversity_index")) or 0.0),
            effective_crops_count=float(to_native(row.get("effective_crops_count")) or 0.0),
            primary_crop=to_native(row.get("primary_crop")),
            total_cultivated_area=safe_float(row.get("total_cultivated_area"), 2),
        )
        for index, row in enumerate(df.to_dict(orient="records"), start=1)
    ]

    return DiversityResponse(
        methodology=(
            "Shannon diversity H' = -sum(p_i * ln(p_i)), where p_i is the share of "
            "cultivated area allocated to crop i. Effective crop count = exp(H'). "
            "Computed from area shares across the full historical record, excluding DES "
            "summary rows such as Total foodgrain."
        ),
        items=items,
    )


# ---------------------------------------------------------------------------
# Rainfall analytics
# ---------------------------------------------------------------------------

RAINFALL_SORT_COLUMNS = {
    "annual": "avg_annual_rainfall",
    "monsoon": "avg_monsoon_rainfall",
    "variability": "rainfall_variability_std",
    "cv": "cv_pct",
}


def get_rainfall_trends(
    db: Session,
    state_id: Optional[int] = None,
    start_year: Optional[int] = None,
    end_year: Optional[int] = None,
) -> RainfallTrendsResponse:
    state = _resolve_state(db, state_id) if state_id is not None else None
    year_range = _resolve_year_range(db, start_year, end_year, rainfall=True)

    with analytics_session(db):
        df = get_national_annual_rainfall_trends(
            state_name=state.state_name if state else None,
            year_range=year_range,
        )

    points = [
        RainfallTrendPoint(
            year=int(to_native(row["year"])),
            annual_rainfall_mm=safe_float(row.get("annual_rainfall"), 2),
            monsoon_rainfall_mm=safe_float(row.get("monsoon_rainfall"), 2),
            rabi_rainfall_mm=safe_float(row.get("rabi_rainfall"), 2),
            pre_monsoon_rainfall_mm=safe_float(row.get("pre_monsoon_rainfall"), 2),
            reporting_states=int(to_native(row.get("reporting_states")) or 0),
            lpa_deviation_mm=safe_float(row.get("lpa_deviation_mm"), 2),
            lpa_deviation_pct=safe_float(row.get("lpa_deviation_pct"), 2),
            annual_yoy_pct=safe_float(row.get("annual_yoy_pct"), 2),
            rainfall_category=to_native(row.get("rainfall_category")),
        )
        for row in df.to_dict(orient="records")
    ]

    if points:
        annual = [point.annual_rainfall_mm for point in points]
        usable = [(point.year, point.annual_rainfall_mm) for point in points if point.annual_rainfall_mm is not None]
        driest = min(usable, key=lambda item: item[1]) if usable else (None, None)
        wettest = max(usable, key=lambda item: item[1]) if usable else (None, None)
        driest_point = next((point for point in points if point.year == driest[0]), None)
        wettest_point = next((point for point in points if point.year == wettest[0]), None)
        summary = RainfallTrendSummary(
            time_period=f"{points[0].year} - {points[-1].year}",
            total_years=len(points),
            lpa_mm=safe_float(sum(value for value in annual if value is not None) / max(len([v for v in annual if v is not None]), 1), 2),
            mean_annual_rainfall_mm=safe_float(
                sum(value for value in annual if value is not None) / max(len([v for v in annual if v is not None]), 1), 2
            ),
            median_annual_rainfall_mm=safe_float(
                pd.Series([value for value in annual if value is not None]).median(), 2
            ),
            std_annual_rainfall_mm=safe_float(
                pd.Series([value for value in annual if value is not None]).std(), 2
            ),
            mean_monsoon_share_pct=safe_float(
                (sum(point.monsoon_rainfall_mm or 0 for point in points) /
                 sum(point.annual_rainfall_mm or 0 for point in points) * 100)
                if sum(point.annual_rainfall_mm or 0 for point in points) else None,
                2,
            ),
            driest_year=RainfallExtremeYear(
                year=driest[0],
                rainfall_mm=safe_float(driest[1], 2),
                deviation_pct=driest_point.lpa_deviation_pct if driest_point else None,
            ),
            wettest_year=RainfallExtremeYear(
                year=wettest[0],
                rainfall_mm=safe_float(wettest[1], 2),
                deviation_pct=wettest_point.lpa_deviation_pct if wettest_point else None,
            ),
            drought_years_count=sum(1 for point in points if point.rainfall_category == "Drought / Deficit"),
            excess_years_count=sum(1 for point in points if point.rainfall_category == "Excess / Flood"),
        )
    else:
        summary = RainfallTrendSummary(
            time_period="no data",
            total_years=0,
            driest_year=RainfallExtremeYear(),
            wettest_year=RainfallExtremeYear(),
            drought_years_count=0,
            excess_years_count=0,
        )

    return RainfallTrendsResponse(
        scope="state" if state else "national",
        state_id=state_id,
        state_name=state.state_name if state else None,
        start_year=year_range[0] if year_range else None,
        end_year=year_range[1] if year_range else None,
        lpa_basis=(
            "Long-period average is the unweighted mean of the annual series returned for the "
            "requested period and scope (not an area-weighted all-India rainfall index)."
        ),
        geographic_resolution=RAINFALL_GEOGRAPHIC_RESOLUTION,
        mapping_note=RAINFALL_MAPPING_NOTE,
        summary=summary,
        points=points,
    )


def get_rainfall_regions(
    db: Session,
    sort_by: str = "annual",
    sort_order: str = "desc",
) -> RainfallRegionsResponse:
    with analytics_session(db):
        df = get_state_rainfall_summary()

    if not df.empty:
        df = df.sort_values(
            by=RAINFALL_SORT_COLUMNS[sort_by],
            ascending=(sort_order == "asc"),
            na_position="last",
        ).reset_index(drop=True)

    items = [
        RainfallRegionItem(
            rank=index,
            state_id=int(to_native(row["state_id"])),
            state_name=str(to_native(row["state_name"])),
            avg_annual_rainfall_mm=safe_float(row.get("avg_annual_rainfall"), 2),
            avg_monsoon_rainfall_mm=safe_float(row.get("avg_monsoon_rainfall"), 2),
            avg_rabi_rainfall_mm=safe_float(row.get("avg_rabi_rainfall"), 2),
            avg_pre_monsoon_rainfall_mm=safe_float(row.get("avg_pre_monsoon_rainfall"), 2),
            rainfall_variability_std=safe_float(row.get("rainfall_variability_std"), 2),
            cv_pct=safe_float(row.get("cv_pct"), 2),
            first_year=to_native(row.get("first_year")),
            last_year=to_native(row.get("last_year")),
            years_recorded=int(to_native(row.get("years_recorded")) or 0),
            source_id=to_native(row.get("source_id")),
        )
        for index, row in enumerate(df.to_dict(orient="records"), start=1)
    ]

    return RainfallRegionsResponse(
        sort_by=sort_by,
        sort_order=sort_order,
        geographic_resolution=RAINFALL_GEOGRAPHIC_RESOLUTION,
        mapping_note=RAINFALL_MAPPING_NOTE,
        items=items,
    )


CORRELATION_CAVEATS = [
    "Correlation does not establish causation. Rainfall is one of many yield drivers.",
    "Irrigation, fertiliser use, seed choice, soil conditions, and farm management are not observed in this dataset.",
    "Rainfall is mapped from IMD meteorological subdivisions to states; district-level rainfall is unavailable.",
    "Pooled cross-state correlations can be confounded by spatial differences (Simpson's paradox); within-state temporal correlations are generally more interpretable.",
    "These are historical statistical associations, not forecasts or causal estimates.",
]

CORRELATION_LIMITATIONS = [
    "Rainfall and agricultural records are aligned only for complete harvest years in the overlap of both datasets; partial reporting years are excluded.",
    "Seasonal correlations pool all individual crops and exclude DES summary rows such as Total foodgrain.",
    "Region filters are supported at state level only for state-sensitivity analysis; the KrishInsights rainfall dataset has no district-level observations.",
    "Crop-specific correlations use the crop's established seasonal rainfall alignment (monsoon, rabi, or annual).",
]

DEFAULT_CORRELATION_CROPS = [
    "Rice", "Wheat", "Maize", "Jowar", "Bajra",
    "Arhar/Tur", "Gram", "Groundnut", "Cotton(lint)", "Sugarcane",
]


def get_rainfall_correlations(
    db: Session,
    scope: str = "seasonal",
    season: Optional[str] = None,
    crop_id: Optional[int] = None,
    crops: Optional[Iterable[str]] = None,
) -> RainfallCorrelationsResponse:
    seasonal_items: Optional[List[SeasonalCorrelationItem]] = None
    crop_items: Optional[List[CropCorrelationItem]] = None
    state_items: Optional[List[StateSensitivityItem]] = None

    with analytics_session(db):
        year_coverage = get_year_coverage()
        if scope in ("seasonal", "all"):
            seasonal_df = calculate_seasonal_correlations()
            if season:
                seasonal_df = seasonal_df[seasonal_df["season"] == season]
            seasonal_items = [
                SeasonalCorrelationItem(
                    relationship=str(to_native(row["relationship"])),
                    season=str(to_native(row["season"])),
                    sample_size=int(to_native(row.get("sample_size")) or 0),
                    pearson_r=float(to_native(row.get("pearson_r")) or 0.0),
                    pearson_p_value=float(to_native(row.get("pearson_p_value")) or 0.0),
                    spearman_rho=float(to_native(row.get("spearman_rho")) or 0.0),
                    spearman_p_value=float(to_native(row.get("spearman_p_value")) or 0.0),
                    significance_at_5pct=bool(to_native(row.get("significance_at_5pct"))),
                )
                for row in seasonal_df.to_dict(orient="records")
            ]

        if scope in ("crop", "all"):
            requested = [name for name in (crops or []) if name]
            crop_names = requested or DEFAULT_CORRELATION_CROPS
            existing = set(db.execute(
                select(Crop.crop_name).where(Crop.crop_name.in_(crop_names))
            ).scalars().all())
            missing = sorted(set(requested) - existing)
            if missing:
                raise InvalidFilterError(
                    "Some requested crops were not found.",
                    details=missing,
                )
            if requested and not existing:
                raise NotFoundError("None of the requested crops were found.")
            crop_names = [name for name in crop_names if name in existing]
            crop_df = calculate_crop_rainfall_correlations(top_crops=crop_names)
            crop_items = [
                CropCorrelationItem(
                    crop_name=str(to_native(row["crop_name"])),
                    crop_category=to_native(row.get("crop_category")),
                    aligned_rainfall=str(to_native(row.get("aligned_rainfall"))),
                    sample_size=int(to_native(row.get("sample_size")) or 0),
                    yield_pearson_r=float(to_native(row.get("yield_pearson_r")) or 0.0),
                    yield_pearson_p=float(to_native(row.get("yield_pearson_p")) or 0.0),
                    yield_spearman_rho=float(to_native(row.get("yield_spearman_rho")) or 0.0),
                    prod_pearson_r=float(to_native(row.get("prod_pearson_r")) or 0.0),
                    statistically_significant=bool(to_native(row.get("statistically_significant"))),
                )
                for row in crop_df.to_dict(orient="records")
            ]

        if scope in ("state", "all"):
            if crop_id is not None:
                target_crop = _resolve_crop(db, crop_id).crop_name
            else:
                target_crop = "Rice"
                exists = db.execute(select(Crop.id).where(Crop.crop_name == target_crop)).scalar_one_or_none()
                if exists is None:
                    raise NotFoundError("Default crop 'Rice' was not found; supply crop_id for state sensitivity.")
            state_df = calculate_state_level_rainfall_sensitivity(target_crop=target_crop)
            state_items = [
                StateSensitivityItem(
                    state_id=int(to_native(row["state_id"])),
                    state_name=str(to_native(row["state_name"])),
                    crop=str(to_native(row.get("crop")) or target_crop),
                    years_analyzed=int(to_native(row.get("years_analyzed")) or 0),
                    yield_pearson_r=float(to_native(row.get("yield_pearson_r")) or 0.0),
                    yield_spearman_rho=float(to_native(row.get("yield_spearman_rho")) or 0.0),
                    p_value=float(to_native(row.get("p_value")) or 0.0),
                    mean_monsoon_rainfall_mm=safe_float(row.get("mean_monsoon_rainfall"), 1),
                    mean_yield=safe_float(row.get("mean_yield"), 2),
                )
                for row in state_df.to_dict(orient="records")
            ]

    rain_min, rain_max = _rainfall_year_bounds(db)
    complete_years = [
        year for year in year_coverage.complete_years
        if rain_min is not None and rain_min <= year <= rain_max
    ]
    analysis_window = (
        f"{complete_years[0]}-{complete_years[-1]} (complete harvest years in the overlap of the "
        "crop-production and rainfall datasets)"
        if complete_years else "no complete harvest years"
    )
    return RainfallCorrelationsResponse(
        scope=scope,
        analysis_window=analysis_window,
        excluded_partial_years=year_coverage.partial_years,
        seasonal=seasonal_items,
        crop=crop_items,
        state=state_items,
        caveats=CORRELATION_CAVEATS,
        limitations=CORRELATION_LIMITATIONS,
    )
