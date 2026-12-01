import type { RainfallTrendsResponse } from "@/lib/api/types";
import { formatNumber, formatPercent, formatRainfall } from "@/lib/format";
import { KpiCard, KpiGrid } from "@/components/shared/kpi-card";
import { formatPeriod, rainTone } from "./series";

export function RainfallKpis({ summary }: { summary: RainfallTrendsResponse["summary"] }) {
  const { mean_annual_rainfall_mm: mean, std_annual_rainfall_mm: std, wettest_year: wettest, driest_year: driest } = summary;
  const cv = mean && std != null ? (std / mean) * 100 : null;

  return (
    <KpiGrid>
      <KpiCard
        label="Mean annual rainfall (LPA)"
        value={formatNumber(mean)}
        unit="mm"
        footnote={`${formatPeriod(summary.time_period)} · median ${formatRainfall(summary.median_annual_rainfall_mm)} · ${formatPercent(summary.mean_monsoon_share_pct, { decimals: 0 })} in monsoon`}
      />
      <KpiCard
        label="Year-to-year variability (CV)"
        value={formatPercent(cv)}
        footnote={std != null ? `Standard deviation ±${formatRainfall(std)}` : "Needs at least two years of data"}
      />
      <KpiCard
        label="Wettest year"
        value={wettest.year ?? "—"}
        footnote={<Deviation rainfall={wettest.rainfall_mm} pct={wettest.deviation_pct} />}
      />
      <KpiCard
        label="Driest year"
        value={driest.year ?? "—"}
        footnote={<Deviation rainfall={driest.rainfall_mm} pct={driest.deviation_pct} />}
      />
    </KpiGrid>
  );
}

function Deviation({ rainfall, pct }: { rainfall: number | null | undefined; pct: number | null | undefined }) {
  return (
    <span>
      {formatRainfall(rainfall)} · <span className={rainTone(pct)}>{formatPercent(pct, { signed: true })}</span> vs LPA
    </span>
  );
}
