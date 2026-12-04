import type { Metadata } from "next";
import Link from "next/link";
import { HugeiconsIcon } from "@hugeicons/react";
import { FileChartColumnIcon, TableIcon } from "@hugeicons/core-free-icons";
import { PageHeader } from "@/components/shared/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DashboardKpis } from "@/components/dashboard/dashboard-kpis";
import { AnnualTrendCard } from "@/components/dashboard/annual-trend-card";
import { TopCropsCard } from "@/components/dashboard/top-crops-card";
import { SeasonCard } from "@/components/dashboard/season-card";
import { StateLeaderboardCard } from "@/components/dashboard/state-leaderboard-card";
import { RainfallCard } from "@/components/dashboard/rainfall-card";
import { getAnnualTrends, getCropRankings, getOverview, getRainfallTrends, getSeasons, getStateLeaderboard } from "@/lib/api";
import { formatNumber } from "@/lib/format";
import { DEFAULT_MEASURE, MEASURES } from "@/lib/measures";
import { getEnum } from "@/lib/search-params";

export const metadata: Metadata = { title: "Dashboard" };

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const metric = getEnum(sp, "metric", MEASURES) ?? DEFAULT_MEASURE;

  const [overview, trends, seasons, crops, states, rainfall] = await Promise.all([
    getOverview(),
    getAnnualTrends(),
    getSeasons(),
    getCropRankings({ metric: "production", limit: 20 }),
    getStateLeaderboard({ sort_by: "production", sort_order: "desc" }),
    getRainfallTrends(),
  ]);

  const { coverage } = overview;
  const partialYears = coverage.partial_years ?? [];
  const completeEndYear = trends.summary.complete_period_end_year ?? coverage.year_end;

  return (
    <>
      <div className="flex flex-col gap-3">
        <PageHeader
          title="Dashboard"
          description="National overview of crop production, cultivated area and yield from DES district records, 1997–2015."
          actions={
            <>
              <Button variant="outline" size="sm" asChild>
                <Link href="/explorer">
                  <HugeiconsIcon icon={TableIcon} strokeWidth={2} data-icon="inline-start" />
                  Explore records
                </Link>
              </Button>
              <Button size="sm" asChild>
                <Link href="/reports">
                  <HugeiconsIcon icon={FileChartColumnIcon} strokeWidth={2} data-icon="inline-start" />
                  Export report
                </Link>
              </Button>
            </>
          }
        />

        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border/60 bg-card/60 px-3.5 py-2 text-xs text-muted-foreground">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
            <span className="inline-flex items-center gap-1.5 font-medium text-foreground">
              <span className="size-1.5 rounded-full bg-(--chart-primary)" aria-hidden />
              DES {coverage.year_start}–{coverage.year_end}
            </span>
            <span className="text-border" aria-hidden>
              |
            </span>
            <span>
              {formatNumber(coverage.state_count)} states · {formatNumber(coverage.district_count)} districts ·{" "}
              {formatNumber(coverage.crop_count)} crops
            </span>
            <span className="text-border" aria-hidden>
              |
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="size-1.5 rounded-full bg-(--chart-rain)" aria-hidden />
              IMD Rainfall {rainfall.summary.time_period.replace(" - ", "–")} ({formatNumber(rainfall.summary.total_years)}{" "}
              yrs)
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {partialYears.length > 0 && (
              <Badge variant="outline" className="font-normal text-muted-foreground">
                Trends through {completeEndYear} ({partialYears.join(", ")} partial)
              </Badge>
            )}
            <Badge variant="secondary" className="font-normal">
              Field crops (t) · Coconut isolated (nuts)
            </Badge>
          </div>
        </div>
      </div>

      <DashboardKpis overview={overview} trends={trends} />
      <AnnualTrendCard trends={trends} metric={metric} />
      <div className="grid grid-cols-1 gap-4 md:gap-6 @5xl/main:grid-cols-2">
        <TopCropsCard rankings={crops} />
        <SeasonCard seasons={seasons} />
      </div>
      <div className="grid grid-cols-1 gap-4 md:gap-6 @5xl/main:grid-cols-3">
        <StateLeaderboardCard leaderboard={states} className="@5xl/main:col-span-2" />
        <RainfallCard rainfall={rainfall} />
      </div>
    </>
  );
}
