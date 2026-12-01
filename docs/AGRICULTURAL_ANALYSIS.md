# KrishiInsights — Stage 4 Agricultural Analysis Report

> **Updated 2026-12-01 after fibre bale→tonne conversion, summary-row exclusion and partial-year handling.**

> **Project Title:** KrishiInsights — An Agricultural Data Analytics and Crop Yield Intelligence Platform Using Machine Learning  
> **Academic Context:** Final-Year B.Tech Computer Science Project  
> **Stage:** Stage 4 — Exploratory Data Analysis & Statistical Analysis  
> **Database:** PostgreSQL (`krishiinsights_db`, connection from the root `.env`)  
> **Source of every number:** `ml/notebooks/01_agricultural_eda.ipynb`, `ml/notebooks/02_crop_analysis.ipynb` and the `ml/src/analytics/` functions they call

### Scope rules applied to every figure below
- **Units:** field crops only (`yield_unit = 'Tonnes/Hectare'`). Cotton(lint), Jute, Mesta, Jute & mesta and Sannhamp were published by DES in bales and are converted to tonnes during preprocessing (170 kg/bale for cotton lint, 180 kg/bale for the others). Coconut (Nuts/Hectare) is reported separately in `docs/EDA_REPORT.md`.
- **No double counting:** the DES summary rows *Total foodgrain*, *Pulses total* and *Oilseeds total* (`crops.is_aggregate`) are excluded from every cross-crop aggregate.
- **Partial year:** 2015 holds 561 records from 2 states. It is kept in cumulative totals but excluded from year-over-year changes, indices, variability (CV), extremes and growth windows.

---

## 1. National Production, Area, and Yield Trends (1997–2014)

National aggregate yield is evaluated as:
$$\text{National Aggregate Yield} = \frac{\sum_{i} \text{Production}_i}{\sum_{i} \text{Area}_i}$$

### Annual Historical Trajectory Table

| Year | Total Production (MT) | Total Area (MHa) | Aggregate Yield (T/Ha) | Production YoY (%) | Yield YoY (%) | Production Index (1997=100) |
| :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **1997** | 427.52 | 138.92 | 3.0774 | — | — | 100.00 |
| **1998** | 505.59 | 155.96 | 3.2417 | +18.26% | +5.34% | 118.26 |
| **1999** | 557.79 | 157.29 | 3.5462 | +10.32% | +9.39% | 130.47 |
| **2000** | 552.98 | 163.81 | 3.3757 | -0.86% | -4.81% | 129.35 |
| **2001** | 566.62 | 163.79 | 3.4594 | +2.47% | +2.48% | 132.54 |
| **2002** | 529.72 | 155.48 | 3.4069 | -6.51% | -1.52% | 123.91 |
| **2003** | 541.81 | 167.92 | 3.2266 | +2.28% | -5.29% | 126.73 |
| **2004** | 503.06 | 165.89 | 3.0325 | -7.15% | -6.02% | 117.67 |
| **2005** | 566.46 | 161.05 | 3.5173 | +12.60% | +15.99% | 132.50 |
| **2006** | 562.71 | 168.71 | 3.3354 | -0.66% | -5.17% | 131.62 |
| **2007** | 556.06 | 150.98 | 3.6831 | -1.18% | +10.42% | 130.07 |
| **2008** | 649.75 | 169.21 | 3.8400 | +16.85% | +4.26% | 151.98 |
| **2009** | 591.34 | 163.75 | 3.6112 | -8.99% | -5.96% | 138.32 |
| **2010** | 680.07 | 175.31 | 3.8792 | +15.01% | +7.42% | 159.07 |
| **2011** | 677.01 | 151.77 | 4.4609 | -0.45% | +15.00% | 158.36 |
| **2012** | 652.40 | 150.30 | 4.3406 | -3.63% | -2.70% | 152.60 |
| **2013** | 657.30 | 139.65 | 4.7068 | +0.75% | +8.44% | 153.75 |
| **2014** | 572.57 | 112.40 | 5.0942 | -12.89% | +8.23% | 133.93 |
| **2015 (partial)** | 6.93 | 4.60 | 1.5071 | — | — | — |

