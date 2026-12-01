"""
KrishiInsights ML Module - Regional Agricultural Analysis
Provides state-wise and district-wise statistical comparisons from Neon.
Strictly preserves composite (state, district) identity to prevent district name collisions.
"""

from typing import Dict, Any, List, Optional, Tuple
import pandas as pd
import numpy as np
from ml.src.analytics.data_scope import NON_AGGREGATE_CROP_FILTER
from ml.src.database.connection import run_query

def get_state_performance_summary(
    crop_category: Optional[str] = None,
    exclude_coconut: bool = True,
    crop_name: Optional[str] = None,
    season: Optional[str] = None,
    year_range: Optional[Tuple[int, int]] = None,
    state_name: Optional[str] = None
) -> pd.DataFrame:
    """
    Computes macro agricultural performance for all 33 states/UTs:
    - Total production (Tonnes)
    - Total cultivated area (Hectares)
    - Aggregate yield (Sum(Prod)/Sum(Area) in Tonnes/Ha)
    - Crop diversity (Number of distinct crops cultivated)
    - Total observations

    Optional crop-category, crop, season, year-range, and single-state filters
    are used by the Stage 5 API. Defaults preserve the Stage 4 behaviour.
    """
    clauses = []
    params = {}
    if crop_category:
        clauses.append("AND c.crop_category = :category")
        params["category"] = crop_category
    if exclude_coconut:
        clauses.append("AND a.yield_unit = 'Tonnes/Hectare'")
    if crop_name:
        clauses.append("AND c.crop_name = :crop_name")
        params["crop_name"] = crop_name
    else:
        clauses.append(f"AND {NON_AGGREGATE_CROP_FILTER}")
    if season:
        clauses.append("AND a.season = :season")
        params["season"] = season
    if year_range:
        clauses.append("AND a.year >= :min_year AND a.year <= :max_year")
        params["min_year"] = year_range[0]
        params["max_year"] = year_range[1]
    if state_name:
        clauses.append("AND s.state_name = :state_name")
        params["state_name"] = state_name

    filter_clause = " ".join(clauses)

    sql = f"""
        SELECT 
            s.id as state_id,
            s.state_name,
            ROUND(SUM(a.production)::numeric, 2) as total_production,
            ROUND(SUM(a.area)::numeric, 2) as total_area,
            ROUND((SUM(a.production) / NULLIF(SUM(a.area), 0))::numeric, 4) as aggregate_yield,
            COUNT(DISTINCT a.crop_id) as crop_diversity_count,
            COUNT(DISTINCT a.district_id) as districts_count,
            COUNT(*) as record_count
        FROM agricultural_records a
        JOIN states s ON a.state_id = s.id
        JOIN crops c ON a.crop_id = c.id
        WHERE 1=1 {filter_clause}
        GROUP BY s.id, s.state_name
        ORDER BY total_production DESC;
    """
    return run_query(sql, params)

def compare_states(
    state_names: List[str],
    crop_name: Optional[str] = None,
    year_range: Optional[Tuple[int, int]] = (1997, 2015)
) -> pd.DataFrame:
    """
    Compares two or more states over a common time horizon.
    If crop_name is specified, compares that specific crop across the states.
    """
    crop_clause = (
        "AND c.crop_name = :crop_name" if crop_name
        else f"AND a.yield_unit = 'Tonnes/Hectare' AND {NON_AGGREGATE_CROP_FILTER}"
    )
    sql = f"""
        SELECT 
            s.state_name,
            a.year,
            ROUND(SUM(a.production)::numeric, 2) as production,
            ROUND(SUM(a.area)::numeric, 2) as area,
            ROUND((SUM(a.production) / NULLIF(SUM(a.area), 0))::numeric, 4) as aggregate_yield,
            COUNT(*) as records
        FROM agricultural_records a
        JOIN states s ON a.state_id = s.id
        JOIN crops c ON a.crop_id = c.id
        WHERE s.state_name IN :states
          AND a.year >= :min_yr AND a.year <= :max_yr
          {crop_clause}
        GROUP BY s.state_name, a.year
        ORDER BY a.year ASC, s.state_name ASC;
    """
    params = {
        "states": tuple(state_names),
        "min_yr": year_range[0] if year_range else 1997,
        "max_yr": year_range[1] if year_range else 2015
    }
    if crop_name:
        params["crop_name"] = crop_name
    return run_query(sql, params)

