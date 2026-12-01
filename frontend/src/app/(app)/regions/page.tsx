import type { Metadata } from "next";
import { getDistricts, getDiversity, getFilters, getOverview, getStateDetail, getStateLeaderboard } from "@/lib/api";
import { stateOptions } from "@/lib/filter-options";
import { MEASURES } from "@/lib/measures";
import { getEnum, getInt, getString, toQueryString } from "@/lib/search-params";
import { Card } from "@/components/ui/card";
import { ErrorState } from "@/components/shared/error-state";
import { FilterCombobox } from "@/components/shared/filters";
import { PageHeader } from "@/components/shared/page-header";
import { DiversitySection } from "@/components/regions/diversity-section";
import { DISTRICT_SORTS, LEADERBOARD_PARAMS, SORT_ORDERS, STATE_SORTS } from "@/components/regions/options";
import { StateDetail, StateDetailError } from "@/components/regions/state-detail";
import { StateLeaderboard } from "@/components/regions/state-leaderboard";

export const metadata: Metadata = { title: "Regional Comparison" };

const DISTRICT_PAGE_SIZE = 10;
const TOP_CROPS = 10;

export default async function RegionsPage({ searchParams }: PageProps<"/regions">) {
  const sp = await searchParams;
  const stateId = getInt(sp, "state_id", { min: 1 });
  const sortOrder = getEnum(sp, "sort_order", SORT_ORDERS) ?? "desc";
  const leaderboardQuery = {
    crop_id: getInt(sp, "crop_id", { min: 1 }),
    season: getString(sp, "season"),
    start_year: getInt(sp, "start_year", { min: 1901, max: 2100 }),
    end_year: getInt(sp, "end_year", { min: 1901, max: 2100 }),
  };
  const backParams = new URLSearchParams();
  for (const key of LEADERBOARD_PARAMS) {
    const value = getString(sp, key);
    if (value) backParams.set(key, value);
  }
  const backQuery = toQueryString(backParams);
  const backHref = backQuery ? `/regions?${backQuery}` : "/regions";

  const [filters, diversity, overview] = await Promise.allSettled([getFilters(), getDiversity(), getOverview()]);

  if (filters.status === "rejected") {
    return (
      <>
        <PageHeader title="Regional Comparison" />
        <Card>
          <ErrorState error={filters.reason} />
        </Card>
      </>
    );
  }

  const partialYears = overview.status === "fulfilled" ? (overview.value.coverage.partial_years ?? []) : [];

  return (
    <>
      <PageHeader
        title="Regional Comparison"
        description="State and district comparisons of field-crop production, cultivated area, yield and crop diversity."
        actions={
          <FilterCombobox
            param="state_id"
            options={stateOptions(filters.value.states)}
            allLabel="All states"
            placeholder="Choose a state"
            searchPlaceholder="Search states…"
            resets={["sort_by", "sort_order", "metric"]}
            className="w-full sm:w-64"
          />
        }
      />

      {stateId ? (
        <StateView
          stateId={stateId}
          sortBy={getEnum(sp, "sort_by", DISTRICT_SORTS) ?? "production"}
          sortOrder={sortOrder}
          page={getInt(sp, "page", { min: 1 }) ?? 1}
          trendMetric={getEnum(sp, "metric", MEASURES) ?? "production"}
          backHref={backHref}
        />
      ) : (
        <LeaderboardView query={leaderboardQuery} sortBy={getEnum(sp, "sort_by", STATE_SORTS) ?? "production"} sortOrder={sortOrder} filters={filters.value} partialYears={partialYears} />
      )}

      {diversity.status === "fulfilled" ? (
        <DiversitySection
          diversity={diversity.value}
          selectedStateId={stateId}
        />
      ) : (
        <Card>
          <ErrorState error={diversity.reason} title="Couldn't load crop diversity" />
        </Card>
      )}
    </>
  );
}

async function LeaderboardView({
  query,
  sortBy,
  sortOrder,
  filters,
  partialYears,
}: {
  query: Parameters<typeof getStateLeaderboard>[0];
  sortBy: (typeof STATE_SORTS)[number];
  sortOrder: (typeof SORT_ORDERS)[number];
  filters: Awaited<ReturnType<typeof getFilters>>;
  partialYears: number[];
}) {
  const result = await getStateLeaderboard({ ...query, sort_by: sortBy, sort_order: sortOrder }).then(
    (leaderboard) => ({ leaderboard }),
    (error: unknown) => ({ error }),
  );

  if ("error" in result) {
    return (
      <Card>
        <ErrorState error={result.error} />
      </Card>
    );
  }

  return (
    <StateLeaderboard
      leaderboard={result.leaderboard}
      filters={filters}
      partialYears={partialYears}
      sortBy={sortBy}
      sortOrder={sortOrder}
    />
  );
}

async function StateView({
  stateId,
  sortBy,
  sortOrder,
  page,
  trendMetric,
  backHref,
}: {
  stateId: number;
  sortBy: (typeof DISTRICT_SORTS)[number];
  sortOrder: (typeof SORT_ORDERS)[number];
  page: number;
  trendMetric: (typeof MEASURES)[number];
  backHref: string;
}) {
  const [detail, districts] = await Promise.allSettled([
    getStateDetail(stateId, { top_limit: TOP_CROPS + 3 }),
    getDistricts({ state_id: stateId, sort_by: sortBy, sort_order: sortOrder, page, page_size: DISTRICT_PAGE_SIZE }),
  ]);

  if (detail.status === "rejected") return <StateDetailError error={detail.reason} backHref={backHref} />;

  return (
    <StateDetail
      detail={detail.value}
      districts={districts.status === "fulfilled" ? districts.value : { error: districts.reason }}
      districtSort={sortBy}
      districtOrder={sortOrder}
      trendMetric={trendMetric}
      backHref={backHref}
      topCropLimit={TOP_CROPS}
    />
  );
}