*(2015 is a partial reporting sample: 561 records from 2 states. Its YoY change and index are left blank because a comparison with 2014 would measure missing coverage, not a real change.)*

### Macro Trajectory Findings
1. **Production:** Field-crop production rose from $427.52\text{ MT}$ in 1997 to a peak of $680.07\text{ MT}$ in 2010 (index 159.07), and stood at $572.57\text{ MT}$ in 2014 (index 133.93).
2. **Yield:** Aggregate yield rose from $3.08\text{ T/Ha}$ in 1997 to $5.09\text{ T/Ha}$ in 2014 ($+65.5\%$), while reported area moved between $112.40\text{ MHa}$ (2014) and $175.31\text{ MHa}$ (2010).
3. **Coverage caveat:** These are sums over the states that reported in each year, not complete national totals. Reporting states rise from 23 (1997) to 33 (2004–2005) and fall to 22 (2014) (see `docs/EDA_REPORT.md` §4), so part of the early growth and the 2011–2014 fall in area reflects coverage, not agronomy. Ratios such as yield are less affected than totals, but still depend on which states report.
4. **Years with production falls above 5%:** 2002 ($-6.51\%$), 2004 ($-7.15\%$), 2009 ($-8.99\%$) and 2014 ($-12.89\%$). 2002, 2009 and 2014 are also IMD-defined deficit years in `docs/RAINFALL_ANALYSIS.md`. In 2014 yield still rose ($+8.23\%$), so that fall comes from reported area and coverage rather than lower yields.

---

## 2. Seasonal Distribution of Indian Agriculture

Indian agriculture is structured across distinct crop seasons: Kharif (Monsoon), Rabi (Winter), Summer (Zaid), Autumn, Winter, and the administrative Whole Year category. Totals cover 1997–2015.

| Season | Observations | Total Production (MT) | Cultivated Area (MHa) | Aggregate Yield (T/Ha) | Production Share (%) | Area Share (%) |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| **Whole Year** | 53,577 | 4,073.72 | 196.16 | 20.7669 | **39.33%** | **6.96%** |
| **Kharif** | 94,013 | 3,603.17 | 1,381.01 | 2.6091 | **34.79%** | **49.03%** |
| **Rabi** | 66,091 | 2,011.64 | 896.66 | 2.2435 | **19.42%** | **31.83%** |
| **Winter** | 6,050 | 434.55 | 219.60 | 1.9788 | **4.20%** | **7.80%** |
| **Summer** | 14,803 | 170.58 | 75.30 | 2.2653 | **1.65%** | **2.67%** |
| **Autumn** | 4,924 | 64.03 | 48.07 | 1.3319 | **0.62%** | **1.71%** |

### Key Seasonal Insights
- **Kharif has the most area:** Kharif covers $49.03\%$ of gross cultivated area ($1,381.01\text{ MHa}$), showing how much Indian cropping depends on the Southwest Monsoon season.
- **Rabi:** Rabi covers $896.66\text{ MHa}$ ($31.83\%$) at $2.24\text{ T/Ha}$, slightly below Kharif's $2.61\text{ T/Ha}$.
- **Whole Year is high-tonnage:** Whole Year holds $39.33\%$ of production on $6.96\%$ of area ($20.77\text{ T/Ha}$). Sugarcane alone accounts for $83.89\%$ of Whole Year production.

---

## 3. National Crop Rankings across 121 Crops

Rankings use crops with at least 100 field-crop observations; totals cover 1997–2015.

### 3.1 Top 10 Field Crops by Total Cumulative Production

