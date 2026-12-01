import { HugeiconsIcon } from "@hugeicons/react";
import { InformationCircleIcon } from "@hugeicons/core-free-icons";
import type { MetadataFiltersResponse, StateListResponse } from "@/lib/api/types";
import { formatCompact, formatNumber, formatYieldValue, UNIT } from "@/lib/format";
import { cropOptions, seasonOptions, yearOptions } from "@/lib/filter-options";
import { MEASURE_OPTIONS, MEASURE_UNIT } from "@/lib/measures";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Card } from "@/components/ui/card";
import { ChartCard } from "@/components/shared/chart-card";
import { EmptyState } from "@/components/shared/empty-state";
import { ClearFiltersButton, FilterBar, FilterCombobox, FilterSelect } from "@/components/shared/filters";
import { KpiCard, KpiGrid } from "@/components/shared/kpi-card";
import { SOURCES, SourceNote } from "@/components/shared/source-note";
import { LeaderboardChart } from "./leaderboard-chart";
import { LeaderboardTable } from "./leaderboard-table";
import { MetricToggle } from "@/components/shared/metric-toggle";
import type { SortOrder } from "@/components/shared/sortable-head";
import { LEADERBOARD_PARAMS, type StateSort } from "./options";

const CHART_TITLE: Record<StateSort, string> = {
  production: `production (${MEASURE_UNIT.production})`,
  area: `cultivated area (${MEASURE_UNIT.area})`,
  yield: `aggregate yield (${MEASURE_UNIT.yield})`,
  diversity: "number of crops grown",
};

type StateLeaderboardProps = {
  leaderboard: StateListResponse;
  filters: MetadataFiltersResponse;
  partialYears: number[];
  sortBy: StateSort;
  sortOrder: SortOrder;
};

export function StateLeaderboard({ leaderboard, filters, partialYears, sortBy, sortOrder }: StateLeaderboardProps) {
  const cropName = filters.crops.find((crop) => crop.id === leaderboard.crop_id)?.name;
  const scope = describeScope(cropName, leaderboard, filters.years);
  const years = yearOptions(filters.years.values ?? [], partialYears);
  const hasItems = leaderboard.items.length > 0;

  return (
    <div className="flex flex-col gap-4 md:gap-6">
      <FilterBar>
        <div className="col-span-2 flex flex-col gap-1.5">
          <span className="text-xs text-muted-foreground">Rank states by</span>
          <MetricToggle param="sort_by" options={MEASURE_OPTIONS} defaultValue="production" label="Rank states by" />
        </div>
        <FilterCombobox
          param="crop_id"
          label="Crop"
          allLabel="All field crops"
          options={cropOptions(filters.crops, { excludeCoconut: true })}
          searchPlaceholder="Search crops…"
          className="col-span-2 sm:w-44"
        />
        <FilterSelect
          param="season"
          label="Season"
          allLabel="All seasons"
          options={seasonOptions(filters.seasons)}
          className="col-span-2 sm:w-40"
        />
        <FilterSelect param="start_year" label="From year" defaultValue={String(filters.years.min ?? "")} options={years} className="sm:w-36" />
        <FilterSelect param="end_year" label="To year" defaultValue={String(filters.years.max ?? "")} options={years} className="sm:w-36" />
        <ClearFiltersButton params={[...LEADERBOARD_PARAMS]} className="col-span-2 justify-self-start" />
      </FilterBar>

      {sortBy === "yield" && !leaderboard.crop_id && (
        <Alert>
          <HugeiconsIcon icon={InformationCircleIcon} strokeWidth={2} />
          <AlertTitle>All-crop yield mixes crop composition</AlertTitle>
          <AlertDescription>
            Yield across every crop is total tonnes ÷ total hectares, so states that grow heavy crops like sugarcane or
            potato rank high regardless of how well they farm. Pick a crop to compare like with like.
          </AlertDescription>
        </Alert>
      )}

      {hasItems ? (
        <>
          <KpiGrid>
            <KpiCard label="States and UTs reporting" value={formatNumber(leaderboard.items.length)} footnote={scope} />
            <KpiCard
              label="Total production"
              value={formatCompact(leaderboard.total_production)}
              unit={UNIT.tonnes}
              footnote={scope}
            />
            <KpiCard
              label="Total cultivated area"
              value={formatCompact(leaderboard.total_area)}
              unit={UNIT.hectares}
              footnote={scope}
            />
            <KpiCard
              label="Aggregate yield"
              value={formatYieldValue(leaderboard.aggregate_yield)}
              unit={UNIT.tonnesPerHectare}
              footnote={leaderboard.crop_id ? scope : "All crops combined: mixes crop composition"}
            />
          </KpiGrid>
          <ChartCard
            title={`Top ${Math.min(10, leaderboard.items.length)} states by ${CHART_TITLE[sortBy]}`}
            description={`${scope}. ${sortBy === "yield" ? "States with only a few records can top a yield ranking, so check the record count. " : ""}Select a bar to open that state.`}
            footer={<SourceNote>{SOURCES.des}</SourceNote>}
          >
            <LeaderboardChart items={leaderboard.items} metric={sortBy} />
          </ChartCard>
          <ChartCard
            title="All states and union territories"
            description="Totals add up every reported year in the range. States report different spans of years, so read totals alongside the record count, or narrow the year range."
            footer={
              <>
                <span>
                  Coconut (counted in nuts) is excluded from tonne totals, and DES summary rows such as Total foodgrain are
                  excluded at the source.
                </span>
                <SourceNote>{SOURCES.des}</SourceNote>
              </>
            }
          >
            <LeaderboardTable items={leaderboard.items} sortBy={sortBy} sortOrder={sortOrder} />
          </ChartCard>
        </>
      ) : (
        <Card>
          <EmptyState
            title="No states match these filters"
            description={`No records for ${scope}. That crop may not be grown in that season, or not reported in those years.`}
          >
            <ClearFiltersButton params={[...LEADERBOARD_PARAMS]} variant="outline" />
          </EmptyState>
        </Card>
      )}
    </div>
  );
}

function describeScope(cropName: string | undefined, leaderboard: StateListResponse, years: { min?: number | null; max?: number | null }) {
  const parts = [cropName ?? "All field crops"];
  if (leaderboard.season) parts.push(leaderboard.season);
  const start = leaderboard.start_year ?? years.min;
  const end = leaderboard.end_year ?? years.max;
  parts.push(start === end ? String(start) : `${start}–${end}`);
  return parts.join(" · ");
}
