# KrishiInsights — Stage 4 Regional Agricultural Analysis Report

> **Updated 2026-12-01 after fibre bale→tonne conversion, summary-row exclusion and partial-year handling.**

> **Project Title:** KrishiInsights — An Agricultural Data Analytics and Crop Yield Intelligence Platform Using Machine Learning  
> **Academic Context:** Final-Year B.Tech Computer Science Project  
> **Stage:** Stage 4 — Exploratory Data Analysis & Statistical Analysis  
> **Database:** PostgreSQL (`krishiinsights_db`, connection from the root `.env`)  
> **Source of every number:** `ml/notebooks/03_regional_analysis.ipynb`, `ml/notebooks/02_crop_analysis.ipynb` and `ml/src/analytics/regional_analysis.py`

---

## 1. State-Level Agricultural Performance (Field Crops)

`get_state_performance_summary` aggregates the 239,458 field-crop records (Coconut and DES summary rows excluded) over 1997–2015. *Crop Diversity* is the number of distinct field crops reported, and *Districts* the number of distinct districts.

### State Agricultural Performance Leaderboard

| Rank | State / Union Territory | Total Production (MT) | Cultivated Area (MHa) | Aggregate Yield (T/Ha) | Crop Diversity | Districts |
| :---: | :--- | :---: | :---: | :---: | :---: | :---: |
| **1** | **Uttar Pradesh** | **3,203.31** | 417.51 | 7.6724 | 40 | 75 |
| **2** | **Maharashtra** | **1,203.71** | 322.08 | 3.7373 | 32 | 35 |
| **3** | **Tamil Nadu** | **803.97** | 81.60 | 9.8528 | 81 | 31 |
| **4** | **Karnataka** | **793.91** | 196.20 | 4.0464 | 58 | 30 |
| **5** | **Punjab** | **556.44** | 126.72 | 4.3913 | 22 | 22 |
| **6** | **West Bengal** | **503.84** | 144.95 | 3.4758 | 41 | 18 |
| **7** | **Andhra Pradesh** | **498.29** | 130.17 | 3.8278 | 67 | 13 |
| **8** | **Gujarat** | **448.62** | 150.42 | 2.9825 | 30 | 26 |
| **9** | **Madhya Pradesh** | **440.36** | 329.79 | 1.3353 | 62 | 51 |
| **10** | **Haryana** | **360.26** | 89.51 | 4.0246 | 38 | 21 |
| **11** | **Bihar** | **347.43** | 128.27 | 2.7086 | 42 | 38 |
| **12** | **Rajasthan** | **276.69** | 268.79 | 1.0294 | 50 | 33 |
| **13** | **Telangana** | **203.54** | 81.30 | 2.5036 | 64 | 10 |
| **14** | **Odisha** | **159.93** | 109.86 | 1.4557 | 39 | 30 |
| **15** | **Assam** | **147.28** | 70.06 | 2.1023 | 38 | 27 |
| **16** | **Uttarakhand** | **128.84** | 16.91 | 7.6200 | 37 | 13 |
| **17** | **Chhattisgarh** | **100.91** | 82.93 | 1.2168 | 44 | 27 |
| **18** | **Kerala** | **76.96** | 16.30 | 4.7218 | 42 | 14 |
| **19** | **Himachal Pradesh** | **17.80** | 10.00 | 1.7799 | 35 | 12 |
| **20** | **Jammu and Kashmir** | **13.29** | 9.26 | 1.4345 | 42 | 22 |
| **21** | **Nagaland** | **12.57** | 5.99 | 2.0995 | 47 | 11 |
| **22** | **Tripura** | **12.27** | 4.61 | 2.6584 | 21 | 8 |
| **23** | **Meghalaya** | **10.95** | 3.92 | 2.7972 | 36 | 11 |
| **24** | **Jharkhand** | **10.78** | 9.39 | 1.1477 | 12 | 24 |
| **25** | **Arunachal Pradesh** | **6.08** | 3.70 | 1.6422 | 14 | 18 |
| **26** | **Puducherry** | **5.58** | 0.52 | 10.7657 | 30 | 4 |
| **27** | **Manipur** | **5.23** | 2.01 | 2.6059 | 41 | 9 |
| **28** | **Goa** | **2.64** | 1.05 | 2.5110 | 14 | 2 |
| **29** | **Sikkim** | **2.33** | 1.43 | 1.6350 | 15 | 4 |
| **30** | **Dadra and Nagar Haveli** | **1.73** | 0.39 | 4.3815 | 20 | 1 |
| **31** | **Mizoram** | **1.65** | 0.99 | 1.6648 | 23 | 8 |
| **32** | **Andaman and Nicobar Islands** | **0.43** | 0.15 | 2.9601 | 19 | 3 |
| **33** | **Chandigarh** | **0.06** | 0.01 | 5.1157 | 12 | 1 |