| Rank | Crop Name | Crop Category | Cumulative Production (MT) | Cultivated Area (MHa) | Aggregate Yield (T/Ha) |
| :---: | :--- | :--- | :---: | :---: | :---: |
| **1** | **Sugarcane** | Commercial | **5,208.05** | 76.31 | 68.2453 |
| **2** | **Rice** | Cereal | **1,605.22** | 746.32 | 2.1509 |
| **3** | **Wheat** | Cereal | **1,332.83** | 470.71 | 2.8315 |
| **4** | **Potato** | Vegetable | **424.78** | 22.23 | 19.1064 |
| **5** | **Maize** | Coarse Cereal | **273.32** | 121.48 | 2.2499 |
| **6** | **Banana** | Fruit | **146.13** | 5.24 | 27.8626 |
| **7** | **Soyabean** | Oilseed | **141.84** | 135.45 | 1.0472 |
| **8** | **Bajra** | Coarse Cereal | **129.68** | 140.97 | 0.9199 |
| **9** | **Jowar** | Coarse Cereal | **114.60** | 137.66 | 0.8325 |
| **10** | **Groundnut** | Oilseed | **111.74** | 102.71 | 1.0880 |

Cotton(lint) and Jute were previously ranked 5th and 7th only because their bale counts were summed as if they were tonnes. In tonnes they rank 15th (Cotton(lint), $50.49\text{ MT}$) and 18th (Jute, $32.68\text{ MT}$).

### 3.2 Top 10 Field Crops by Cultivated Area

| Rank | Crop Name | Crop Category | Cultivated Area (MHa) | Cumulative Production (MT) | Aggregate Yield (T/Ha) |
| :---: | :--- | :--- | :---: | :---: | :---: |
| **1** | **Rice** | Cereal | **746.32** | 1,605.22 | 2.1509 |
| **2** | **Wheat** | Cereal | **470.71** | 1,332.83 | 2.8315 |
| **3** | **Cotton(lint)** | Fiber | **156.56** | 50.49 | 0.3225 |
| **4** | **Bajra** | Coarse Cereal | **140.97** | 129.68 | 0.9199 |
| **5** | **Jowar** | Coarse Cereal | **137.66** | 114.60 | 0.8325 |
| **6** | **Soyabean** | Oilseed | **135.45** | 141.84 | 1.0472 |
| **7** | **Maize** | Coarse Cereal | **121.48** | 273.32 | 2.2499 |
| **8** | **Gram** | Pulse | **118.19** | 99.41 | 0.8411 |
| **9** | **Groundnut** | Oilseed | **102.71** | 111.74 | 1.0880 |
| **10** | **Rapeseed &Mustard** | Oilseed | **86.57** | 90.87 | 1.0496 |

Cotton(lint) is the third-largest crop by area, but its lint yield is $0.32\text{ T/Ha}$ (lint only, seed excluded), not the $1.90\text{ T/Ha}$ that the unconverted bale counts implied.

### 3.3 Top 10 Field Crops by Aggregate Yield (Efficiency Leaders, $N \ge 100$)

| Rank | Crop Name | Crop Category | Aggregate Yield (T/Ha) | Total Production (MT) | Cultivated Area (MHa) |
| :---: | :--- | :--- | :---: | :---: | :---: |
| **1** | **Sugarcane** | Commercial | **68.2453** | 5,208.05 | 76.31 |
| **2** | **Tapioca** | Vegetable | **29.8526** | 105.01 | 3.52 |
| **3** | **Papaya** | Fruit | **29.4829** | 3.92 | 0.13 |
| **4** | **Banana** | Fruit | **27.8626** | 146.13 | 5.24 |
| **5** | **Grapes** | Fruit | **26.1811** | 1.75 | 0.07 |
| **6** | **Potato** | Vegetable | **19.1064** | 424.78 | 22.23 |
| **7** | **Cabbage** | Vegetable | **15.3190** | 0.31 | 0.02 |
| **8** | **Pineapple** | Fruit | **13.0720** | 2.13 | 0.16 |
| **9** | **Onion** | Vegetable | **11.4834** | 72.40 | 6.30 |
| **10** | **Orange** | Fruit | **11.3976** | 2.34 | 0.21 |

Jute drops out of this list. Its fibre yield is $2.22\text{ T/Ha}$ (26th of 71 crops), not the $12.33\text{ T/Ha}$ produced by treating bales as tonnes.

---

## 4. Production Variability Across Crops (Coefficient of Variation)

The Coefficient of Variation ($CV = \frac{\sigma}{\mu} \times 100$) is computed on each crop's annual national production over the 18 complete years (1997–2014), using `get_crop_historical_profile`. Because the number of reporting states changes from year to year, CV here measures variability in *reported* production, including coverage changes.

