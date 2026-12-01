import type { Metadata } from "next";
import { getAnnualTrends, getFilters, getRecords } from "@/lib/api";
import { getInt, getString } from "@/lib/search-params";
import { cropUnits, formatCompact, formatNumber, formatYieldValue, isCoconut } from "@/lib/format";
import { Card } from "@/components/ui/card";
import { PageHeader } from "@/components/shared/page-header";
import { ErrorState } from "@/components/shared/error-state";
import { KpiCard, KpiGrid } from "@/components/shared/kpi-card";
import { ClearFiltersButton } from "@/components/shared/filters";
import { ReportFilters } from "@/components/reports/report-filters";
import { RecordsCsvCard, SummaryReportCard } from "@/components/reports/report-cards";
import { REPORT_FILTER_PARAMS, reportHref, type ReportQuery } from "@/components/reports/options";
import { scopeLabel, summaryContents, summaryTotals } from "@/components/reports/summary-contents";

export const metadata: Metadata = { title: "Reports" };

export default async function ReportsPage({ searchParams }: PageProps<"/reports">) {
  const sp = await searchParams;
  const query: ReportQuery = {
    state_id: getInt(sp, "state_id", { min: 1 }),
    crop_id: getInt(sp, "crop_id", { min: 1 }),
    season: getString(sp, "season"),
    start_year: getInt(sp, "start_year", { min: 1901, max: 2100 }),
    end_year: getInt(sp, "end_year", { min: 1901, max: 2100 }),
  };

  const [filters, allYears, trends, records] = await Promise.allSettled([
    getFilters(),
    getAnnualTrends(),
    getAnnualTrends(query),
    getRecords({ ...query, page_size: 1 }),
  ]);

  const header = (
    <PageHeader
      title="Reports"
      description="Download a PDF summary or the full set of records for the filters you choose. Reports use the same historical DES and IMD data as the rest of the app."
    />
  );

  if (filters.status === "rejected") {
    return (
      <>
        {header}
        <Card>
          <ErrorState error={filters.reason} />
        </Card>
      </>
    );
  }

  const meta = filters.value;
  const partialYears = allYears.status === "fulfilled" ? (allYears.value.summary.partial_years ?? []) : [];
  const crop = meta.crops.find((item) => item.id === query.crop_id);
  const stateName = meta.states.find((item) => item.id === query.state_id)?.name;
  const filterError = trends.status === "rejected" ? trends.reason : records.status === "rejected" ? records.reason : null;

  return (
    <>
      {header}
      <ReportFilters filters={meta} partialYears={partialYears} startYear={query.start_year} endYear={query.end_year} />

      {filterError ? (
        <Card>
          <ErrorState error={filterError}>
            <ClearFiltersButton params={[...REPORT_FILTER_PARAMS]} variant="outline" />
          </ErrorState>
        </Card>
      ) : (
        <ReportBody
          query={query}
          stateName={stateName}
          crop={crop}
          points={trends.status === "fulfilled" ? trends.value.points : []}
          totalRecords={records.status === "fulfilled" ? records.value.pagination.total_records : null}
          yearBounds={{ min: meta.years.min ?? 1997, max: meta.years.max ?? 2015 }}
        />
      )}
    </>
  );
}

type ReportBodyProps = {
  query: ReportQuery;
  stateName?: string;
  crop?: { name: string; is_aggregate?: boolean };
  points: Parameters<typeof summaryTotals>[0];
  totalRecords: number | null;
  yearBounds: { min: number; max: number };
};

function ReportBody({ query, stateName, crop, points, totalRecords, yearBounds }: ReportBodyProps) {
  const scope = { query, stateName, cropName: crop?.name, cropIsAggregate: Boolean(crop?.is_aggregate), points, yearBounds };
  const coconut = isCoconut(crop?.name);
  const units = cropUnits(crop?.name);
  const totals = summaryTotals(points);
  const totalsNote = coconut
    ? "Coconut totals (in nuts) are in the PDF"
    : crop
      ? "Field-crop records in tonnes"
      : "Field crops only; coconut and summary rows left out";

  return (
    <>
      <KpiGrid>
        <KpiCard
          label="Production"
          value={coconut ? "—" : formatCompact(totals.production)}
          unit={units.production}
          footnote={totalsNote}
        />
        <KpiCard label="Cultivated area" value={coconut ? "—" : formatCompact(totals.area)} unit={units.area} />
        <KpiCard
          label="Aggregate yield"
          value={coconut ? "—" : formatYieldValue(totals.yield, units.yield)}
          unit={units.yield}
          footnote="Sum of production ÷ sum of area"
        />
        <KpiCard
          label="Matching records"
          value={formatNumber(totalRecords)}
          footnote={coconut ? "All in the CSV" : `${formatNumber(totals.records)} in the PDF totals`}
        />
      </KpiGrid>

      <div className="grid gap-4 lg:grid-cols-3 md:gap-6">
        <SummaryReportCard
          items={summaryContents(scope)}
          href={reportHref("/api/reports/summary", query)}
          scope={scopeLabel(scope)}
        />
        <div className="flex flex-col gap-4 md:gap-6">
          <RecordsCsvCard total={totalRecords} href={reportHref("/api/reports/records", query)} allCrops={!crop} />
        </div>
      </div>
    </>
  );
}
