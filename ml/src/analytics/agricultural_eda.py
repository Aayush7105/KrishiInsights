"""
KrishiInsights ML Module - Agricultural Exploratory Data Analysis (EDA)
Calculates comprehensive national and macro-level agricultural statistics from Neon.
Strictly enforces unit isolation (Metric Tonnes vs Number of Nuts).
"""

from typing import Dict, Any, Optional, Tuple
import numpy as np
import pandas as pd
from ml.src.analytics.data_scope import NON_AGGREGATE_CROP_FILTER, get_partial_years
from ml.src.database.connection import run_query

def calculate_overall_summary_statistics() -> Dict[str, Any]:
    """
    Computes summary descriptive statistics for agricultural records.
    Separates field crops (Tonnes) from tree crops like Coconut (Nuts).
    """
    sql = f"""
        SELECT 
            COUNT(*) as total_records,
            COUNT(DISTINCT state_id) as num_states,
            COUNT(DISTINCT district_id) as num_districts,
            COUNT(DISTINCT crop_id) as num_crops,
            COUNT(DISTINCT season) as num_seasons,
            MIN(year) as min_year,
            MAX(year) as max_year
        FROM agricultural_records a
        WHERE {NON_AGGREGATE_CROP_FILTER};
    """
    meta_df = run_query(sql)
    meta = meta_df.iloc[0].to_dict()

    # Field crops statistics (Tonnes / Hectares)
    field_sql = f"""
        SELECT 
            'Field Crops (Tonnes)' as crop_group,
            COUNT(*) as count,
            ROUND(AVG(area)::numeric, 2) as mean_area,
            ROUND(PERCENTILE_CONT(0.5) WITHIN GROUP (ORDER BY area)::numeric, 2) as median_area,
            ROUND(STDDEV(area)::numeric, 2) as std_area,
            ROUND(MIN(area)::numeric, 2) as min_area,
            ROUND(MAX(area)::numeric, 2) as max_area,
            ROUND((PERCENTILE_CONT(0.75) WITHIN GROUP (ORDER BY area) - PERCENTILE_CONT(0.25) WITHIN GROUP (ORDER BY area))::numeric, 2) as iqr_area,
            ROUND(AVG(production)::numeric, 2) as mean_production,
            ROUND(PERCENTILE_CONT(0.5) WITHIN GROUP (ORDER BY production)::numeric, 2) as median_production,
            ROUND(STDDEV(production)::numeric, 2) as std_production,
            ROUND(MIN(production)::numeric, 2) as min_production,
            ROUND(MAX(production)::numeric, 2) as max_production,
            ROUND((PERCENTILE_CONT(0.75) WITHIN GROUP (ORDER BY production) - PERCENTILE_CONT(0.25) WITHIN GROUP (ORDER BY production))::numeric, 2) as iqr_production,
            ROUND(AVG(yield_amount)::numeric, 4) as mean_yield,
            ROUND(PERCENTILE_CONT(0.5) WITHIN GROUP (ORDER BY yield_amount)::numeric, 4) as median_yield,
            ROUND(STDDEV(yield_amount)::numeric, 4) as std_yield,
            ROUND(MIN(yield_amount)::numeric, 4) as min_yield,
            ROUND(MAX(yield_amount)::numeric, 4) as max_yield,
            ROUND((PERCENTILE_CONT(0.75) WITHIN GROUP (ORDER BY yield_amount) - PERCENTILE_CONT(0.25) WITHIN GROUP (ORDER BY yield_amount))::numeric, 4) as iqr_yield,
            ROUND(SUM(area)::numeric, 2) as total_area,
            ROUND(SUM(production)::numeric, 2) as total_production,
            ROUND((SUM(production) / NULLIF(SUM(area), 0))::numeric, 4) as aggregate_yield
        FROM agricultural_records a
        WHERE yield_unit = 'Tonnes/Hectare' AND {NON_AGGREGATE_CROP_FILTER};
    """
    field_df = run_query(field_sql)

    # Coconut statistics (Number of Nuts / Hectare)
    coconut_sql = f"""
        SELECT 
            'Coconut (Number of Nuts)' as crop_group,
            COUNT(*) as count,
            ROUND(AVG(area)::numeric, 2) as mean_area,
            ROUND(PERCENTILE_CONT(0.5) WITHIN GROUP (ORDER BY area)::numeric, 2) as median_area,
            ROUND(STDDEV(area)::numeric, 2) as std_area,
            ROUND(MIN(area)::numeric, 2) as min_area,
            ROUND(MAX(area)::numeric, 2) as max_area,
            ROUND((PERCENTILE_CONT(0.75) WITHIN GROUP (ORDER BY area) - PERCENTILE_CONT(0.25) WITHIN GROUP (ORDER BY area))::numeric, 2) as iqr_area,
            ROUND(AVG(production)::numeric, 2) as mean_production,
            ROUND(PERCENTILE_CONT(0.5) WITHIN GROUP (ORDER BY production)::numeric, 2) as median_production,
            ROUND(STDDEV(production)::numeric, 2) as std_production,
            ROUND(MIN(production)::numeric, 2) as min_production,
            ROUND(MAX(production)::numeric, 2) as max_production,
            ROUND((PERCENTILE_CONT(0.75) WITHIN GROUP (ORDER BY production) - PERCENTILE_CONT(0.25) WITHIN GROUP (ORDER BY production))::numeric, 2) as iqr_production,
            ROUND(AVG(yield_amount)::numeric, 2) as mean_yield,
            ROUND(PERCENTILE_CONT(0.5) WITHIN GROUP (ORDER BY yield_amount)::numeric, 2) as median_yield,
            ROUND(STDDEV(yield_amount)::numeric, 2) as std_yield,
            ROUND(MIN(yield_amount)::numeric, 2) as min_yield,
            ROUND(MAX(yield_amount)::numeric, 2) as max_yield,
            ROUND((PERCENTILE_CONT(0.75) WITHIN GROUP (ORDER BY yield_amount) - PERCENTILE_CONT(0.25) WITHIN GROUP (ORDER BY yield_amount))::numeric, 2) as iqr_yield,
            ROUND(SUM(area)::numeric, 2) as total_area,
            ROUND(SUM(production)::numeric, 2) as total_production,
            ROUND((SUM(production) / NULLIF(SUM(area), 0))::numeric, 4) as aggregate_yield
        FROM agricultural_records a
        WHERE yield_unit = 'Nuts/Hectare' AND {NON_AGGREGATE_CROP_FILTER};
    """
    coconut_df = run_query(coconut_sql)

    return {
        "metadata": meta,
        "field_crops": field_df.iloc[0].to_dict(),
        "coconut": coconut_df.iloc[0].to_dict()
    }

