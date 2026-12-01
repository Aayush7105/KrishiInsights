import type { Metadata } from "next";
import Link from "next/link";
import { getAnnualTrends, getFilters, getRecords } from "@/lib/api";
import type { AgriculturalRecordsResponse, MetadataFiltersResponse, RecordsParams } from "@/lib/api";
import { getEnum, getInt, getString, type SearchParams } from "@/lib/search-params";
import { formatNumber } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Card, CardAction, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import { BALE_CONVERSION_NOTE, SOURCES, SourceNote } from "@/components/shared/source-note";
import { QueryPagination } from "@/components/shared/query-pagination";
import { ClearFiltersButton } from "@/components/shared/filters";
import { ExplorerFilters } from "@/components/explorer/explorer-filters";
import { ActiveFilters, type ActiveFilter } from "@/components/explorer/active-filters";
import { RecordsTable } from "@/components/explorer/records-table";
import { DownloadCsvButton } from "@/components/explorer/download-csv-button";
import { FILTER_PARAMS } from "@/components/explorer/options";
import { DEFAULT_SORT, SORT_COLUMNS, SORT_ORDERS, describeSort } from "@/components/explorer/sorting";

export const metadata: Metadata = { title: "Data Explorer" };

const PAGE_SIZE = 25;

type RecordsResult = { data: AgriculturalRecordsResponse; error?: never } | { data?: never; error: unknown };

function parseQuery(sp: SearchParams): RecordsParams {
  return {
    state_id: getInt(sp, "state_id", { min: 1 }),
    district_id: getInt(sp, "district_id", { min: 1 }),
    crop_id: getInt(sp, "crop_id", { min: 1 }),
    season: getString(sp, "season"),
    start_year: getInt(sp, "start_year"),
    end_year: getInt(sp, "end_year"),
    sort_by: getEnum(sp, "sort_by", SORT_COLUMNS),
    sort_order: getEnum(sp, "sort_order", SORT_ORDERS),
    page: getInt(sp, "page", { min: 1 }),
    page_size: PAGE_SIZE,
  };
}

function firstPageHref(sp: SearchParams) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(sp)) {
    const first = Array.isArray(value) ? value[0] : value;
    if (key !== "page" && first) params.set(key, first);
  }
  const query = params.toString();
  return query ? `/explorer?${query}` : "/explorer";
}

function describeActiveFilters(query: RecordsParams, filters: MetadataFiltersResponse): ActiveFilter[] {
  const nameOf = (list: { id: number; name: string }[], id: number | null | undefined) =>
    list.find((item) => item.id === id)?.name ?? `#${id}`;
  const active: ActiveFilter[] = [];

  if (query.state_id) active.push({ params: ["state_id", "district_id"], label: nameOf(filters.states, query.state_id) });
  if (query.district_id) active.push({ params: ["district_id"], label: nameOf(filters.districts, query.district_id) });
  if (query.crop_id) active.push({ params: ["crop_id"], label: nameOf(filters.crops, query.crop_id) });
  if (query.season) active.push({ params: ["season"], label: query.season });
  if (query.start_year && query.end_year) {
    active.push({ params: ["start_year", "end_year"], label: `${query.start_year}–${query.end_year}` });
  } else if (query.start_year) {
    active.push({ params: ["start_year"], label: `From ${query.start_year}` });
  } else if (query.end_year) {
    active.push({ params: ["end_year"], label: `Up to ${query.end_year}` });
  }
  return active;
}

