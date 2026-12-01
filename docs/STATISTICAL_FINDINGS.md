# KrishiInsights — Stage 4 Statistical Findings & ML Implications

> **Updated 2026-12-01 after fibre bale→tonne conversion, summary-row exclusion and partial-year handling.**

> **Project Title:** KrishiInsights — An Agricultural Data Analytics and Crop Yield Intelligence Platform Using Machine Learning  
> **Academic Context:** Final-Year B.Tech Computer Science Project  
> **Stage:** Stage 4 — Exploratory Data Analysis & Statistical Analysis  
> **Database:** PostgreSQL (`krishiinsights_db`, connection from the root `.env`)  
> **Source of every number:** the five notebooks in `ml/notebooks/` and the audit scripts in `scripts/`; detail in the linked reports

---

## 1. Executive Synthesis of Quantitative Findings

Stage 4 profiled **242,296 agricultural records** (1997–2015) and **3,772 rainfall records** (1901–2015). Every cross-crop statistic excludes the 880 DES summary rows (*Total foodgrain*, *Pulses total*, *Oilseeds total*). Trend, variability and correlation statistics use the 18 complete years 1997–2014; 2015 is a partial year (561 records, 2 states).

### Master Statistical Fact Sheet

| Quantitative Metric | Value | Context / Interpretation |
| :--- | :--- | :--- |
| **Records analysed** | **241,416 crop records** (+880 DES summary rows excluded); **3,772 rainfall** | `docs/EDA_REPORT.md` §2 |
| **Field-crop records** | **239,458** across 120 field crops | Tonnes and Tonnes/Ha; fibres converted from bales |
| **Coconut records** | **1,958** | Nuts and Nuts/Ha, kept separate |
| **Field-crop production (1997–2015)** | **10,357,696,685.52 t** on 2,816,797,411.93 ha | Aggregate yield **3.6771 T/Ha** |
| **Record-level yield: mean vs median** | **Mean 4.31 T/Ha, median 0.97 T/Ha** | Strong right skew ($\sigma = 12.10$, IQR $= 1.63$ T/Ha) |
| **Annual production, 1997 → 2014** | **427.52 MT → 572.57 MT** (peak 680.07 MT in 2010) | Sum over reporting states; coverage varies (23 → 33 → 22 states) |
| **Aggregate yield, 1997 → 2014** | **3.08 → 5.09 T/Ha (+65.5%)** | `docs/AGRICULTURAL_ANALYSIS.md` §1 |
| **Kharif share of area** | **49.03% (1,381.01 MHa)** | Southwest Monsoon season |
| **Rabi share of area** | **31.83% (896.66 MHa)** | Yield 2.24 T/Ha vs Kharif 2.61 T/Ha |
| **Whole Year share of production** | **39.33% (4,073.72 MT)** | Sugarcane is 83.89% of it (20.77 T/Ha) |
| **Top 10 crops by production** | Sugarcane, Rice, Wheat, Potato, Maize, Banana, Soyabean, Bajra, Jowar, Groundnut | Cotton(lint) and Jute drop out once converted to tonnes |
| **Top crop by tonnage** | **Sugarcane: 5,208.05 MT** | 68.25 T/Ha aggregate yield |
| **Top crop by area** | **Rice: 746.32 MHa** | 1,605.22 MT production |
| **Fibre yields (tonnes)** | **Cotton(lint) 0.32 T/Ha; Jute 2.22 T/Ha** | Previously 1.90 and 12.33 T/Ha from unconverted bales |
| **Rice production CV (1997–2014)** | **12.08%** | Previously 25.69%, inflated by the partial 2015 year |
| **Top state by volume** | **Uttar Pradesh: 3,203.31 MT (30.93%)** | Sugarcane is 68.77% of UP tonnage |
| **Top state by yield (≥10 MHa)** | **Tamil Nadu: 9.85 T/Ha** | Sugarcane 65.46% of its tonnage |
| **Most diversified state** | **Karnataka: $H' = 2.991$, 19.91 effective crops** | Primary crop Jowar, 13.50% of area |
| **Least diversified state** | **Tripura: $H' = 0.455$** | Rice 92.93% of area; Punjab $H' = 1.186$ (wheat + rice 87.00%) |
| **Rainfall LPA (national annual series)** | **1,608.84 mm (σ 127.88 mm, CV 7.95%)** | Mean of yearly state-averages, 1901–2015 |
| **Rainfall, pooled state-years** | **1,608.94 mm (σ 917.32 mm, CV 57.01%)** | Dominated by between-state differences |
| **Southwest Monsoon share** | **72.38% (1,164.53 mm)** | State-year means |
| **Deficit / excess years** | **9 / 14 of 115** | Driest 1972 (-21.08%), wettest 1970 (+16.84%) |
| **Monsoon vs Kharif yield (pooled)** | **Pearson $r = -0.2029$ ($p = 5.85 \times 10^{-6}$)** | Simpson's paradox; previously -0.1364 |
| **Pre-Monsoon vs Summer yield** | **Pearson $r = +0.3095$ ($p = 1.91 \times 10^{-5}$)** | Only positive pooled seasonal pairing |
| **Crop-level pooled correlations** | **None significantly positive; Wheat $r = -0.4695$, Bajra $r = -0.3685$** | Reflect where crops grow, not rainfall response |
| **Rainfed state sensitivity (rice)** | **Rajasthan $r = +0.73$, MP $+0.72$, Chhattisgarh $+0.59$, Odisha $+0.51$** | 7 states significant at $p < 0.05$ |
| **Negative state sensitivity** | **West Bengal $r = -0.59$ ($p = 0.0107$)** | Only significantly negative state |
| **Irrigated states** | **Punjab $r = +0.26$ ($p = 0.31$), UP $+0.14$ ($p = 0.57$), Haryana $-0.28$ ($p = 0.30$)** | No significant relationship |

