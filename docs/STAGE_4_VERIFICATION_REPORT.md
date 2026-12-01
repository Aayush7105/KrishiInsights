# KrishiInsights — Stage 4 Independent Verification and Quality Audit Report

> **Updated 2026-12-01 after fibre bale→tonne conversion, summary-row exclusion and partial-year handling.** Sections 1–6 reflect the re-audit run on 2026-12-01; the original November 18 findings are kept in §7.

> **Project Title:** KrishiInsights — An Agricultural Data Analytics and Crop Yield Intelligence Platform Using Machine Learning  
> **Academic Context:** Final-Year B.Tech Computer Science Project  
> **Stage Audited:** Stage 4 — Exploratory Data Analysis & Statistical Analysis  
> **Database Audited:** Local PostgreSQL 17 (`krishiinsights_db` on `localhost:5432`, connection from the root `.env`). The original audit ran against Neon.  
> **Original Audit Date:** November 18, 2026 · **Re-audit Date:** December 1, 2026  
> **Audit Status:** **PASS** (data-correctness fixes applied, outputs regenerated)

---

## 1. Executive Summary & Verification Verdict

### 1.1 Final Verification Verdict
$$\mathbf{VERDICT: \quad PASS}$$

A data-correctness review found three issues that changed published Stage 4 numbers:
1. **Fibre units:** DES reports Cotton(lint), Jute, Mesta, Jute & mesta and Sannhamp in **bales**, but these were stored and summed as tonnes. They are now converted in `scripts/preprocess_data.py` (170 kg/bale for cotton lint, 180 kg/bale for the others).
2. **Summary rows:** *Total foodgrain*, *Pulses total* and *Oilseeds total* are DES subtotals, not crops. They are now flagged `crops.is_aggregate` and excluded from every cross-crop aggregate (`ml/src/analytics/data_scope.py`).
3. **Partial year:** 2015 holds 561 records from 2 states. It is now detected from the data and excluded from YoY changes, indices, CV, extremes, growth windows and correlations (correlation window 1997–2014).

The processed CSVs were regenerated, the database re-ingested, and all 15 figures and 5 notebooks rebuilt. Every Stage 4 report was rewritten from the regenerated output, and the audit scripts were re-run.

### 1.2 Master Verification Scorecard

| Evaluation Dimension | Standard / Invariant | Status | Evidence (2026-12-01) |
| :--- | :--- | :---: | :--- |
| **Database Connectivity** | Analytics run against the configured PostgreSQL | **PASS** | `scripts/audit_stage4_db.py`: `krishiinsights_db` on localhost; 33 states, 652 districts, 124 crop rows (3 flagged `is_aggregate`), 242,296 agricultural and 3,772 rainfall records. |
| **Data Integrity** | Zero invalid areas, productions or yields | **PASS** | 241,416 non-summary records (239,458 field, 1,958 coconut) with 0 invalid area/production/yield rows and 0 unknown units. |
| **No Double Counting** | No summary rows in aggregates | **PASS** | 0 "total" district rows; 880 DES summary-crop rows (Oilseeds total 426, Pulses total 266, Total foodgrain 188) excluded by `NON_AGGREGATE_CROP_FILTER`. |
| **Unit Isolation** | Field crops (Tonnes/Ha) separate from Coconut (Nuts/Ha); fibres in tonnes | **PASS** | Cotton(lint) aggregate yield 0.3225 T/Ha, Jute 2.2192 T/Ha. |
| **Partial-Year Handling** | Partial years excluded from trend statistics | **PASS** | `get_partial_years()` returns `[2015]`; 2015 YoY and index are null in the trend output. |
| **Yield Formulation** | $\sum P / \sum A$, never mean of ratios | **PASS** | §3.1. |
| **Independent Recalculation** | SQL top-10 matches the Python module | **PASS** | `scripts/audit_statistical_calculations.py`: "Top 10 crop ordering matches the Python module: True". |
| **Notebook Reproduction** | All 5 notebooks execute from scratch | **PASS** | `scripts/test_execute_notebooks.py`: 23 code cells, 0 errors. |
| **Figures** | 15 figures regenerated at 300 DPI | **PASS** | §5. |
| **Automated Testing** | All suites pass | **PASS** | `pytest backend/tests ml/tests`: **92 passed**. |
| **Documentation Fidelity** | Every reported number matches script/notebook output | **PASS** | All Stage 4 reports rewritten from regenerated output on 2026-12-01. |

---

## 2. Database Verification & Invariant Audit

### 2.1 Database Invariants (non-summary records)

