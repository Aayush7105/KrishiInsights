import { HugeiconsIcon } from "@hugeicons/react";
import { Alert02Icon, DatabaseIcon } from "@hugeicons/core-free-icons";
import type { RainfallCorrelationsResponse } from "@/lib/api/types";
import { cropUnits, formatNumber } from "@/lib/format";
import { ChartCard } from "@/components/shared/chart-card";
import { EmptyState } from "@/components/shared/empty-state";
import { FilterCombobox } from "@/components/shared/filters";
import { MetricToggle } from "@/components/shared/metric-toggle";
import { SectionHeading } from "@/components/shared/section-heading";
import type { FilterOption } from "@/lib/filter-options";
import { SOURCES, SourceNote } from "@/components/shared/source-note";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { CorrelationChart } from "./correlation-chart";
import { CorrelationTable } from "./correlation-table";
import { correlationRows, describeCorrelation, summarizeRow, type CorrelationRow, type CorrelationScope } from "./correlation";

const SCOPE_OPTIONS: { value: CorrelationScope; label: string }[] = [
  { value: "seasonal", label: "By season" },
  { value: "crop", label: "By crop" },
  { value: "state", label: "Within each state" },
];

const TITLES: Record<CorrelationScope, string> = {
  seasonal: "Seasonal rainfall vs crop yield and production",
  crop: "Rainfall vs yield, by crop",
  state: "Monsoon rainfall vs yield, within each state",
};

const METHODS: Record<CorrelationScope, string> = {
  seasonal:
    "Each point pairs one state's rainfall for a season with the combined yield (or production) of all field crops in that season, same state and year. All state-years are pooled.",
  crop: "Each point pairs one state-year's rainfall for the crop's season (monsoon, rabi/winter or annual) with that crop's yield. All state-years are pooled.",
  state:
    "Each bar compares one state's own wetter and drier years: its June–September rainfall against the crop's kharif-season yield. Fixed differences between states drop out.",
};

const EMPTY_REASONS: Record<CorrelationScope, string> = {
  seasonal: "No season had enough paired rainfall and crop records (more than 10 state-years) to compute a correlation.",
  crop: "None of the analysed crops had at least 20 paired state-years of rainfall and yield records.",
  state:
    "No state has at least 10 years of kharif-season records for this crop (with more than 10,000 ha sown) alongside monsoon rainfall. Try a kharif crop such as Rice or Maize.",
};

type CorrelationSectionProps = {
  data: RainfallCorrelationsResponse;
  scope: CorrelationScope;
  cropOptions: FilterOption[];
  defaultCropId?: string;
  cropName?: string;
};

export function CorrelationSection({ data, scope, cropOptions, defaultCropId, cropName }: CorrelationSectionProps) {
  const rows = correlationRows(data, scope);
  const excludedYears = data.excluded_partial_years ?? [];
  const title = scope === "state" && cropName ? `${TITLES.state}: ${cropName}` : TITLES[scope];

  return (
    <section className="flex flex-col gap-4" aria-labelledby="rainfall-yield-heading">
      <SectionHeading
        id="rainfall-yield-heading"
        title="Rainfall and crop yield: association, not causation"
        description={`Pearson correlation between rainfall and crop outcomes over ${data.analysis_window}. Not affected by the state and year filters above.`}
      />

      <Alert>
        <HugeiconsIcon icon={Alert02Icon} strokeWidth={2} />
        <AlertTitle>Read these numbers as associations only</AlertTitle>
        <AlertDescription>
          <ul className="list-disc space-y-1 pl-4">
            {data.caveats.map((caveat) => (
              <li key={caveat}>{caveat}</li>
            ))}
          </ul>
        </AlertDescription>
      </Alert>

      <div className="flex flex-wrap items-end gap-3">
        <MetricToggle
          param="scope"
          options={SCOPE_OPTIONS}
          defaultValue="seasonal"
          label="Correlation scope"
          resets={["crop_id"]}
          className="flex-wrap"
        />
        {scope === "state" && (
          <FilterCombobox
            param="crop_id"
            label="Kharif crop"
            options={cropOptions}
            defaultValue={defaultCropId}
            placeholder="Select crop"
            className="w-full sm:w-56"
          />
        )}
      </div>

      <ChartCard
        title={title}
        description={rows.length > 0 ? <Finding rows={rows} scope={scope} /> : undefined}
        footer={
          <>
            <SourceNote>{SOURCES.imd}</SourceNote>
            <SourceNote>{SOURCES.des} (crop yield and production)</SourceNote>
            {excludedYears.length > 0 && (
              <SourceNote>{excludedYears.join(", ")} left out as a partial reporting year.</SourceNote>
            )}
            <ul className="mt-1 list-disc space-y-0.5 pl-4">
              {data.limitations.map((limitation) => (
                <li key={limitation}>{limitation}</li>
              ))}
            </ul>
          </>
        }
      >
        {rows.length > 0 ? (
          <div className="flex flex-col gap-4">
            <p className="text-xs text-muted-foreground">{METHODS[scope]}</p>
            <CorrelationChart rows={rows} labelWidth={scope === "crop" ? 100 : 130} />
            <p className="text-xs text-muted-foreground">
              Green bars (right of 0): more rain went with higher values; red bars (left of 0): with lower values. Solid bars are significant at
              5% (p &lt; 0.05); faded bars are not.
            </p>
            <CorrelationTable rows={rows} scope={scope} yieldUnit={cropUnits(cropName).yield} />
          </div>
        ) : (
          <EmptyState
            icon={<HugeiconsIcon icon={DatabaseIcon} strokeWidth={2} />}
            title="Not enough paired observations"
            description={EMPTY_REASONS[scope]}
          />
        )}
      </ChartCard>
    </section>
  );
}

function Finding({ rows, scope }: { rows: CorrelationRow[]; scope: CorrelationScope }) {
  const significant = rows.filter((row) => row.significant);
  const strongest = rows.reduce((best, row) => (Math.abs(row.r) > Math.abs(best.r) ? row : best));
  const negative = significant.filter((row) => row.r < 0).length;
  const positive = significant.length - negative;
  const nRange = rows.map((row) => row.n);

  return (
    <span className="flex flex-col gap-1">
      <span>
        {formatNumber(significant.length)} of {formatNumber(rows.length)} are significant at 5% (<span className="text-(--chart-positive)">{formatNumber(positive)} positive</span>,{" "}
        <span className="text-(--chart-negative)">{formatNumber(negative)} negative</span>). Strongest: {strongest.detail},{" "}
        {describeCorrelation(strongest.r).toLowerCase()} ({summarizeRow(strongest)}).
      </span>
      {scope === "state" ? (
        <span>
          Each state has only {formatNumber(Math.min(...nRange))}–{formatNumber(Math.max(...nRange))} years, so single-state
          results are fragile.{positive > 0 && negative > 0 && " Significant results point in both directions, so no single national rule applies."}
        </span>
      ) : (
        <span>
          These pool all states together, so differences between states (irrigation, soil, crop mix) can drive the sign. A
          negative r means wetter state-years had lower values, not that rain lowers yield. The within-state view is easier to
          interpret.
        </span>
      )}
    </span>
  );
}