def get_top_producing_districts(
    crop_name: str,
    limit: int = 10
) -> pd.DataFrame:
    """
    Identifies top producing districts for a specific crop across India.
    Crucial: Districts are uniquely represented as (state_name, district_name)
    to prevent name collisions across state borders (e.g., Aurangabad, Bilaspur).
    """
    sql = """
        SELECT 
            s.state_name,
            d.district_name,
            ROUND(SUM(a.production)::numeric, 2) as total_production,
            ROUND(SUM(a.area)::numeric, 2) as total_area,
            ROUND((SUM(a.production) / NULLIF(SUM(a.area), 0))::numeric, 4) as aggregate_yield,
            MAX(a.yield_unit) as yield_unit,
            COUNT(*) as observations,
            MIN(a.year) as first_year,
            MAX(a.year) as last_year
        FROM agricultural_records a
        JOIN states s ON a.state_id = s.id
        JOIN districts d ON a.district_id = d.id
        JOIN crops c ON a.crop_id = c.id
        WHERE c.crop_name = :crop_name
        GROUP BY s.state_name, d.district_name
        ORDER BY total_production DESC
        LIMIT :limit;
    """
    return run_query(sql, {"crop_name": crop_name, "limit": limit})

def compare_districts(
    district_specs: List[Tuple[str, str]],
    crop_name: Optional[str] = None
) -> pd.DataFrame:
    """
    Compares specific districts specified as (state_name, district_name) tuples.
    Example: [('Uttar Pradesh', 'KANPUR NAGAR'), ('West Bengal', 'BURDWAN')]
    """
    # Build conditions
    clauses = []
    params = {}
    for i, (st, dist) in enumerate(district_specs):
        clauses.append(f"(s.state_name = :st_{i} AND d.district_name = :dist_{i})")
        params[f"st_{i}"] = st
        params[f"dist_{i}"] = dist

    where_dist = " OR ".join(clauses)
    crop_clause = (
        "AND c.crop_name = :crop_name" if crop_name
        else f"AND a.yield_unit = 'Tonnes/Hectare' AND {NON_AGGREGATE_CROP_FILTER}"
    )
    if crop_name:
        params["crop_name"] = crop_name

    sql = f"""
        SELECT 
            s.state_name,
            d.district_name,
            a.year,
            ROUND(SUM(a.production)::numeric, 2) as production,
            ROUND(SUM(a.area)::numeric, 2) as area,
            ROUND((SUM(a.production) / NULLIF(SUM(a.area), 0))::numeric, 4) as aggregate_yield
        FROM agricultural_records a
        JOIN states s ON a.state_id = s.id
        JOIN districts d ON a.district_id = d.id
        JOIN crops c ON a.crop_id = c.id
        WHERE ({where_dist}) {crop_clause}
        GROUP BY s.state_name, d.district_name, a.year
        ORDER BY a.year ASC, s.state_name, d.district_name;
    """
    return run_query(sql, params)

def calculate_state_crop_diversity(state_name: Optional[str] = None) -> pd.DataFrame:
    """
    Calculates agricultural crop diversity across Indian states:
    - Richness: Number of distinct crops grown
    - Relative Evenness: Shannon Diversity Index H' = -sum(p_i * ln(p_i))
      where p_i is the proportion of cultivated area allocated to crop i.

    ``state_name`` optionally restricts the calculation to one state (used by the
    state-detail API endpoint). Area is measured in hectares for both field and
    tree crops, so the area-share evenness metric remains unit-consistent.
    """
    state_clause = "AND s.state_name = :state_name" if state_name else ""
    sql = f"""
        SELECT 
            s.id as state_id,
            s.state_name,
            c.crop_name,
            SUM(a.area) as crop_area
        FROM agricultural_records a
        JOIN states s ON a.state_id = s.id
        JOIN crops c ON a.crop_id = c.id
        WHERE a.area > 0 AND {NON_AGGREGATE_CROP_FILTER} {state_clause}
        GROUP BY s.id, s.state_name, c.crop_name;
    """
    df = run_query(sql, {"state_name": state_name} if state_name else {})

    if df.empty:
        return pd.DataFrame(columns=[
            "state_id", "state_name", "crop_richness", "shannon_diversity_index",
            "effective_crops_count", "primary_crop", "total_cultivated_area",
        ])

    # Compute Shannon index per state in pandas
    results = []
    for (state_id, state), group in df.groupby(["state_id", "state_name"]):
        total_st_area = group["crop_area"].sum()
        p = group["crop_area"] / total_st_area
        shannon_h = -np.sum(p * np.log(p.replace(0, np.nan).dropna()))
        primary_crop = group.loc[group["crop_area"].idxmax()]["crop_name"]
        effective_crops = round(float(np.exp(shannon_h)), 2)
        results.append({
            "state_id": int(state_id),
            "state_name": state,
            "crop_richness": len(group),
            "shannon_diversity_index": round(float(shannon_h), 3),
            "effective_crops_count": effective_crops,
            "primary_crop": primary_crop,
            "total_cultivated_area": round(float(total_st_area), 2)
        })

    div_df = pd.DataFrame(results).sort_values(by="shannon_diversity_index", ascending=False).reset_index(drop=True)
    return div_df