```sql
SELECT 
    COUNT(*) as total_records,
    COUNT(*) FILTER (WHERE area IS NULL OR area <= 0) as invalid_area_count,
    COUNT(*) FILTER (WHERE production IS NULL OR production < 0) as invalid_prod_count,
    COUNT(*) FILTER (WHERE yield_amount IS NULL OR yield_amount < 0) as invalid_yield_count,
    COUNT(*) FILTER (WHERE yield_unit = 'Tonnes/Hectare') as field_crops_count,
    COUNT(*) FILTER (WHERE yield_unit = 'Nuts/Hectare') as coconut_count,
    COUNT(*) FILTER (WHERE yield_unit NOT IN ('Tonnes/Hectare', 'Nuts/Hectare')) as unknown_unit_count
FROM agricultural_records a
WHERE a.crop_id NOT IN (SELECT id FROM crops WHERE is_aggregate);
```

**Audit Query Results:**
- `total_records`: **241,416**
- `invalid_area_count`: **0**
- `invalid_prod_count`: **0**
- `invalid_yield_count`: **0**
- `field_crops_count`: **239,458**
- `coconut_count`: **1,958**
- `unknown_unit_count`: **0**

### 2.2 Double-Counting Prevention Audit
- **District-level totals:** A query for district names such as `Total`, `State Total`, `All Districts` and `Entire State` returns zero rows.
- **Crop-level totals:** The previous audit missed DES summary crops. `crops.is_aggregate` now flags *Oilseeds total* (426 records), *Pulses total* (266) and *Total foodgrain* (188). They stay queryable on their own but are excluded from every multi-crop aggregate, which previously counted foodgrains, pulses and oilseeds twice.

### 2.3 Rainfall Invariants (`scripts/audit_rainfall.py`)
3,772 records for 1901–2015 and 33 states, a single source (`IMD`), 0 nulls in any seasonal column, and 0 duplicate state-years. No rainfall column exists in `agricultural_records`, so there is no fabricated district-level rainfall.

---

## 3. Statistical Methodology Audit

### 3.1 Aggregate Weighted Yield vs Arithmetic Mean Distortion
Calculating the arithmetic mean of record yields ($\frac{1}{N}\sum \text{Yield}_i$) biases yield upward. The audit compares it with the aggregate ratio (field crops, DES summary rows excluded):

| Harvest Year | Aggregate Yield (T/Ha) | Unweighted Mean Yield (T/Ha) | Upward Bias (T/Ha) | Bias % |
| :---: | :---: | :---: | :---: | :---: |
| **1997** | 3.0774 | 4.0819 | +1.0044 | **+32.64%** |
| **2002** | 3.4069 | 3.9796 | +0.5727 | **+16.81%** |
| **2008** | 3.8400 | 4.4144 | +0.5744 | **+14.96%** |
| **2013** | 4.7068 | 4.9288 | +0.2220 | **+4.72%** |

*Verification:* All SQL queries, analytics modules and notebooks compute the weighted aggregate ratio.

### 3.2 Agro-Meteorological Correlation & Simpson's Paradox (1997–2014)
1. **Pooled negative:** Monsoon rainfall vs Kharif yield across all states gives $r = -0.2029$ ($p = 5.85 \times 10^{-6}$), previously $-0.1364$. This is a between-state effect: irrigated, low-rainfall states out-yield high-rainfall states.
2. **Within-state positive:** Seven states have significant positive rice–monsoon correlations: Rajasthan ($r = +0.7340$, $p = 0.0028$), Madhya Pradesh ($+0.7231$, $p = 0.0023$), Chhattisgarh ($+0.5881$, $p = 0.0211$), Telangana ($+0.5668$, $p = 0.0177$), Gujarat ($+0.5429$, $p = 0.0365$), Karnataka ($+0.5235$, $p = 0.0258$) and Odisha ($+0.5053$, $p = 0.0385$; previously $+0.5233$).
3. **Negative:** West Bengal ($r = -0.5857$, $p = 0.0107$) is the only significantly negative state.
4. **No significant link:** Punjab ($+0.2553$, $p = 0.3066$), Uttar Pradesh ($+0.1419$, $p = 0.5744$) and Haryana ($-0.2772$, $p = 0.2987$).
5. **Crop-level pooled correlations:** None is significantly positive (Wheat $-0.4695$, Bajra $-0.3685$). The earlier report's positive crop coefficients were not reproducible and have been replaced.

