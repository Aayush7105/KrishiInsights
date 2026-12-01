# KrishiInsights — Stage 4 Rainfall-Agriculture Relationship & Outlier Analysis Report

> **Updated 2026-12-01 after fibre bale→tonne conversion, summary-row exclusion and partial-year handling.**

> **Project Title:** KrishiInsights — An Agricultural Data Analytics and Crop Yield Intelligence Platform Using Machine Learning  
> **Academic Context:** Final-Year B.Tech Computer Science Project  
> **Stage:** Stage 4 — Exploratory Data Analysis & Statistical Analysis  
> **Database:** PostgreSQL (`krishiinsights_db`, connection from the root `.env`)  
> **Correlation Window:** 1997–2014 (18 complete harvest years shared by the crop and rainfall data; the partial 2015 sample is excluded)  
> **Source of every number:** `ml/notebooks/05_rainfall_agriculture_relationship.ipynb` and `ml/src/analytics/correlation_analysis.py`

> [!IMPORTANT]
> **Correlation is not causation.** Every coefficient below describes co-movement in historical records. Crop yield also depends on irrigation, fertilizer, seed varieties, soil and farm management, none of which is in these data. State rainfall is the IMD subdivision series mapped to each state, not field-level rainfall.

---

## 1. Paired Seasonal Correlation Analysis & Simpson's Paradox

Each pairing matches a rainfall season with the crop season it feeds, using state-year totals of field crops (DES summary rows excluded). Pearson $r$ measures linear association and Spearman $\rho$ monotonic association. Significance uses the Pearson $p$-value at $\alpha = 0.05$.

### Paired Seasonal Statistical Relationships

| Analysis Pair | Season | Sample Size ($N$ state-years) | Pearson $r$ | Pearson $p$ | Spearman $\rho$ | Spearman $p$ | Significant |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| **Monsoon Rainfall vs Kharif Yield** | Kharif | 491 | **-0.2029** | $5.85 \times 10^{-6}$ | **-0.1645** | $2.51 \times 10^{-4}$ | Yes |
| **Monsoon Rainfall vs Kharif Production** | Kharif | 491 | **-0.1544** | $5.96 \times 10^{-4}$ | **-0.3408** | $8.05 \times 10^{-15}$ | Yes |
| **Rabi Rainfall vs Rabi Yield** | Rabi | 469 | **-0.2298** | $4.87 \times 10^{-7}$ | **-0.3156** | $2.63 \times 10^{-12}$ | Yes |
| **Rabi Rainfall vs Rabi Production** | Rabi | 469 | **-0.3355** | $8.43 \times 10^{-14}$ | **-0.4031** | $9.49 \times 10^{-20}$ | Yes |
| **Pre-Monsoon Rainfall vs Summer Yield** | Summer | 184 | **+0.3095** | $1.91 \times 10^{-5}$ | **+0.4405** | $3.90 \times 10^{-10}$ | Yes |
| **Pre-Monsoon Rainfall vs Summer Production** | Summer | 184 | **+0.1955** | 0.0078 | **+0.1044** | 0.1583 | Yes (Pearson only) |
| **Annual Rainfall vs Whole Year Production** | Whole Year | 421 | **-0.2098** | $1.43 \times 10^{-5}$ | **-0.2975** | $4.72 \times 10^{-10}$ | Yes |

### Simpson's Paradox in Agro-Meteorological Data
1. **The pooled correlation is negative:** Pooling all states, Monsoon rainfall vs Kharif yield gives $r = -0.2029$ ($p = 5.85 \times 10^{-6}$). Previously, with the summary rows and 2015 included, it was $-0.1364$. The negative sign is a between-state effect: irrigated, low-rainfall states (Punjab: 393.8 mm mean monsoon, 3.73 T/Ha rice) out-yield high-rainfall states (Assam: 1,614.4 mm, 1.02 T/Ha rice).
2. **Within rainfed states the relationship is positive:** Within individual states, years with more monsoon rain tend to have higher rice yields. Seven states are significant at $p < 0.05$ (§3):
   - **Rajasthan Rice:** $r = +0.7340$ ($p = 0.0028$), $\rho = +0.7407$
   - **Madhya Pradesh Rice:** $r = +0.7231$ ($p = 0.0023$), $\rho = +0.7286$
   - **Chhattisgarh Rice:** $r = +0.5881$ ($p = 0.0211$), $\rho = +0.6321$
   - **Telangana Rice:** $r = +0.5668$ ($p = 0.0177$), $\rho = +0.5098$
   - **Gujarat Rice:** $r = +0.5429$ ($p = 0.0365$), $\rho = +0.4679$
   - **Karnataka Rice:** $r = +0.5235$ ($p = 0.0258$), $\rho = +0.4469$
   - **Odisha Rice:** $r = +0.5053$ ($p = 0.0385$), $\rho = +0.6912$
