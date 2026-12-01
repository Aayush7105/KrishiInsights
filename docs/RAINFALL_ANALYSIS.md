# KrishiInsights — Stage 4 Historical Rainfall Analysis Report

> **Updated 2026-12-01 after fibre bale→tonne conversion, summary-row exclusion and partial-year handling.** The rainfall data did not change; this revision replaces figures that did not match the notebook and audit output.

> **Project Title:** KrishiInsights — An Agricultural Data Analytics and Crop Yield Intelligence Platform Using Machine Learning  
> **Academic Context:** Final-Year B.Tech Computer Science Project  
> **Stage:** Stage 4 — Exploratory Data Analysis & Statistical Analysis  
> **Database:** PostgreSQL (`krishiinsights_db`, connection from the root `.env`)  
> **Data Source:** India Meteorological Department (IMD) 115-Year Historical Rainfall Dataset (1901–2015)  
> **Source of every number:** `ml/notebooks/04_rainfall_analysis.ipynb`, `scripts/audit_rainfall.py` and `ml/src/analytics/rainfall_analysis.py`

---

## 1. 115-Year National Meteorological Overview (1901–2015)

The `rainfall_records` table holds **3,772 state-year records** for 33 states/UTs over 115 years (1901–2015), with no missing seasonal values and no duplicate state-years. Each state takes the series of the IMD meteorological subdivision it is mapped to.

### Two ways of averaging the same table

| Metric | National Annual Series (mean of yearly state-averages) | Pooled State-Year Records |
| :--- | :---: | :---: |
| **Annual Mean (LPA used by the project)** | **1,608.84 mm** | **1,608.94 mm** |
| **Median** | 1,601.03 mm | — |
| **Standard Deviation ($\sigma$)** | 127.88 mm | 917.32 mm |
| **Coefficient of Variation ($CV\%$)** | **7.95%** | **57.01%** |
| **SW Monsoon (Jun–Sep) Mean** | 1,164.47 mm (72.38%) | 1,164.53 mm (72.38%) |
| **Observations** | 115 years | 3,772 state-years |

- The **national annual series** averages all reporting states in each year and then looks across the 115 years. Its $\sigma$ (127.88 mm) measures how much India-wide rainfall varies **from year to year**. This is the series behind the Long Period Average (LPA), the drought and excess classification, and `rainfall_115yr_trend.png`.
- The **pooled state-year** figure treats every state-year as one observation. Its much larger $\sigma$ (917.32 mm) mostly measures differences **between states**, from desert Rajasthan to the wet north-east.

> [!NOTE]
> Both averages give each state equal weight, so small high-rainfall states count as much as large dry ones. They are therefore higher than an area-weighted all-India normal. The project does not compute an area-weighted series, so no area-weighted figure is quoted here.

---

## 2. Rainfall Deviation Classification & Anomaly History

Departures from the 115-year LPA ($1,608.84\text{ mm}$) are classified as:
$$\text{LPA Departure (\%)} = \frac{\text{Annual Rainfall} - \text{LPA}}{\text{LPA}} \times 100$$

- **Normal:** $-10\% < \text{Departure} < +10\%$
- **Deficit / Drought Year:** $\text{Departure} \le -10\%$
- **Excess / Flood Year:** $\text{Departure} \ge +10\%$

### Historical Frequency Distribution (1901–2015)
- **Normal Years:** **92 years**
- **Deficit / Drought Years:** **9 years**
- **Excess / Flood Years:** **14 years**

### Deficit Years (sorted by departure)

| Year | Annual Rainfall (mm) | Departure from LPA |
| :---: | :---: | :---: |
| **1972** | 1,269.65 | **-21.08%** (driest year on record) |
| **2009** | 1,296.44 | -19.42% |
| **1979** | 1,334.67 | -17.04% |
| **2002** | 1,340.08 | -16.71% |
| **2014** | 1,348.77 | -16.17% |
| **1965** | 1,389.14 | -13.66% |
| **1982** | 1,421.07 | -11.67% |
| **1905** | 1,430.83 | -11.06% |
| **2015** | 1,432.87 | -10.94% |