*(State totals depend on how many years each state reported; see `docs/EDA_REPORT.md` §4.)*

---

## 2. Regional Comparative Dynamics

### 2.1 The High-Volume Northern Core (Uttar Pradesh)
Uttar Pradesh accounts for **3,203.31 MT**, $30.93\%$ of all reported field-crop tonnage. Sugarcane makes up $68.77\%$ of that, followed by wheat ($14.67\%$) and rice ($6.83\%$). The state's high aggregate yield ($7.67\text{ T/Ha}$) therefore reflects its crop mix, not uniformly higher yields for every crop.

### 2.2 The Yield Leaders (Tamil Nadu & Punjab)
- **Tamil Nadu:** Highest aggregate yield among states with at least 10 MHa of cumulative area ($9.85\text{ T/Ha}$). Sugarcane is $65.46\%$ of its production, rice $12.45\%$ and banana $7.30\%$. Puducherry is higher still ($10.77\text{ T/Ha}$) but on only $0.52\text{ MHa}$.
- **Punjab:** $4.39\text{ T/Ha}$ on a mainly cereal mix. It has the highest rice yield in §3 of the rainfall-relationship report ($3.73\text{ T/Ha}$), and its rice yield shows no significant link to monsoon rainfall ($r = +0.26$, $p = 0.31$).

### 2.3 Low-Yield, Large-Area States (Rajasthan & Madhya Pradesh)
- **Rajasthan:** Lowest aggregate yield among states with at least 10 MHa of cumulative area ($1.03\text{ T/Ha}$) on $268.79\text{ MHa}$, with Bajra as the dominant crop by area.
- **Madhya Pradesh:** Second-largest cumulative area ($329.79\text{ MHa}$) at $1.34\text{ T/Ha}$, with Soyabean as the dominant crop by area.

---

## 3. District-Level Leaders (Composite Geographic Identity)

To avoid cross-state name collisions (e.g. *Aurangabad* in Bihar and Maharashtra), all district queries group by `(state_name, district_name)`. Figures are cumulative over the years each district reported.

#### Top 5 Rice Producing Districts
1. **West Bengal — Bardhaman:** $34.24\text{ MT}$ ($11.41\text{ MHa}$, $3.00\text{ T/Ha}$, 1997–2014)
2. **West Bengal — Medinipur West:** $29.19\text{ MT}$ ($11.60\text{ MHa}$, $2.52\text{ T/Ha}$, 1997–2014)
3. **Andhra Pradesh — West Godavari:** $27.85\text{ MT}$ ($7.99\text{ MHa}$, $3.48\text{ T/Ha}$, 1997–2014)
4. **Andhra Pradesh — East Godavari:** $24.69\text{ MT}$ ($7.33\text{ MHa}$, $3.37\text{ T/Ha}$, 1997–2014)
5. **Punjab — Sangrur:** $24.45\text{ MT}$ ($5.73\text{ MHa}$, $4.27\text{ T/Ha}$, 1997–2014)

#### Top 5 Wheat Producing Districts
1. **Punjab — Firozepur:** $28.04\text{ MT}$ ($6.36\text{ MHa}$, $4.41\text{ T/Ha}$, 1997–2014)
2. **Punjab — Sangrur:** $27.95\text{ MT}$ ($5.93\text{ MHa}$, $4.71\text{ T/Ha}$, 1997–2014)
3. **Punjab — Ludhiana:** $22.78\text{ MT}$ ($4.78\text{ MHa}$, $4.77\text{ T/Ha}$, 1997–2014)
4. **Punjab — Patiala:** $21.32\text{ MT}$ ($4.63\text{ MHa}$, $4.61\text{ T/Ha}$, 1997–2014)
5. **Punjab — Amritsar:** $20.99\text{ MT}$ ($4.79\text{ MHa}$, $4.38\text{ T/Ha}$, 1997–2014)