3. **One state is significantly negative:** West Bengal rice is significantly negative ($r = -0.5857$, $p = 0.0107$, $\rho = -0.7234$), consistent with excess-water losses in a high-rainfall delta. Sikkim ($r = -0.4772$, $p = 0.0844$) and Assam ($r = -0.2640$, $p = 0.2899$) are negative but not significant.
4. **Pre-monsoon vs Summer:** This is the only seasonal pairing that is positive when pooled ($r = +0.3095$).

The lesson for the dashboard and the ML module is that pooled cross-state correlations should not be read as "rain lowers yield". Within-state, year-to-year analysis is the appropriate lens.

---

## 2. Crop-Specific Correlations (Pooled Across States)

`calculate_crop_rainfall_correlations` correlates each crop's state-year yield with the rainfall season aligned to it (Monsoon for Kharif crops, Rabi / Winter for Rabi crops, Annual for year-round crops), pooled across states.

| Crop | Category | Aligned Rainfall | $N$ | Yield Pearson $r$ | $p$-value | Yield Spearman $\rho$ | Production Pearson $r$ | Significant |
| :--- | :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| **Groundnut** | Oilseed | Monsoon | 545 | **+0.0630** | 0.1417 | **-0.0597** | -0.1834 | No |
| **Arhar/Tur** | Pulse | Annual | 400 | **+0.0487** | 0.3310 | **-0.0308** | -0.0358 | No |
| **Jowar** | Coarse Cereal | Monsoon | 418 | **-0.0278** | 0.5711 | **-0.0020** | +0.2296 | No |
| **Cotton(lint)** | Fiber | Monsoon | 362 | **-0.0556** | 0.2915 | **-0.1813** | -0.1065 | No |
| **Gram** | Pulse | Rabi / Winter | 380 | **-0.1137** | 0.0266 | **-0.1971** | -0.2157 | Yes |
| **Rice** | Cereal | Monsoon | 904 | **-0.1538** | $3.39 \times 10^{-6}$ | **-0.1629** | -0.2114 | Yes |
| **Maize** | Coarse Cereal | Monsoon | 717 | **-0.1777** | $1.69 \times 10^{-6}$ | **-0.1173** | -0.1895 | Yes |
| **Sugarcane** | Commercial | Annual | 464 | **-0.2924** | $1.33 \times 10^{-10}$ | **-0.3192** | -0.2550 | Yes |
| **Bajra** | Coarse Cereal | Monsoon | 381 | **-0.3685** | $1.06 \times 10^{-13}$ | **-0.3548** | -0.1839 | Yes |
| **Wheat** | Cereal | Rabi / Winter | 427 | **-0.4695** | $8.53 \times 10^{-25}$ | **-0.5006** | -0.3683 | Yes |

### Interpretation
- **No crop shows a significant positive pooled correlation.** Groundnut, Arhar/Tur, Jowar and Cotton(lint) are close to zero and not significant. Six crops are significantly negative, most strongly Wheat ($r = -0.47$) and Bajra ($r = -0.37$).
- **What changed:** An earlier version of this report listed strong positive coefficients for rainfed crops (for example Jowar $+0.41$) and near-zero values for Wheat and Sugarcane. Those values are not produced by the analysis code, and the regenerated output above contradicts them.
- **Reading the table:** Because these correlations pool states, they mostly reflect *where* a crop is grown rather than how it responds to a wet or dry year. Wheat yields, for example, are highest in the low-rainfall, irrigated north-west. Crop sensitivity to rainfall should therefore be judged within states (§3), not from this table.

---

## 3. State-Level Sensitivity: Kharif Rice vs Monsoon Rainfall

`calculate_state_level_rainfall_sensitivity("Rice")` correlates Kharif and Autumn rice yield with monsoon rainfall **within each state** over complete years. It requires at least 10 years per state and more than 10,000 ha of rice in a state-year. 29 states qualify; selected states are shown below. The full list is in notebook 05.