def get_state_totals_by_unit(state_name: str) -> pd.DataFrame:
    """
    Returns per-unit totals for one state, keeping field crops (Tonnes/Hectare)
    and coconut (Nuts/Hectare) strictly separate in the response.
    """
    sql = f"""
        SELECT
            a.yield_unit,
            a.production_unit,
            COUNT(*) as record_count,
            MIN(a.year) as first_year,
            MAX(a.year) as last_year,
            COUNT(DISTINCT a.district_id) as district_count,
            COUNT(DISTINCT a.crop_id) as crop_count,
            ROUND(SUM(a.production)::numeric, 2) as total_production,
            ROUND(SUM(a.area)::numeric, 2) as total_area,
            ROUND((SUM(a.production) / NULLIF(SUM(a.area), 0))::numeric, 4) as aggregate_yield
        FROM agricultural_records a
        JOIN states s ON a.state_id = s.id
        WHERE s.state_name = :state_name
          AND {NON_AGGREGATE_CROP_FILTER}
        GROUP BY a.yield_unit, a.production_unit
        ORDER BY record_count DESC;
    """
    return run_query(sql, {"state_name": state_name})


def get_state_crop_performance(state_name: str, limit: int = 10) -> pd.DataFrame:
    """
    Top crops for one state by cumulative production, using the same aggregate
    yield definition (Sum(Production) / Sum(Area)) as the national rankings.
    """
    sql = f"""
        SELECT
            c.id as crop_id,
            c.crop_name,
            c.crop_category,
            ROUND(SUM(a.production)::numeric, 2) as total_production,
            ROUND(SUM(a.area)::numeric, 2) as total_area,
            ROUND((SUM(a.production) / NULLIF(SUM(a.area), 0))::numeric, 4) as aggregate_yield,
            a.yield_unit,
            COUNT(*) as record_count
        FROM agricultural_records a
        JOIN states s ON a.state_id = s.id
        JOIN crops c ON a.crop_id = c.id
        WHERE s.state_name = :state_name
          AND a.yield_unit = 'Tonnes/Hectare'
          AND {NON_AGGREGATE_CROP_FILTER}
        GROUP BY c.id, c.crop_name, c.crop_category, a.yield_unit
        ORDER BY total_production DESC
        LIMIT :limit;
    """
    return run_query(sql, {"state_name": state_name, "limit": limit})


def get_state_district_performance(state_name: str, limit: int = 10) -> pd.DataFrame:
    """
    District-level leaderboard within a state. Districts are identified by their
    composite ``(state_name, district_name)`` identity.
    """
    sql = f"""
        SELECT
            d.id as district_id,
            d.district_name,
            ROUND(SUM(a.production)::numeric, 2) as total_production,
            ROUND(SUM(a.area)::numeric, 2) as total_area,
            ROUND((SUM(a.production) / NULLIF(SUM(a.area), 0))::numeric, 4) as aggregate_yield,
            COUNT(DISTINCT a.crop_id) as crop_count,
            COUNT(*) as record_count
        FROM agricultural_records a
        JOIN states s ON a.state_id = s.id
        JOIN districts d ON a.district_id = d.id
        WHERE s.state_name = :state_name
          AND a.yield_unit = 'Tonnes/Hectare'
          AND {NON_AGGREGATE_CROP_FILTER}
        GROUP BY d.id, d.district_name
        ORDER BY total_production DESC
        LIMIT :limit;
    """
    return run_query(sql, {"state_name": state_name, "limit": limit})