### 3.3 Shannon Diversity Index ($H'$)
$$H' = -\sum_{i=1}^{S} p_i \ln(p_i), \quad p_i = \frac{\text{Area}_i}{\sum \text{Area}}, \quad \text{Effective crops} = e^{H'}$$
- **Most diversified:** Karnataka ($H' = 2.991$, 19.91 effective crops).
- **Least diversified:** Tripura ($H' = 0.455$, rice 92.93% of area). Punjab: $H' = 1.186$, with wheat (49.04%) and rice (37.96%) covering 87.00% of area. The earlier values (Karnataka 2.84, Punjab 1.24) were not reproducible.

### 3.4 Outlier Detection
- **IQR rule:** $[Q_1 - 1.5 \times \text{IQR}, Q_3 + 1.5 \times \text{IQR}]$. Rice: $Q_1 = 1.27$, $Q_3 = 2.57$, upper bound $4.50$ T/Ha, with 153 outliers (1.01% of 15,081 records).
- **Clerical artifacts:** 18 records (area $< 5$ ha, yield $> 50$ T/Ha, excluding Sugarcane, Banana, Sweet potato and Tapioca); previously 20.
- **Crop failures:** 1,000 records (area $> 500$ ha, yield $< 0.05$ T/Ha). The previous report gave 878 under thresholds the code does not use.

---

## 4. Notebook Reproduction & Execution Audit

The notebooks were rebuilt with `python ml/notebooks/build_notebooks.py` (saved outputs reflect the corrected data) and then re-executed cell-by-cell in isolated namespaces with `scripts/test_execute_notebooks.py`:

| Notebook File | Content | Code Cells | Errors | Status |
| :--- | :--- | :---: | :---: | :---: |
| `01_agricultural_eda.ipynb` | Metadata, summary statistics, annual trends (with `is_partial_year`), seasonal breakdown, yearly record density | 5 | **0** | **PASS** |
| `02_crop_analysis.ipynb` | Rice profile, top-10 rankings, growth/decline | 4 | **0** | **PASS** |
| `03_regional_analysis.ipynb` | State summary, state comparison, top wheat districts, Shannon diversity | 5 | **0** | **PASS** |
| `04_rainfall_analysis.ipynb` | 115-year summary, LPA anomalies, wettest/driest states | 4 | **0** | **PASS** |
| `05_rainfall_agriculture_relationship.ipynb` | Seasonal, crop and state correlations; outlier classification (DES summary rows excluded) | 5 | **0** | **PASS** |

**Summary:** 23 code cells across 5 notebooks executed with **0 errors**.

---

## 5. Chart & Visualization Audit

All 15 figures were regenerated with `python ml/src/visualization/generate_all_figures.py` and saved to `ml/reports/figures/` at 300 DPI:

| Figure Filename | Content | File Size |
| :--- | :--- | :---: |
| `agri_trends_production_area.png` | Production (MT) and area (MHa), 1997–2014 | 334 KB |
| `agri_national_yield_trend.png` | Aggregate yield (T/Ha) with 3-year moving average, 1997–2014 | 238 KB |
| `agri_seasonal_distribution.png` | Production share and area by season | 248 KB |
| `agri_top_crops_production.png` | Top 10 crops by production (MT) | 124 KB |
| `agri_top_crops_area.png` | Top 10 crops by area (MHa) | 131 KB |
| `agri_top_crops_yield.png` | Top 10 crops by aggregate yield (T/Ha) | 127 KB |
| `agri_yield_distributions.png` | Rice, Wheat, Sugarcane, Maize yield distributions | 481 KB |
| `outliers_crop_yield_boxplots.png` | Yield boxplots incl. Cotton(lint) in tonnes | 128 KB |
| `rainfall_115yr_trend.png` | 115-year annual rainfall and LPA | 501 KB |
| `rainfall_lpa_deviations.png` | LPA departure bars | 128 KB |
| `rainfall_seasonal_breakdown.png` | Seasonal rainfall components | 194 KB |
| `rainfall_wettest_driest_states.png` | Wettest vs driest states | 183 KB |
| `correlation_paired_heatmap.png` | Paired seasonal Pearson/Spearman matrix, 1997–2014 | 181 KB |
| `correlation_state_sensitivity_contrast.png` | Rice–monsoon $r$ for 10 key states | 125 KB |
| `correlation_rice_monsoon_scatter.png` | Kharif rice yield vs monsoon rainfall, state-years 1997–2014 | 352 KB |

Two visualization fixes were made in this re-audit. The two trend charts now omit the partial 2015 year, which had shown a false collapse to about 7 MT, and take their title year range from the data. The rice–monsoon scatter now uses the same complete-year window as the correlation module.

---

## 6. Automated Testing & Audit Scripts

| Command | Result (2026-12-01) |
| :--- | :--- |
| `.venv/bin/python -m pytest backend/tests ml/tests -q` | **92 passed** (81 backend, 11 ML) |
| `.venv/bin/python scripts/audit_statistical_calculations.py` | All checks pass; independent top-10 matches module |
| `.venv/bin/python scripts/audit_stage4_db.py` | Connected; row counts as in §1.2 |
| `.venv/bin/python scripts/audit_rainfall.py` | All rainfall invariants hold |
| `.venv/bin/python scripts/test_execute_notebooks.py` | 5/5 notebooks, 0 errors |

The audit scripts were updated as part of the re-audit. `audit_statistical_calculations.py` now applies the summary-row filter in its independent SQL and reports the flagged crops and partial years. `audit_stage4_db.py` accepts either local PostgreSQL or Neon instead of failing on localhost.

---

## 7. Categorized Audit Findings & Remediation Log

| Finding ID | Severity | Category | Description | Remediation Applied | Status |
| :---: | :---: | :---: | :--- | :--- | :---: |
| **AUD-01** | **High** | Schema Mismatch | `rainfall_records` query referenced a non-existent `source_subdivision` column (actual: `source_id`). | Queries updated to use `source_id`. | **RESOLVED** (Nov 18) |
| **AUD-02** | **Medium** | API Contract | `get_crop_growth_and_decline_rankings()` lacked `limit` and returned different keys than the notebooks expected. | Added `limit` and both key names. | **RESOLVED** (Nov 18) |
| **AUD-03** | **Medium** | Missing Fields | `calculate_state_crop_diversity()` lacked `effective_crops_count` and `primary_crop`. | Added both. | **RESOLVED** (Nov 18) |
| **AUD-04** | **Medium** | Dictionary Structure | `get_rainfall_summary_statistics()` lacked nested keys used by notebooks. | Nested and flat structures returned. | **RESOLVED** (Nov 18) |
| **AUD-05** | **Medium** | Column Aliasing | `outlier_analysis.py` assumed a `yield` column. | Accepts `yield`/`yield_amount`, `year`/`crop_year`, `season`/`season_name`. | **RESOLVED** (Nov 18) |
| **AUD-06** | **Low** | Report Sync | Reports cited foodgrain-only figures. | Reports synchronised via `scripts/sync_report_statistics.py`. That script hardcoded the pre-fix values and was removed on Dec 1. | **SUPERSEDED** (Dec 1) |
| **AUD-07** | **High** | Units | Fibre crops reported in bales were summed as tonnes, putting Cotton(lint) and Jute in the top-10 by production and Jute in the top-10 by yield (12.33 T/Ha). | Converted to tonnes in preprocessing (170/180 kg per bale); data re-ingested. | **RESOLVED** (Dec 1) |
| **AUD-08** | **High** | Double Counting | DES summary crops (Total foodgrain, Pulses total, Oilseeds total) were included in national aggregates. | `crops.is_aggregate` flag plus `NON_AGGREGATE_CROP_FILTER` in every aggregate. | **RESOLVED** (Dec 1) |
| **AUD-09** | **High** | Partial Year | 2015 (561 records, 2 states) entered YoY changes, CVs and extremes (e.g. Rice CV 25.69%, "lowest year 2015"). | Partial years detected from the data and excluded; Rice CV now 12.08%. | **RESOLVED** (Dec 1) |
| **AUD-10** | **Medium** | Report Fidelity | Several report tables (crop correlations, district leaders, diversity, CV, growth, wettest/driest states) did not match any script output. | All reports rewritten from regenerated notebook and script output. | **RESOLVED** (Dec 1) |

---

## 8. Architectural Alignment with AGENTS.md

1. **Data Analytics as Primary Focus:** Descriptive statistics, regional comparisons and rainfall analysis are standalone analytical assets.
2. **Raw Data Immutability:** `datasets/raw/` is untouched; unit conversion happens in preprocessing into `datasets/processed/`.
3. **Unit Transparency:** Field crops in tonnes (fibres converted from bales), Coconut in nuts, kept separate.
4. **Target Leakage Prevention Recognized:** `Production` is never a predictor for `Yield`.
5. **Correlation $\ne$ Causation Respected:** Caveats accompany every rainfall correlation.

---

## 9. Performance

Query timings were not re-measured in this re-audit. `scripts/benchmark_api.py` benchmarks the Stage 5 API endpoints that wrap these analytics functions.

---

## 10. Formal Sign-Off

Stage 4 outputs (figures, notebooks and reports) are consistent with the corrected database as of 2026-12-01.
