"""
Which agricultural records belong in cross-crop statistics.

- DES summary rows ("Total foodgrain", "Pulses total", "Oilseeds total", flagged
  ``crops.is_aggregate``) repeat the production of the crops they sum, so every
  aggregate over several crops excludes them. They stay queryable on their own.
- A harvest year is partial when it holds fewer than half the median number of
  records per year (2015 in the DES release). Trend statistics such as variability,
  extremes and correlations use complete years only.
"""

from dataclasses import dataclass
from typing import List

from ml.src.database.connection import run_query

NON_AGGREGATE_CROP_FILTER = "a.crop_id NOT IN (SELECT id FROM crops WHERE is_aggregate)"
PARTIAL_YEAR_COVERAGE_RATIO = 0.5


@dataclass(frozen=True)
class YearCoverage:
    years: List[int]
    partial_years: List[int]

    @property
    def complete_years(self) -> List[int]:
        return [year for year in self.years if year not in self.partial_years]


def get_year_coverage() -> YearCoverage:
    counts = run_query(
        "SELECT year, COUNT(*) AS record_count FROM agricultural_records GROUP BY year ORDER BY year"
    )
    if counts.empty:
        return YearCoverage(years=[], partial_years=[])
    threshold = counts["record_count"].median() * PARTIAL_YEAR_COVERAGE_RATIO
    return YearCoverage(
        years=[int(year) for year in counts["year"]],
        partial_years=[int(year) for year in counts.loc[counts["record_count"] < threshold, "year"]],
    )


def get_partial_years() -> List[int]:
    return get_year_coverage().partial_years
