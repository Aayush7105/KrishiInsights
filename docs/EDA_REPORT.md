# KrishiInsights — Stage 4 Exploratory Data Analysis (EDA) Report

> **Updated 2026-12-01 after fibre bale→tonne conversion, summary-row exclusion and partial-year handling.**

> **Project Title:** KrishiInsights — An Agricultural Data Analytics and Crop Yield Intelligence Platform Using Machine Learning  
> **Academic Context:** Final-Year B.Tech Computer Science Project  
> **Stage:** Stage 4 — Exploratory Data Analysis & Statistical Analysis  
> **Database:** PostgreSQL (`krishiinsights_db`, connection from the root `.env`)  
> **Source of every number:** `ml/notebooks/01_agricultural_eda.ipynb`, `scripts/audit_rainfall.py` and `scripts/audit_stage4_db.py`

---

## 1. Executive Summary & Objective

The primary objective of **Stage 4** in KrishiInsights is to conduct rigorous, mathematically grounded exploratory data analysis (EDA) across historical Indian agricultural records (1997–2015) and meteorological precipitation records (1901–2015).

All analyses were executed against the project PostgreSQL database and follow the data integrity rules in `AGENTS.md`:
- **Authentic Data Only:** Sourced from the Directorate of Economics and Statistics (DES), Ministry of Agriculture & Farmers Welfare, and the India Meteorological Department (IMD).
- **Unit Isolation:** Strict segregation between field crops (Tonnes, Tonnes/Hectare) and Coconut (Number of Nuts, Nuts/Hectare). Fibre crops that DES reports in bales (Cotton(lint): 170 kg/bale; Jute, Mesta, Jute & mesta, Sannhamp: 180 kg/bale) are converted to tonnes during preprocessing.
- **No Double Counting:** The DES summary rows *Total foodgrain*, *Pulses total* and *Oilseeds total* (880 records, flagged `crops.is_aggregate`) repeat the production of the crops they sum and are excluded from every statistic below.
- **Mathematically Sound Yield Definition:** $\text{Yield} = \frac{\sum \text{Production}}{\sum \text{Area}}$ across valid observations where $\text{Area} > 0$.
- **Complete Years for Trends:** 2015 is detected as a partial year (fewer than half the median records per year) and is excluded from trend statistics.

---

## 2. Dataset Metadata & Scope

| Attribute | Agricultural Dataset | Rainfall Dataset |
| :--- | :--- | :--- |
| **Primary Repository** | `agricultural_records` | `rainfall_records` |
| **Source Authority** | DES, MoA&FW | IMD, Ministry of Earth Sciences |
| **Temporal Coverage** | 1997–2015 (18 complete harvest years; 2015 partial) | 1901–2015 (115 meteorological years) |
| **Ingested Observations** | **242,296** (241,416 crop records + 880 DES summary rows) | **3,772** |
| **Geographic Coverage** | 33 States & UTs | 33 States & UTs (mapped from IMD subdivisions) |
| **Administrative Granularity** | 652 Districts | State level |
| **Crops Covered** | 121 crops (120 field crops + Coconut); 3 DES summary rows excluded | N/A |
| **Seasons Covered** | 6 seasons (Kharif, Rabi, Summer, Autumn, Winter, Whole Year) | Annual, Monsoon (Jun–Sep), Rabi / post-monsoon, Pre-monsoon (Mar–May) |

---

## 3. Descriptive Summary Statistics

### 3.1 Field Crops Group (`yield_unit = 'Tonnes/Hectare'`)
The field crops group covers **239,458 observations** across 120 field crops (cereals, pulses, oilseeds, commercial crops, fibres, spices, fruits and vegetables).

| Statistic | Area (Hectares) | Production (Metric Tonnes) | Yield (Tonnes / Hectare) |
| :--- | :--- | :--- | :--- |
| **Count** | 239,458 | 239,458 | 239,458 |
| **Mean** | 11,763.22 | 43,254.75 | 4.3138 |
| **Median (Q2)** | 600.00 | 675.00 | 0.9705 |
| **Std Deviation ($\sigma$)** | 37,937.24 | 366,486.31 | 12.1034 |
| **Minimum** | 0.10 | 0.00 | 0.0000 |
| **Maximum** | 1,020,181.00 | 20,049,700.00 | 188.4150 |
| **IQR ($Q_3 - Q_1$)** | 4,374.00 | 6,241.00 | 1.6276 |

**Totals (1997–2015):** $2,816,797,411.93\text{ ha}$ cultivated, $10,357,696,685.52\text{ t}$ produced, aggregate yield $3.6771\text{ T/Ha}$.

#### Distribution Characteristics
- **Pronounced Right-Skewness:** Median area ($600\text{ ha}$) and median production ($675\text{ t}$) are far below their means ($11,763.22\text{ ha}$ and $43,254.75\text{ t}$): many small district-crop records sit alongside a few very large ones.
- **Yield Variance:** Record-level yield has $\sigma = 12.10\text{ T/Ha}$ against a median of $0.97\text{ T/Ha}$. Most crops yield a few tonnes per hectare, but high-biomass crops such as Sugarcane ($68.25\text{ T/Ha}$ aggregate) and Banana ($27.86\text{ T/Ha}$) pull the upper tail out.
- **Record mean vs aggregate yield:** The unweighted mean of record yields ($4.31\text{ T/Ha}$) is higher than the area-weighted aggregate ($3.68\text{ T/Ha}$), which is why every module uses $\sum P / \sum A$.