| Crop Name | Mean Annual Prod (MT) | Std Dev $\sigma$ (MT) | $CV\%$ | Peak Year (MT) | Lowest Year (MT) |
| :--- | :---: | :---: | :---: | :---: | :---: |
| **Jute** | 1.82 | 0.12 | **6.87%** | 2009 (2.03) | 1998 (1.60) |
| **Rice** | 88.85 | 10.73 | **12.08%** | 2014 (104.02) | 1997 (65.60) |
| **Sugarcane** | 289.30 | 43.92 | **15.18%** | 2013 (346.15) | 1997 (194.18) |
| **Wheat** | 74.05 | 11.62 | **15.70%** | 2010 (93.04) | 2014 (42.05) |
| **Gram** | 5.52 | 1.31 | **23.65%** | 2010 (7.67) | 2014 (2.84) |
| **Jowar** | 6.37 | 1.58 | **24.79%** | 1999 (8.79) | 2005 (3.50) |
| **Maize** | 15.17 | 3.94 | **25.95%** | 2013 (23.35) | 1997 (9.78) |
| **Bajra** | 7.20 | 2.51 | **34.87%** | 2010 (12.27) | 2014 (2.66) |
| **Soyabean** | 7.88 | 2.80 | **35.53%** | 2012 (13.52) | 2014 (2.42) |
| **Cotton(lint)** | 2.80 | 1.01 | **35.99%** | 2011 (4.65) | 2002 (1.46) |

- Rice's CV is $12.08\%$. The earlier $25.69\%$ figure was inflated by the partial 2015 year, which had been reported as Rice's "lowest year".
- Wheat, Gram, Bajra and Soyabean all record their lowest year in 2014, the year with the fewest reporting states (22), so these minima mostly reflect coverage.

---

## 5. Crop Growth vs Decline Rankings

`get_crop_growth_and_decline_rankings` compares two windows of the same crop:
- **Baseline window:** 1997–1999
- **Recent window:** 2013–2015 as requested. Because 2015 is partial, the window effectively covers 2013–2014.

The metric is the **mean production per district-season record** in each window (not national totals), so it is robust to how many districts report. Crops need at least 50 records per window and a baseline mean above 100 tonnes per record.

### Fastest Growing Crops

| Rank | Crop | Category | Baseline Mean (T/record) | Recent Mean (T/record) | Change |
| :---: | :--- | :--- | :---: | :---: | :---: |
| 1 | **Arecanut** | Spices | 5,870.66 | 33,501.50 | **+470.66%** |
| 2 | **Dry ginger** | Spices | 1,754.85 | 7,113.16 | **+305.34%** |
| 3 | **Turmeric** | Spices | 1,246.07 | 2,667.84 | **+114.10%** |
| 4 | **Cotton(lint)** | Fiber | 8,378.81 | 14,478.29 | **+72.80%** |
| 5 | **Maize** | Coarse Cereal | 15,166.72 | 25,398.21 | **+67.46%** |

### Declining Crops

| Rank | Crop | Category | Baseline Mean (T/record) | Recent Mean (T/record) | Change |
| :---: | :--- | :--- | :---: | :---: | :---: |
| 1 | **Guar seed** | Commercial | 65,716.32 | 406.31 | **-99.38%** |
| 2 | **Castor seed** | Oilseed | 5,184.93 | 959.63 | **-81.49%** |
| 3 | **Other Rabi pulses** | Pulse | 3,113.39 | 654.24 | **-78.99%** |
| 4 | **Coriander** | Spices | 1,216.15 | 434.85 | **-64.24%** |
| 5 | **Horse-gram** | Pulse | 1,991.69 | 806.39 | **-59.51%** |

*Oilseeds total* and Sannhamp no longer appear among the decliners. *Oilseeds total* is now excluded as a DES summary row. Sannhamp's baseline mean falls below the 100-tonne threshold once its bales are converted to tonnes. Percentage changes themselves do not depend on the bale conversion. The Guar seed figure rests on 193 records across both windows, the fewest in either list.