| State | Years | Pearson $r$ | Spearman $\rho$ | $p$-value | Mean Monsoon Rain (mm) | Mean Rice Yield (T/Ha) |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| **Rajasthan** | 14 | **+0.7340** | **+0.7407** | 0.0028 | 368.3 | 1.44 |
| **Madhya Pradesh** | 15 | **+0.7231** | **+0.7286** | 0.0023 | 937.9 | 1.00 |
| **Chhattisgarh** | 15 | **+0.5881** | **+0.6321** | 0.0211 | 1,129.4 | 1.39 |
| **Telangana** | 17 | **+0.5668** | **+0.5098** | 0.0177 | 769.7 | 2.77 |
| **Gujarat** | 15 | **+0.5429** | **+0.4679** | 0.0365 | 730.4 | 1.68 |
| **Karnataka** | 18 | **+0.5235** | **+0.4469** | 0.0258 | 1,435.7 | 2.54 |
| **Odisha** | 17 | **+0.5053** | **+0.6912** | 0.0385 | 1,168.5 | 1.08 |
| **Tamil Nadu** | 16 | **+0.3355** | **+0.2737** | 0.2039 | 296.0 | 3.07 |
| **Punjab** | 18 | **+0.2553** | **+0.3333** | 0.3066 | 393.8 | 3.73 |
| **Uttar Pradesh** | 18 | **+0.1419** | **+0.1744** | 0.5744 | 650.5 | 2.11 |
| **Maharashtra** | 18 | **+0.0534** | **+0.1207** | 0.8334 | 1,337.3 | 1.61 |
| **Bihar** | 17 | **-0.0231** | **+0.0147** | 0.9299 | 953.6 | 1.25 |
| **Assam** | 18 | **-0.2640** | **-0.2590** | 0.2899 | 1,614.4 | 1.02 |
| **Haryana** | 16 | **-0.2772** | **-0.1941** | 0.2987 | 402.7 | 2.83 |
| **West Bengal** | 18 | **-0.5857** | **-0.7234** | 0.0107 | 1,579.6 | 2.08 |

```mermaid
graph LR
    subgraph IrrigatedStates["Low rainfall, high yield, not significant"]
        Punjab["Punjab (r = +0.26, p = 0.31)"]
        Haryana["Haryana (r = -0.28, p = 0.30)"]
        UP["Uttar Pradesh (r = +0.14, p = 0.57)"]
    end
    subgraph RainfedStates["Significant positive (p < 0.05)"]
        Rajasthan["Rajasthan (r = +0.73)"]
        MP["Madhya Pradesh (r = +0.72)"]
        Chhattisgarh["Chhattisgarh (r = +0.59)"]
        Odisha["Odisha (r = +0.51)"]
    end
    subgraph FloodStates["Significant negative (p < 0.05)"]
        WB["West Bengal (r = -0.59)"]
    end
    IrrigatedStates -->|"Mean rice yield 2.11 - 3.73 T/Ha"| A[" "]
    RainfedStates -->|"Mean rice yield 1.00 - 1.44 T/Ha"| B[" "]
    FloodStates -->|"Mean rice yield 2.08 T/Ha"| C[" "]
```

### Interpretation
- Seven states show a significant positive within-state relationship. Four of them (Rajasthan, Madhya Pradesh, Chhattisgarh, Odisha) have mean rice yields of only 1.00–1.44 T/Ha.
- Punjab, Haryana and Uttar Pradesh show no significant relationship. This is consistent with irrigation buffering yields from rainfall, but the data contain no irrigation variable to test that directly.
- Removing 2015 changed only Odisha among the significant states ($r$: $+0.5233 \to +0.5053$; $p$: $0.0259 \to 0.0385$). It remains significant.

---

## 4. Outlier Analysis & Anomaly Classification

`classify_anomalies_summary` was run on the 239,458 field-crop records (Coconut and DES summary rows excluded), using Tukey's IQR rule $[Q_1 - 1.5 \times IQR, Q_3 + 1.5 \times IQR]$ for the crop-specific bounds.

| Category | Detection Criteria | Record Count | Share of Field Records | Interpretation |
| :--- | :--- | :---: | :---: | :--- |
| **Suspicious Tiny Area, High Yield** | Area $< 5$ ha and yield $> 50$ T/Ha (excluding Sugarcane, Banana, Sweet potato, Tapioca) | 18 | 0.0075% | Likely clerical or unit errors. |
| **Severe Crop Failure Records** | Area $> 500$ ha and yield $< 0.05$ T/Ha | 1,000 | 0.418% | Plausible drought, pest or flood losses; kept as real observations. |
| **Sugarcane IQR Outliers** | Outside $[Q_1 - 1.5 IQR, Q_3 + 1.5 IQR]$; $Q_1 = 37.15$, $Q_3 = 70.51$, upper bound $120.55$ T/Ha | 154 | 1.98% of 7,777 Sugarcane records | High-yield sugarcane pockets. |
| **Rice IQR Outliers** | $Q_1 = 1.27$, $Q_3 = 2.57$, upper bound $4.50$ T/Ha | 153 | 1.01% of 15,081 Rice records | High-productivity irrigated paddy. |

The earlier report gave 20 suspicious and 878 failure records and described thresholds that differ from the code. The counts and criteria above are the ones the code applies.

### Machine Learning Preparation Recommendations
1. **Trim Clerical Artifacts:** Filter out the 18 tiny-area, implausible-yield records before training regression models.
2. **Retain Authentic Natural Shocks:** Keep the 1,000 crop-failure records so models can learn yield depressions.
3. **Handle Skew:** Apply $\log(1 + \text{yield})$ or a Box-Cox transform to the right-skewed yield target.
4. **Exclude Summary Rows and Partial Years:** Train only on non-aggregate crops, and do not treat 2015 as a representative test year.
