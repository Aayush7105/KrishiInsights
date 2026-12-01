import type { StateDetailResponse } from "@/lib/api/types";
import { formatPercent, formatRainfall } from "@/lib/format";
import { CardLink, ChartCard } from "@/components/shared/chart-card";
import { EmptyState } from "@/components/shared/empty-state";
import { SOURCES, SourceNote } from "@/components/shared/source-note";

type RainfallProfileProps = {
  stateId: number;
  stateName: string;
  rainfall: StateDetailResponse["rainfall"];
};

export function RainfallProfile({ stateId, stateName, rainfall }: RainfallProfileProps) {
  return (
    <ChartCard
      title="Rainfall profile"
      description={`IMD subdivision rainfall mapped to ${stateName}. State-level only; there is no district rainfall in this dataset.`}
      action={
        <CardLink href={`/rainfall?state_id=${stateId}`}>Rainfall analysis</CardLink>
      }
      footer={
        <>
          {rainfall && <span>{rainfall.mapping_note}</span>}
          <SourceNote>{SOURCES.imd}</SourceNote>
        </>
      }
    >
      {rainfall ? (
        <dl className="grid grid-cols-2 gap-x-6 gap-y-4 @3xl/main:grid-cols-4">
          <Stat label="Mean annual rainfall" value={formatRainfall(rainfall.mean_annual_mm)} />
          <Stat
            label="Year-to-year variability"
            value={`${formatPercent(rainfall.cv_pct)} CV`}
            hint={`Std. dev. ${formatRainfall(rainfall.std_annual_mm)}`}
          />
          <Stat label="Driest year" value={formatRainfall(rainfall.min_rainfall)} hint={rainfall.min_year ? String(rainfall.min_year) : undefined} />
          <Stat label="Wettest year" value={formatRainfall(rainfall.max_rainfall)} hint={rainfall.max_year ? String(rainfall.max_year) : undefined} />
        </dl>
      ) : (
        <EmptyState title="No mapped rainfall" description={`No IMD subdivision is mapped to ${stateName}.`} />
      )}
    </ChartCard>
  );
}

function Stat({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="flex flex-col gap-1">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="text-xl font-semibold text-(--chart-rain) tabular-nums">{value}</dd>
      {hint && <dd className="text-xs text-muted-foreground tabular-nums">{hint}</dd>}
    </div>
  );
}