### Excess Years
1970 (**+16.84%**, wettest year on record at $1,879.79\text{ mm}$), 1988 (+15.80%), 1956 (+14.51%), 1946 (+12.92%), 1949 (+12.55%), 1917 (+12.32%), 1990 (+12.08%), 1948 (+11.96%), 1938 (+11.71%), 1933 (+11.65%), 1959 (+11.50%), 1936 (+11.27%), 1955 (+11.26%), 1961 (+10.03%).

Three of the deficit years (2002, 2009, 2014) fall inside the 1997–2014 crop window. Each coincides with a fall in reported field-crop production in `docs/AGRICULTURAL_ANALYSIS.md` §1. Coincidence in time is not proof of cause.

---

## 3. Seasonal Distribution

Mean seasonal rainfall over all 3,772 state-year records:

```mermaid
pie title Seasonal Share of Annual Rainfall (state-year means, 1901–2015)
    "SW Monsoon (Jun-Sep)" : 72.38
    "Pre-Monsoon (Mar-May)" : 14.07
    "Rabi / Post-Monsoon" : 13.57
```

- **Southwest Monsoon:** $1,164.53\text{ mm}$, $72.38\%$ of annual rainfall.
- **Pre-Monsoon (Mar–May):** $226.41\text{ mm}$, $14.07\%$.
- **Rabi / Post-Monsoon:** $218.36\text{ mm}$, $13.57\%$.

The three seasonal columns add up to the annual total to within $0.03\%$.

---

## 4. Regional Contrasts: Wettest vs Driest States (1901–2015)

### Top 5 Wettest States / UTs

| Rank | State / UT | Mean Annual Rainfall | Mean Monsoon Rainfall | Variability ($CV\%$) |
| :---: | :--- | :---: | :---: | :---: |
| **1** | **Arunachal Pradesh** | **3,414.86 mm** | 2,269.64 mm | 30.59% |
| **2** | **Goa** | **2,977.69 mm** | 2,794.13 mm | 16.29% |
| **3** | **Andaman and Nicobar Islands** | **2,929.00 mm** | 1,706.21 mm | 13.61% |
| **4** | **Kerala** | **2,925.49 mm** | 2,022.84 mm | 14.43% |
| **5** | **Sikkim** | **2,752.22 mm** | 2,126.39 mm | 12.28% |

### Top 5 Driest States / UTs

| Rank | State / UT | Mean Annual Rainfall | Mean Monsoon Rainfall | Variability ($CV\%$) |
| :---: | :--- | :---: | :---: | :---: |
| **1** | **Rajasthan** | **473.94 mm** | 430.85 mm | **27.62%** |
| **2** | **Dadra and Nagar Haveli** | **495.16 mm** | 463.54 mm | **40.78%** |
| **3** | **Chandigarh** | **530.50 mm** | 437.79 mm | **26.80%** |
| **4** | **Haryana** | **530.50 mm** | 437.79 mm | **26.80%** |
| **5** | **Punjab** | **593.54 mm** | 460.39 mm | **27.52%** |

> [!NOTE]
> States that share an IMD subdivision have identical series: Chandigarh = Haryana, Puducherry = Tamil Nadu, Assam = Meghalaya, and Manipur = Mizoram = Nagaland = Tripura. Rankings should be read with that in mind.

### Rainfall Level vs Variability
Across the 33 states, mean annual rainfall and $CV\%$ are negatively rank-correlated (Spearman $\rho = -0.58$, $p = 0.0004$): drier states tend to have less reliable rainfall. Rajasthan, Haryana and Punjab all have $CV > 26\%$, while Kerala, Sikkim and the Andaman and Nicobar Islands stay below $15\%$. Arunachal Pradesh is the main exception, being both the wettest state and highly variable ($30.59\%$). Punjab and Haryana's low rainfall is largely offset by canal and tubewell irrigation (see `docs/RAINFALL_AGRICULTURE_RELATIONSHIP.md` §3).