def get_annual_production_trends(
    unit_filter: str = "Tonnes/Hectare",
    crop_name: Optional[str] = None,
    state_name: Optional[str] = None,
    season: Optional[str] = None,
    year_range: Optional[Tuple[int, int]] = None
) -> pd.DataFrame:
    """
    Calculates annual total production, total cultivated area, and mathematically
    sound aggregate yield (Sum(Production) / Sum(Area)) from 1997 to 2015.
    Also computes year-over-year (YoY) percentage changes and indices, which are
    null wherever they would compare against a partial reporting year.

    Optional filters (used by the Stage 5 API) narrow the aggregation by crop,
    state, season, or harvest-year range while preserving the default Stage 4
    behaviour when no filters are supplied.
    """
    joins = ""
    where = "WHERE a.yield_unit = :unit"
    params: Dict[str, Any] = {"unit": unit_filter}

    if crop_name:
        joins += "\n        JOIN crops c ON a.crop_id = c.id"
        where += " AND c.crop_name = :crop_name"
        params["crop_name"] = crop_name
    else:
        where += f" AND {NON_AGGREGATE_CROP_FILTER}"
    if state_name:
        joins += "\n        JOIN states s ON a.state_id = s.id"
        where += " AND s.state_name = :state_name"
        params["state_name"] = state_name
    if season:
        where += " AND a.season = :season"
        params["season"] = season
    if year_range:
        where += " AND a.year >= :min_year AND a.year <= :max_year"
        params["min_year"] = year_range[0]
        params["max_year"] = year_range[1]

    sql = f"""
        SELECT 
            a.year,
            ROUND(SUM(a.production)::numeric, 2) as total_production,
            ROUND(SUM(a.area)::numeric, 2) as total_area,
            ROUND((SUM(a.production) / NULLIF(SUM(a.area), 0))::numeric, 4) as aggregate_yield,
            COUNT(*) as record_count
        FROM agricultural_records a
        {joins}
        {where}
        GROUP BY a.year
        ORDER BY a.year ASC;
    """
    df = run_query(sql, params)

    yoy_columns = ["production_yoy_pct", "area_yoy_pct", "yield_yoy_pct"]
    index_columns = ["production_index_1997", "area_index_1997", "yield_index_1997"]
    if df.empty:
        for column in yoy_columns + index_columns:
            df[column] = pd.Series(dtype="float64")
        df["is_partial_year"] = pd.Series(dtype="bool")
        return df

    df["is_partial_year"] = df["year"].isin(get_partial_years())

    df["production_yoy_pct"] = df["total_production"].pct_change() * 100
    df["area_yoy_pct"] = df["total_area"].pct_change() * 100
    df["yield_yoy_pct"] = df["aggregate_yield"].pct_change() * 100

    # Indices are relative to the first complete year in the returned series
    # (1997 for the unfiltered national series; the filtered start year otherwise).
    complete = df[~df["is_partial_year"]]
    base = (complete if not complete.empty else df).iloc[0]
    df["production_index_1997"] = (df["total_production"] / base["total_production"] * 100) if base["total_production"] else np.nan
    df["area_index_1997"] = (df["total_area"] / base["total_area"] * 100) if base["total_area"] else np.nan
    df["yield_index_1997"] = (df["aggregate_yield"] / base["aggregate_yield"] * 100) if base["aggregate_yield"] else np.nan

    # A partial year compared with a complete one shows a coverage gap, not a real change.
    touches_partial = df["is_partial_year"] | df["is_partial_year"].shift(fill_value=False)
    df.loc[touches_partial, yoy_columns] = np.nan
    df.loc[df["is_partial_year"], index_columns] = np.nan

    return df