---

## 2. Critical Methodological Caveats

1. **Correlation $\ne$ Causation:** Rainfall–yield coefficients describe co-movement in historical records. Yield also depends on irrigation, fertilizer, seed, soil and management, none of which is in the data.
2. **Unit Isolation Is Mandatory:** Coconut's aggregate yield ($4,587.05\text{ nuts/ha}$) cannot be averaged with field crops ($3.68\text{ T/Ha}$). Bale-reported fibres must be converted to tonnes before they are compared or summed with other crops.
3. **No Summary Rows in Aggregates:** DES "total" rows repeat the production of the crops they summarise. Including them double-counts foodgrains, pulses and oilseeds.
4. **Partial Years:** A year with less than half the median record count (2015) must not enter YoY changes, CVs, extremes or correlations, because it measures missing coverage rather than agriculture.
5. **Changing Coverage:** Reporting states range from 22 to 33 across complete years, so national totals are sums over reporting states.
6. **National Yield Formulation:** Never compute yield as the unweighted mean of record yields. Always use the aggregate ratio:
   $$\text{Yield}_{\text{agg}} = \frac{\sum \text{Production}}{\sum \text{Area}}$$
7. **District Disambiguation:** District names collide across states, so districts are identified by `(state_name, district_name)`.

---

## 3. Direct Architectural Implications for Machine Learning (Stage 9 & 10)

### 3.1 Strict Target Leakage Prevention
$$\text{Yield} = \frac{\text{Production}}{\text{Cultivated Area}}$$
Because `Yield` is derived from `Production`, **`Production` must never be an input feature** for predicting `Yield`. Inputs are limited to what is known at sowing time: `State`, `District`, `Crop`, `Season`, `Cultivated Area` and historical `Rainfall` statistics.

### 3.2 Target Variable Stratification & Modeling Scope
- **Field Crop Regression Pipeline:** Predicts yield in **Tonnes per Hectare** across the 120 field crops, with fibres in tonnes of lint/fibre.
- **Tree Crop Pipeline:** Coconut (Nuts per Hectare) needs its own model. Field-crop models must not be trained on coconut records.
- **Exclusions:** DES summary rows are never training targets.

### 3.3 Non-Linear and Interaction Effects
- The rainfall–yield relationship changes sign between states (Rajasthan $+0.73$, West Bengal $-0.59$), while the pooled coefficient is negative. A single global linear slope cannot represent this, so state × rainfall interactions matter. Tree-based ensembles such as **Random Forest Regressor** capture such interactions without manual feature crosses and should be compared against a Linear Regression baseline.
- Categorical features have high cardinality (33 states, 652 districts, 121 crops). Pipelines need robust encoders (`OneHotEncoder` with infrequent-category grouping, or `TargetEncoder` fitted inside the training fold only).

### 3.4 Temporal Validation Strategy (No Random Shuffling)
Random k-fold cross-validation leaks future information into training. The project uses **chronological holdout validation**:
- **Training Set:** earlier harvest years (1997–2010).
- **Validation & Test Sets:** later complete years (2011–2014). The partial 2015 year is not used as a test year.

### 3.5 Outlier Handling During Model Training
From `classify_anomalies_summary` (`docs/RAINFALL_AGRICULTURE_RELATIONSHIP.md` §4):
- **18 suspicious records** (area $< 5$ ha, yield $> 50$ T/Ha, excluding Sugarcane, Banana, Sweet potato and Tapioca) should be trimmed before training.
- **1,000 crop-failure records** (area $> 500$ ha, yield $< 0.05$ T/Ha) and high-yield sugarcane and rice pockets are retained as authentic observations.
