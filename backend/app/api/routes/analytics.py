"""Analytics HTTP routes (dashboard, crops, regions, rainfall)."""

from typing import List, Literal, Optional

from fastapi import APIRouter, Path, Query

from app.api.deps import DbSession
from app.schemas.analytics import (
    AnnualTrendsResponse,
    CropPerformanceResponse,
    CropRankingsResponse,
    DiversityResponse,
    DistrictListResponse,
    OverviewResponse,
    RainfallCorrelationsResponse,
    RainfallRegionsResponse,
    RainfallTrendsResponse,
    SeasonResponse,
    StateDetailResponse,
    StateListResponse,
)
from app.services import analytics_service

router = APIRouter(tags=["Analytics"])

@router.get(
    "/analytics/overview",
    response_model=OverviewResponse,
    summary="Overall agricultural statistics and dataset coverage",
)
def get_overview(db: DbSession) -> OverviewResponse:
    """Return dataset coverage, field-crop and coconut descriptive statistics, and seasonal shares."""
    return analytics_service.get_overview(db)


@router.get(
    "/analytics/trends/annual",
    response_model=AnnualTrendsResponse,
    summary="Year-wise production, area, and aggregate yield trends",
)
def get_annual_trends(
    db: DbSession,
    crop_id: Optional[int] = Query(None, ge=1),
    state_id: Optional[int] = Query(None, ge=1),
    season: Optional[str] = Query(None, min_length=1, max_length=30),
    start_year: Optional[int] = Query(None, ge=1901, le=2100, description="Inclusive start year."),
    end_year: Optional[int] = Query(None, ge=1901, le=2100, description="Inclusive end year."),
) -> AnnualTrendsResponse:
    """
    Field-crop trends only (Tonnes/Hectare). Aggregate yield is Sum(Production) /
    Sum(Area), never the mean of individual record yields.
    """
    return analytics_service.get_annual_trends(
        db,
        crop_id=crop_id,
        state_id=state_id,
        season=season,
        start_year=start_year,
        end_year=end_year,
    )


@router.get(
    "/analytics/seasons",
    response_model=SeasonResponse,
    summary="Seasonal production, area, and aggregate yield comparison",
)
def get_seasons(
    db: DbSession,
    crop_id: Optional[int] = Query(None, ge=1),
    state_id: Optional[int] = Query(None, ge=1),
    start_year: Optional[int] = Query(None, ge=1901, le=2100, description="Inclusive start year."),
    end_year: Optional[int] = Query(None, ge=1901, le=2100, description="Inclusive end year."),
) -> SeasonResponse:
    """Return seasonal performance for field crops (coconut excluded to preserve unit consistency)."""
    return analytics_service.get_seasons(
        db,
        crop_id=crop_id,
        state_id=state_id,
        start_year=start_year,
        end_year=end_year,
    )


@router.get(
    "/analytics/crops/rankings",
    response_model=CropRankingsResponse,
    summary="Crop rankings by production, area, or yield",
)
def get_crop_rankings(
    db: DbSession,
    metric: Literal["production", "area", "yield"] = Query("production"),
    limit: int = Query(10, ge=1, le=100),
    min_observations: int = Query(100, ge=1),
    crop_category: Optional[str] = Query(None, min_length=1, max_length=50),
) -> CropRankingsResponse:
    """Field-crop-only rankings; coconut (Nuts/Hectare) is never mixed into tonne-based rankings."""
    return analytics_service.get_crop_rankings(
        db,
        metric=metric,
        limit=limit,
        min_observations=min_observations,
        crop_category=crop_category,
    )


@router.get(
    "/analytics/crops/{crop_id}/performance",
    response_model=CropPerformanceResponse,
    summary="Historical performance profile for one crop",
)
def get_crop_performance(
    db: DbSession,
    crop_id: int = Path(..., ge=1),
    top_limit: int = Query(5, ge=1, le=20, description="Number of top states and districts to return."),
) -> CropPerformanceResponse:
    """Annual trend, seasonal breakdown, and top states/districts for the selected crop."""
    return analytics_service.get_crop_performance(db, crop_id, top_limit=top_limit)


@router.get(
    "/analytics/regions/states",
    response_model=StateListResponse,
    summary="State-level agricultural comparisons",
)
def get_states(
    db: DbSession,
    crop_category: Optional[str] = Query(None, min_length=1, max_length=50),
    crop_id: Optional[int] = Query(None, ge=1),
    season: Optional[str] = Query(None, min_length=1, max_length=30),
    start_year: Optional[int] = Query(None, ge=1901, le=2100, description="Inclusive start year."),
    end_year: Optional[int] = Query(None, ge=1901, le=2100, description="Inclusive end year."),
    sort_by: Literal["production", "area", "yield", "diversity"] = Query("production"),
    sort_order: Literal["asc", "desc"] = Query("desc"),
) -> StateListResponse:
    """Field-crop state leaderboard with optional crop, season, and year filters."""
    return analytics_service.get_states(
        db,
        crop_category=crop_category,
        crop_id=crop_id,
        season=season,
        start_year=start_year,
        end_year=end_year,
        sort_by=sort_by,
        sort_order=sort_order,
    )