#### Top 5 Sugarcane Producing Districts
1. **Uttar Pradesh — Muzaffarnagar:** $258.70\text{ MT}$ ($3.87\text{ MHa}$, $66.89\text{ T/Ha}$, 1997–2014)
2. **Uttar Pradesh — Bijnor:** $230.91\text{ MT}$ ($3.83\text{ MHa}$, $60.33\text{ T/Ha}$, 1997–2014)
3. **Uttar Pradesh — Kheri:** $224.38\text{ MT}$ ($3.94\text{ MHa}$, $56.88\text{ T/Ha}$, 1997–2014)
4. **Karnataka — Belgaum:** $198.21\text{ MT}$ ($2.27\text{ MHa}$, $87.35\text{ T/Ha}$, 1997–2014)
5. **Maharashtra — Kolhapur:** $157.21\text{ MT}$ ($1.76\text{ MHa}$, $89.19\text{ T/Ha}$, 1998–2014)

Notebook 03 extends the wheat list to eight districts: six in Punjab, then Sirsa (Haryana) and Hardoi (Uttar Pradesh).

---

## 4. Shannon Crop Diversity Index ($H'$)

$$H' = -\sum_{i=1}^{S} p_i \ln(p_i), \qquad p_i = \frac{\text{Area of Crop } i}{\text{Total State Cultivated Area}}, \qquad \text{Effective crops} = e^{H'}$$

Computed on cumulative area per crop (all units, DES summary rows excluded). *Dominant share* is the primary crop's share of state area.

| State | Shannon Index ($H'$) | Effective Crops ($e^{H'}$) | Crops Grown | Primary Crop | Dominant Share |
| :--- | :---: | :---: | :---: | :--- | :---: |
| **Karnataka** | **2.991** | 19.91 | 59 | Jowar | 13.50% |
| **Gujarat** | 2.524 | 12.48 | 30 | Cotton(lint) | 21.92% |
| **Maharashtra** | 2.508 | 12.28 | 32 | Jowar | 21.65% |
| **Rajasthan** | 2.489 | 12.05 | 50 | Bajra | 24.91% |
| **Tamil Nadu** | 2.453 | 11.62 | 82 | Rice | 37.89% |
| **Andhra Pradesh** | 2.430 | 11.36 | 68 | Rice | 35.40% |
| **Madhya Pradesh** | 2.422 | 11.27 | 62 | Soyabean | 25.53% |
| **Uttar Pradesh** | 1.956 | 7.07 | 40 | Wheat | 40.39% |
| **Haryana** | 1.788 | 5.98 | 38 | Wheat | 42.16% |
| **Bihar** | 1.692 | 5.43 | 42 | Rice | 45.01% |
| **West Bengal** | 1.301 | 3.67 | 42 | Rice | 70.21% |
| **Punjab** | 1.186 | 3.27 | 22 | Wheat | 49.04% |
| **Odisha** | 1.114 | 3.05 | 39 | Rice | 77.98% |
| **Jharkhand** | 0.794 | 2.21 | 12 | Rice | 82.27% |
| **Tripura** | **0.455** | 1.58 | 21 | Rice | 92.93% |

The full 33-state ranking is printed in notebook 03 (top and bottom five) and returned by `calculate_state_crop_diversity()`.

### Takeaways on Diversity
- **Most diversified:** Karnataka ($H' = 2.991$, about 20 effective crops), with no crop above $13.5\%$ of its area. Gujarat, Maharashtra and Rajasthan follow ($H' \approx 2.5$).
- **Least diversified:** Tripura ($H' = 0.455$, rice $92.93\%$ of area), followed by Jharkhand and Manipur. Among the major producing states, Odisha ($H' = 1.114$, rice $77.98\%$) and Punjab ($H' = 1.186$) are the most concentrated. In Punjab, wheat ($49.04\%$) and rice ($37.96\%$) together cover $87.00\%$ of cropped area.
