import type { RainfallTrendsResponse } from "@/lib/api/types";
import { formatNumber, formatPercent } from "@/lib/format";
import { EmptyState } from "@/components/shared/empty-state";
import { SOURCES, SourceNote } from "@/components/shared/source-note";
import { Card, CardContent } from "@/components/ui/card";
import { AnnualTrendChart } from "./annual-trend-chart";
import { RainfallKpis } from "./rainfall-kpis";
import { formatPeriod } from "./series";
import { SeasonalChart } from "./seasonal-chart";

export function RainfallTrendSection({ data }: { data: RainfallTrendsResponse }) {
  const { summary, points } = data;
  const isNational = data.scope === "national";
  const place = isNational ? "All India" : (data.state_name ?? "Selected state");

  if (points.length === 0) {
    return (
      <Card>
        <CardContent>
          <EmptyState
            title={`No rainfall records for ${place} in this period`}
            description="IMD has no subdivision values mapped to this state for these years. Widen the year range."
          />
        </CardContent>
      </Card>
    );
  }

  const reporting = points.map((point) => point.reporting_states);
  const minStates = Math.min(...reporting);
  const maxStates = Math.max(...reporting);
  const firstYear = points[0].year;
  const lastYear = points[points.length - 1].year;
  const missingYears = lastYear - firstYear + 1 - points.length;

  const scopeNote = isNational
    ? `All India is the simple average of ${minStates === maxStates ? formatNumber(maxStates) : `${formatNumber(minStates)}–${formatNumber(maxStates)}`} state series (each state counts equally), not IMD's official area-weighted all-India figure.`
    : `${place}: IMD subdivision rainfall mapped to the state. States sharing a subdivision show identical values.`;

  const sources = (
    <>
      <SourceNote>{SOURCES.imd}</SourceNote>
      <SourceNote>{scopeNote}</SourceNote>
      {missingYears > 0 && (
        <SourceNote>
          {formatNumber(missingYears)} {missingYears === 1 ? "year has" : "years have"} no record in this period and
          {missingYears === 1 ? " shows" : " show"} as a gap.
        </SourceNote>
      )}
    </>
  );

  return (
    <section className="flex flex-col gap-4 md:gap-6" aria-label="Rainfall trends">
      <RainfallKpis summary={summary} />
      <AnnualTrendChart
        points={points}
        lpa={summary.lpa_mm}
        title={`Annual rainfall, ${place}`}
        description={`${formatPeriod(summary.time_period)}, mm. ${formatNumber(summary.drought_years_count)} deficit years (10% or more below LPA) and ${formatNumber(summary.excess_years_count)} excess years (10% or more above).`}
        footer={
          <>
            {sources}
            <SourceNote>LPA here is the mean of the years shown, so it changes with the year range.</SourceNote>
          </>
        }
      />
      <SeasonalChart
        points={points}
        title={`Rainfall by season, ${place}`}
        description={`On average ${formatPercent(summary.mean_monsoon_share_pct, { decimals: 0 })} of the year's rain falls in the June–September monsoon. Stacked seasons add up to the annual total.`}
        footer={sources}
      />
    </section>
  );
}
