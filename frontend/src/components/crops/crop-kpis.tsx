import { formatCompact, formatNumber, formatPercent, formatYieldValue } from "@/lib/format";
import { yearRange } from "@/lib/years";
import { KpiCard, KpiGrid } from "@/components/shared/kpi-card";
import type { CropSummary } from "./crop-stats";

type CropKpisProps = {
  summary: CropSummary;
  units: { production: string; area: string; yield: string };
};

export function CropKpis({ summary, units }: CropKpisProps) {
  const allYears = yearRange(summary.firstYear, summary.lastYear);
  const completeYears = yearRange(summary.completeFirstYear, summary.completeLastYear);
  const partialNote = summary.partial.length ? ` · ${summary.partial.map((point) => point.year).join(", ")} partial` : "";

  return (
    <KpiGrid className="@5xl/main:grid-cols-5">
      <KpiCard
        label="Total production"
        value={formatCompact(summary.totalProduction)}
        unit={units.production}
        footnote={`All records, ${allYears}`}
      />
      <KpiCard
        label="Total cultivated area"
        value={formatCompact(summary.totalArea)}
        unit={units.area}
        footnote={`All records, ${allYears}`}
      />
      <KpiCard
        label="Aggregate yield"
        value={summary.zeroProduction ? "—" : formatYieldValue(summary.aggregateYield, units.yield)}
        unit={units.yield}
        footnote={summary.zeroProduction ? "Not meaningful: production is 0" : "Total production ÷ total area"}
      />
      <KpiCard
        label="Production variability"
        value={formatPercent(summary.productionCvPct)}
        unit="CV"
        footnote={
          summary.productionCvPct === null
            ? "Needs 2+ complete years with production"
            : `Year-to-year, ${completeYears} · lower is steadier`
        }
      />
      <KpiCard
        label="Years covered"
        value={formatNumber(summary.complete.length)}
        unit={summary.complete.length === 1 ? "year" : "years"}
        footnote={`${completeYears}${partialNote}`}
      />
    </KpiGrid>
  );
}