### 3.2 Tree Crops Group (`yield_unit = 'Nuts/Hectare'`)
Coconut is analyzed as a distinct group comprising **1,958 observations**.

| Statistic | Area (Hectares) | Production (Number of Nuts) | Yield (Nuts / Hectare) |
| :--- | :--- | :--- | :--- |
| **Count** | 1,958 | 1,958 | 1,958 |
| **Mean** | 14,472.25 | 66,384,897.45 | 4,040.40 |
| **Median (Q2)** | 1,926.00 | 239,156.50 | 43.12 |
| **Std Deviation ($\sigma$)** | 26,972.08 | 177,991,513.67 | 5,186.76 |
| **Minimum** | 1.00 | 0.00 | 0.00 |
| **Maximum** | 149,419.00 | 1,250,800,000.00 | 38,800.00 |
| **IQR ($Q_3 - Q_1$)** | 14,010.25 | 11,685,216.90 | 7,523.86 |

**Totals (1997–2015):** $28,336,669.32\text{ ha}$, $129,981,629,216.29$ nuts, aggregate yield $4,587.05\text{ nuts/ha}$.

> [!IMPORTANT]
> **Methodological Verification:** If Coconut nut counts (about $66.4\text{ million}$ nuts per record on average) were summed with field-crop tonnes, they would swamp every national production and yield statistic. Coconut therefore stays strictly separate.

---

## 4. Observation Density Across Harvest Years

| Harvest Year | Record Count | Reporting States | Reporting Districts | Reporting Crops |
| :---: | :---: | :---: | :---: | :---: |
| **1997** | 8,860 | 23 | 474 | 57 |
| **1998** | 11,259 | 27 | 497 | 59 |
| **1999** | 12,441 | 28 | 515 | 59 |
| **2000** | 13,553 | 31 | 546 | 61 |
| **2001** | 13,293 | 31 | 545 | 61 |
| **2002** | 16,535 | 32 | 568 | 106 |
| **2003** | 17,139 | 32 | 583 | 103 |
| **2004** | 13,858 | 33 | 588 | 53 |
| **2005** | 13,519 | 33 | 593 | 53 |
| **2006** | 13,976 | 32 | 583 | 53 |
| **2007** | 14,269 | 32 | 606 | 54 |
| **2008** | 14,225 | 30 | 582 | 54 |
| **2009** | 13,767 | 28 | 552 | 54 |
| **2010** | 13,793 | 30 | 585 | 56 |
| **2011** | 13,776 | 25 | 522 | 62 |
| **2012** | 13,183 | 24 | 520 | 69 |
| **2013** | 13,474 | 24 | 509 | 77 |
| **2014** | 10,815 | 22 | 430 | 75 |
| **2015** | 561 | 2 | 34 | 17 |

*(Counts include all crop records and exclude the DES summary rows.)*

### Observations on Observation Density
1. **Stable Core Reporting (1998–2013):** Records per year average about 13,879 between 1998 and 2013.
2. **Changing State Coverage:** Reporting states rise from 23 (1997) to 33 (2004–2005) and fall to 22 by 2014. Reporting districts peak at 606 in 2007. Year-to-year national totals therefore partly reflect which states reported (see `docs/AGRICULTURAL_ANALYSIS.md` §1).
3. **Crop Coverage Spike (2002–2003):** 106 and 103 crops are reported in 2002 and 2003, against 53–77 in other complete years, so crop-count comparisons across years need care.
4. **2015 Incomplete Reporting:** 2015 holds only 561 records from 2 states and 34 districts. `ml/src/analytics/data_scope.py` flags it as partial, and it is excluded from YoY changes, indices, CV, extremes, growth windows and rainfall correlations.

---

## 5. Visual Artifacts Generated

The following Stage 4 figures illustrate these EDA findings and are saved in `ml/reports/figures/` (regenerated with `python ml/src/visualization/generate_all_figures.py`):
1. `agri_trends_production_area.png` — Production and area dual-axis series, 1997–2014 (partial 2015 omitted).
2. `agri_national_yield_trend.png` — Aggregate yield trend with 3-year moving average, 1997–2014.
3. `agri_seasonal_distribution.png` — Seasonal distribution of production share and cultivated area.
4. `agri_yield_distributions.png` — Empirical yield distributions (KDE and histogram) for Rice, Wheat, Sugarcane and Maize.
5. `outliers_crop_yield_boxplots.png` — Boxplot distributions and IQR whiskers for key field crops, including Cotton(lint) in tonnes.

---

## 6. Conclusion

The agricultural dataset has no invalid areas, productions or yields (see `docs/STAGE_4_VERIFICATION_REPORT.md` §2). Before analysis, bale-reported fibres must be converted to tonnes, DES summary rows excluded and the partial 2015 year handled; with those in place the descriptive statistics are internally consistent. The strong right-skew means medians and IQRs should be reported alongside means.