export default async function ExplorerPage({ searchParams }: PageProps<"/explorer">) {
  const sp = await searchParams;
  const query = parseQuery(sp);

  const [filters, trends] = await Promise.all([getFilters(), getAnnualTrends()]);
  const partialYears = trends.summary.partial_years ?? [];
  const completeEndYear = trends.summary.complete_period_end_year ?? undefined;
  const endYear = query.end_year ?? completeEndYear;

  const records = await getRecords({ ...query, end_year: endYear }).then(
    (data): RecordsResult => ({ data }),
    (error: unknown): RecordsResult => ({ error }),
  );

  const activeFilters = describeActiveFilters(query, filters);
  const sortsMixedUnits =
    !query.crop_id && (records.data?.sort_by === "production" || records.data?.sort_by === "yield");

  return (
    <>
      <PageHeader
        title="Data Explorer"
        description="Browse, filter and sort individual district-level crop records, one row per district, crop, season and year."
      />

      <div className="flex flex-col gap-4">
        <ExplorerFilters
          filters={filters}
          partialYears={partialYears}
          stateId={query.state_id ?? undefined}
          startYear={query.start_year ?? undefined}
          endYear={endYear}
          defaultEndYear={completeEndYear}
        />
        <ActiveFilters
          filters={activeFilters}
          totalRecords={records.data?.pagination.total_records}
          defaultScope={`all states, crops and seasons, ${filters.years.min}–${endYear}`}
        />
      </div>

      <Card>
        {records.data ? (
          <RecordsSection
            data={records.data}
            partialYears={partialYears}
            aggregateCropIds={filters.crops.flatMap((crop) => (crop.is_aggregate ? [crop.id] : []))}
            firstPageHref={firstPageHref(sp)}
          />
        ) : (
          <CardContent>
            <ErrorState error={records.error}>
              <ClearFiltersButton params={[...FILTER_PARAMS]} variant="outline" />
            </ErrorState>
          </CardContent>
        )}
        <CardFooter className="flex-col items-start gap-1">
          <SourceNote>{SOURCES.des}</SourceNote>
          <SourceNote>
            Yield = production ÷ area, computed only where area &gt; 0; otherwise it shows as —. Coconut is counted in
            nuts (nuts/ha), marked on each row. Rows flagged “aggregate” already sum other crops.
            {partialYears.length > 0 && ` ${partialYears.join(", ")} is a partial reporting year.`}
          </SourceNote>
          <SourceNote>Cotton, jute, mesta and sannhamp: {BALE_CONVERSION_NOTE}</SourceNote>
          {sortsMixedUnits && (
            <SourceNote>
              Sorting all crops by production or yield ranks coconut (nuts) alongside tonnes. Pick a crop to compare
              like with like.
            </SourceNote>
          )}
        </CardFooter>
      </Card>
    </>
  );
}

type RecordsSectionProps = {
  data: AgriculturalRecordsResponse;
  partialYears: number[];
  aggregateCropIds: number[];
  firstPageHref: string;
};

function RecordsSection({ data, partialYears, aggregateCropIds, firstPageHref }: RecordsSectionProps) {
  const { items, pagination } = data;
  const firstRow = (pagination.page - 1) * pagination.page_size + 1;
  const lastRow = firstRow + items.length - 1;
  const pastLastPage = items.length === 0 && pagination.total_records > 0;

  return (
    <>
      <CardHeader>
        <CardTitle>Records</CardTitle>
        <CardDescription className="tabular-nums">
          {items.length > 0
            ? `Rows ${formatNumber(firstRow)}–${formatNumber(lastRow)} of ${formatNumber(pagination.total_records)} · ${describeSort(data.sort_by, data.sort_order) ?? ""}`
            : "No rows to show"}
        </CardDescription>
        <CardAction>
          <DownloadCsvButton rows={items} page={pagination.page} />
        </CardAction>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {items.length > 0 ? (
          <>
            <RecordsTable
              rows={items}
              sortBy={data.sort_by ?? DEFAULT_SORT.by}
              sortOrder={data.sort_order ?? DEFAULT_SORT.order}
              partialYears={partialYears}
              aggregateCropIds={aggregateCropIds}
            />
            <QueryPagination
              page={pagination.page}
              totalPages={pagination.total_pages}
              className="flex-wrap"
            />
          </>
        ) : pastLastPage ? (
          <EmptyState title="This page is past the last page" description={`There are ${formatNumber(pagination.total_pages)} pages of results.`}>
            <Button variant="outline" asChild>
              <Link href={firstPageHref} replace>
                Back to the first page
              </Link>
            </Button>
          </EmptyState>
        ) : (
          <EmptyState
            title="No records match these filters"
            description="This crop may not be grown in the chosen district, season or years. Try widening the year range or clearing a filter."
          >
            <ClearFiltersButton params={[...FILTER_PARAMS]} variant="outline" />
          </EmptyState>
        )}
      </CardContent>
    </>
  );
}
