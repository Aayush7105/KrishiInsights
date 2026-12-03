import type { Metadata } from "next";
import { PageHeader } from "@/components/shared/page-header";
import { DashboardKpis } from "@/components/dashboard/dashboard-kpis";
import { AnnualTrendCard } from "@/components/dashboard/annual-trend-card";
import { TopCropsCard } from "@/components/dashboard/top-crops-card";
import { SeasonCard } from "@/components/dashboard/season-card";
import { StateLeaderboardCard } from "@/components/dashboard/state-leaderboard-card";
import { RainfallCard } from "@/components/dashboard/rainfall-card";
import { getAnnualTrends, getCropRankings, getOverview, getRainfallTrends, getSeasons, getStateLeaderboard } from "@/lib/api";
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

  return (
    <>
      <PageHeader
        title="Dashboard"
        description="National overview of crop production, cultivated area and yield from DES district records, 1997–2015."
      />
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