@router.get(
    "/analytics/regions/states/{state_id}",
    response_model=StateDetailResponse,
    summary="Detailed agricultural statistics for one state",
)
def get_state_detail(
    db: DbSession,
    state_id: int = Path(..., ge=1),
    top_limit: int = Query(10, ge=1, le=25),
) -> StateDetailResponse:
    """Performance totals, diversity, trends, top crops/districts, and mapped rainfall profile."""
    return analytics_service.get_state_detail(db, state_id, top_limit=top_limit)


@router.get(
    "/analytics/regions/districts",
    response_model=DistrictListResponse,
    summary="Paginated district-level agricultural analysis",
)
def get_districts(
    db: DbSession,
    state_id: Optional[int] = Query(None, ge=1),
    crop_id: Optional[int] = Query(None, ge=1),
    season: Optional[str] = Query(None, min_length=1, max_length=30),
    start_year: Optional[int] = Query(None, ge=1901, le=2100, description="Inclusive start year."),
    end_year: Optional[int] = Query(None, ge=1901, le=2100, description="Inclusive end year."),
    sort_by: Literal["production", "area", "yield", "crop_count", "record_count"] = Query("production"),
    sort_order: Literal["asc", "desc"] = Query("desc"),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=200),
) -> DistrictListResponse:
    """District aggregates identified by composite (state, district) identity."""
    return analytics_service.get_districts(
        db,
        state_id=state_id,
        crop_id=crop_id,
        season=season,
        start_year=start_year,
        end_year=end_year,
        sort_by=sort_by,
        sort_order=sort_order,
        page=page,
        page_size=page_size,
    )


@router.get(
    "/analytics/regions/diversity",
    response_model=DiversityResponse,
    summary="State-level crop diversity (Shannon index)",
)
def get_diversity(db: DbSession) -> DiversityResponse:
    """Area-share Shannon diversity per state with effective crop count."""
    return analytics_service.get_diversity(db)


@router.get(
    "/analytics/rainfall/trends",
    response_model=RainfallTrendsResponse,
    summary="Historical annual and seasonal rainfall trends",
)
def get_rainfall_trends(
    db: DbSession,
    state_id: Optional[int] = Query(None, ge=1),
    start_year: Optional[int] = Query(None, ge=1901, le=2100, description="Inclusive start year."),
    end_year: Optional[int] = Query(None, ge=1901, le=2100, description="Inclusive end year."),
) -> RainfallTrendsResponse:
    """State-mapped IMD rainfall series; LPA departures are relative to the returned period."""
    return analytics_service.get_rainfall_trends(
        db,
        state_id=state_id,
        start_year=start_year,
        end_year=end_year,
    )


@router.get(
    "/analytics/rainfall/regions",
    response_model=RainfallRegionsResponse,
    summary="State-level rainfall comparisons",
)
def get_rainfall_regions(
    db: DbSession,
    sort_by: Literal["annual", "monsoon", "variability", "cv"] = Query("annual"),
    sort_order: Literal["asc", "desc"] = Query("desc"),
) -> RainfallRegionsResponse:
    """All states ranked by average rainfall metrics with geographic-resolution notes."""
    return analytics_service.get_rainfall_regions(db, sort_by=sort_by, sort_order=sort_order)


@router.get(
    "/analytics/rainfall/correlations",
    response_model=RainfallCorrelationsResponse,
    summary="Rainfall and agricultural performance relationships",
)
def get_rainfall_correlations(
    db: DbSession,
    scope: Literal["seasonal", "crop", "state", "all"] = Query("seasonal"),
    season: Optional[str] = Query(None, min_length=1, max_length=30),
    crop_id: Optional[int] = Query(None, ge=1, description="Crop used for state-level sensitivity (default Rice)."),
    crops: Optional[str] = Query(
        None,
        description="Comma-separated crop names for crop-scope correlations; defaults to the Stage 4 top-crop list.",
    ),
) -> RainfallCorrelationsResponse:
    """
    Pearson and Spearman associations over the complete harvest years (1997-2014; the
    partial 2015 sample is excluded). Correlation is not causation;
    every response includes the established methodological caveats.
    """
    crop_names: Optional[List[str]] = None
    if crops:
        crop_names = [name.strip() for name in crops.split(",") if name.strip()]
    return analytics_service.get_rainfall_correlations(
        db,
        scope=scope,
        season=season,
        crop_id=crop_id,
        crops=crop_names,
    )