def get_seasonal_distribution(
    exclude_coconut: bool = True,
    crop_name: Optional[str] = None,
    state_name: Optional[str] = None,
    year_range: Optional[Tuple[int, int]] = None
) -> pd.DataFrame:
    """
    Compares agricultural performance across Kharif, Rabi, Summer, Autumn, Winter, and Whole Year.
    Whole Year records are cataloged as separate non-seasonal administrative submissions.

    Optional crop, state, and year-range filters are used by the Stage 5 API.
    """
    unit_clause = "AND a.yield_unit = 'Tonnes/Hectare'" if exclude_coconut else ""
    joins = ""
    params: Dict[str, Any] = {}

    if crop_name:
        joins += "\n        JOIN crops c ON a.crop_id = c.id"
        unit_clause += " AND c.crop_name = :crop_name"
        params["crop_name"] = crop_name
    else:
        unit_clause += f" AND {NON_AGGREGATE_CROP_FILTER}"
    if state_name:
        joins += "\n        JOIN states s ON a.state_id = s.id"
        unit_clause += " AND s.state_name = :state_name"
        params["state_name"] = state_name
    if year_range:
        unit_clause += " AND a.year >= :min_year AND a.year <= :max_year"
        params["min_year"] = year_range[0]
        params["max_year"] = year_range[1]

    sql = f"""
        SELECT 
            a.season,
            COUNT(*) as record_count,
            ROUND(SUM(a.production)::numeric, 2) as total_production,
            ROUND(SUM(a.area)::numeric, 2) as total_area,
            ROUND((SUM(a.production) / NULLIF(SUM(a.area), 0))::numeric, 4) as aggregate_yield,
            COUNT(DISTINCT a.crop_id) as distinct_crops,
            COUNT(DISTINCT a.state_id) as distinct_states
        FROM agricultural_records a
        {joins}
        WHERE 1=1 {unit_clause}
        GROUP BY a.season
        ORDER BY total_production DESC;
    """
    df = run_query(sql, params)
    if df.empty:
        df["production_share_pct"] = pd.Series(dtype="float64")
        df["area_share_pct"] = pd.Series(dtype="float64")
        return df

    total_prod = df["total_production"].sum()
    total_area = df["total_area"].sum()
    df["production_share_pct"] = (df["total_production"] / total_prod * 100) if total_prod else np.nan
    df["area_share_pct"] = (df["total_area"] / total_area * 100) if total_area else np.nan
    return df

def get_yearly_record_distribution() -> pd.DataFrame:
    """Returns number of observations recorded per harvest year."""
    sql = """
        SELECT 
            year,
            COUNT(*) as record_count,
            COUNT(DISTINCT state_id) as states_reporting,
            COUNT(DISTINCT district_id) as districts_reporting,
            COUNT(DISTINCT crop_id) as crops_reported
        FROM agricultural_records
        GROUP BY year
        ORDER BY year ASC;
    """
    return run_query(sql)
