# Machine Learning & Analytics Module (`ml/`)

> **Updated 2026-12-01 after fibre bale→tonne conversion, summary-row exclusion and partial-year handling.**

This directory houses the exploratory data analysis (EDA), statistical modeling, analytical engines, feature engineering pipelines, model training workflows, and evaluation artifacts for **KrishiInsights**.

---

## 1. Directory Structure

```text
ml/
├── notebooks/                     # Executed Jupyter analysis notebooks (Stage 4)
│   ├── 01_agricultural_eda.ipynb
│   ├── 02_crop_analysis.ipynb
│   ├── 03_regional_analysis.ipynb
│   ├── 04_rainfall_analysis.ipynb
│   ├── 05_rainfall_agriculture_relationship.ipynb
│   └── build_notebooks.py         # Automated execution & generator pipeline
├── reports/
│   └── figures/                   # 15 High-resolution generated publication charts
│       ├── agri_trends_production_area.png
│       ├── agri_national_yield_trend.png
│       ├── agri_seasonal_distribution.png
│       ├── agri_top_crops_production.png
│       ├── agri_top_crops_area.png
│       ├── agri_top_crops_yield.png
│       ├── agri_yield_distributions.png
│       ├── rainfall_115yr_trend.png
│       ├── rainfall_lpa_deviations.png
│       ├── rainfall_seasonal_breakdown.png
│       ├── rainfall_wettest_driest_states.png
│       ├── correlation_rice_monsoon_scatter.png
│       ├── correlation_paired_heatmap.png
│       ├── correlation_state_sensitivity_contrast.png
│       └── outliers_crop_yield_boxplots.png
├── src/
│   ├── analytics/                 # Core analytical computation modules
│   │   ├── data_scope.py          # Summary-row filter and partial-year detection
│   │   ├── agricultural_eda.py    # Descriptive stats, trends, seasonal aggregations
│   │   ├── crop_analysis.py       # Single-crop profiles, top-10 rankings, CV variability
│   │   ├── regional_analysis.py   # State summaries, multi-state comparison, Shannon diversity
│   │   ├── rainfall_analysis.py   # 115-yr trends, LPA deviations, wettest/driest states
│   │   ├── correlation_analysis.py# Paired seasonal, crop-specific, state sensitivity
│   │   └── outlier_analysis.py    # IQR & Z-score detection, anomaly classification
│   ├── database/
│   │   └── connection.py          # PostgreSQL connection pool & data loaders (DATABASE_URL from root .env)
│   └── visualization/             # High-resolution chart plotting engines
│       ├── agricultural_charts.py # Agricultural line, bar, KDE distribution charts
│       ├── rainfall_charts.py     # Meteorological series, LPA anomaly bars
│       ├── comparison_charts.py   # Scatter regressions, correlation heatmaps, boxplots
│       └── generate_all_figures.py# Driver script to render and save all 15 figures
├── tests/
│   └── test_analytics.py          # Unit & integration test suite (11 test cases)
├── requirements.txt               # Data science dependencies (Pandas, Scikit-learn, etc.)
└── README.md
```

---

## 2. Core Stage 4 Analytical Deliverables

### Analytical Modules (`ml/src/analytics/`)
0. **`data_scope.py`:** Defines `NON_AGGREGATE_CROP_FILTER`, which excludes the DES summary rows *Total foodgrain*, *Pulses total* and *Oilseeds total* (`crops.is_aggregate`) from every cross-crop aggregate. It also detects partial reporting years (2015), which are excluded from YoY changes, indices, CV, extremes and correlations.
1. **`agricultural_eda.py`:** Calculates descriptive statistics (mean, median, std, IQR, min, max) with strict unit isolation (Tonnes/Ha vs Nuts/Ha), annual aggregate trends, YoY growth percentages, and seasonal shares.
2. **`crop_analysis.py`:** Computes single-crop historical profiles, top 10 rankings by production, area, and yield, production variability ($CV\%$, complete years only), and smoothed-window growth/decline rankings. Fibre crops are in tonnes (converted from DES bales during preprocessing).
3. **`regional_analysis.py`:** Provides state-level performance leaderboards across 33 states/UTs, multi-state comparative queries, composite district rankings `(state_name, district_name)`, and Shannon Crop Diversity Index calculations.
4. **`rainfall_analysis.py`:** Analyzes 115 years of IMD meteorological data (1901–2015), calculates the Long Period Average of the national state-average series (LPA = 1,608.84 mm), categorizes drought (9) and excess (14) years, and ranks wettest vs driest states.
5. **`correlation_analysis.py`:** Measures paired seasonal correlations (Pearson $r$ and Spearman $\rho$) over the complete years 1997–2014 (partial 2015 excluded), crop-specific rainfall sensitivity, and state-level sensitivity divergence.
6. **`outlier_analysis.py`:** Implements Tukey's IQR and Z-score outlier detection, differentiating clerical data artifacts from authentic agro-climatic extremes.

### Executed Jupyter Notebooks (`ml/notebooks/`)
The five programmatic, self-contained notebooks can be rebuilt (outputs re-executed and saved) and then verified, from the repository root:
```bash
.venv/bin/python ml/notebooks/build_notebooks.py
.venv/bin/python scripts/test_execute_notebooks.py
```

### Visual Artifacts (`ml/reports/figures/`)
All 15 publication-grade figures can be generated from the repository root using:
```bash
.venv/bin/python ml/src/visualization/generate_all_figures.py
```
The trend charts cover the complete years 1997–2014. Key results are written up in `docs/AGRICULTURAL_ANALYSIS.md`, `docs/EDA_REPORT.md`, `docs/RAINFALL_ANALYSIS.md`, `docs/RAINFALL_AGRICULTURE_RELATIONSHIP.md`, `docs/REGIONAL_ANALYSIS.md` and `docs/STATISTICAL_FINDINGS.md`.

---

## 3. Running Analytics Tests

To execute the automated test suite verifying analytical formulas and database integration:
```bash
.venv/bin/python -m pytest ml/tests/test_analytics.py -v
```
*(11 tests pass as of 2026-12-01; together with `backend/tests`, 92 tests pass.)*
