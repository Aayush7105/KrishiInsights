import Link from "next/link";
import { CardLink, ChartCard } from "@/components/shared/chart-card";
import { SourceNote, SOURCES } from "@/components/shared/source-note";
import { Badge } from "@/components/ui/badge";
import type { CropRankingsResponse } from "@/lib/api";
import { formatCompact, formatYield, isCoconut } from "@/lib/format";
import { TopCropsChart } from "./top-crops-chart";

const TOP_COUNT = 10;

export function TopCropsCard({ rankings }: { rankings: CropRankingsResponse }) {
  const crops = rankings.items
    .filter((item) => !isCoconut(item.crop_name))
    .slice(0, TOP_COUNT)
    .map((item, index) => ({
      rank: index + 1,
      cropId: item.crop_id,
      name: item.crop_name,
      category: item.crop_category ?? null,
      production: item.total_production ?? null,
      area: item.total_area ?? null,
      yield: item.aggregate_yield ?? null,
      observations: item.observations,
    }));
  const hasSugarcane = crops.some((crop) => crop.name.toLowerCase() === "sugarcane");
  const leader = crops[0];

  return (
    <ChartCard
      className="transition-shadow duration-200 hover:shadow-sm hover:ring-foreground/20"
      title={`Top ${crops.length} crops by production`}
      description="Total production 1997–2015, in tonnes. Select any crop to explore its full profile."
      action={<CardLink href="/crops">All crops</CardLink>}
      footer={
        <>
          {hasSugarcane && <span>Sugarcane is weighed as harvested cane, so it outweighs grains by volume.</span>}
          <SourceNote>{SOURCES.des}</SourceNote>
        </>
      }
    >
      <div className="flex flex-col gap-3">
        {leader && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border/60 bg-muted/30 px-3 py-2 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="secondary" className="font-medium">
                #1 Leader
              </Badge>
              <Link
                href={`/crops?crop_id=${leader.cropId}`}
                className="font-semibold text-foreground underline-offset-4 hover:underline"
              >
                {leader.name}
              </Link>
              <span className="text-muted-foreground tabular-nums">
                {formatCompact(leader.production)} t · {formatYield(leader.yield)}
              </span>
            </div>
            <span className="text-muted-foreground">Click any bar to inspect</span>
          </div>
        )}
        <TopCropsChart data={crops} />
      </div>
    </ChartCard>
  );
}