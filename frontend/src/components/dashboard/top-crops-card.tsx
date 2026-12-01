import { CardLink, ChartCard } from "@/components/shared/chart-card";
import { SourceNote, SOURCES } from "@/components/shared/source-note";
import type { CropRankingsResponse } from "@/lib/api";
import { isCoconut } from "@/lib/format";
import { TopCropsChart } from "./top-crops-chart";

const TOP_COUNT = 10;

export function TopCropsCard({ rankings }: { rankings: CropRankingsResponse }) {
  const crops = rankings.items
    .filter((item) => !isCoconut(item.crop_name))
    .slice(0, TOP_COUNT)
    .map((item) => ({
      cropId: item.crop_id,
      name: item.crop_name,
      production: item.total_production ?? null,
      area: item.total_area ?? null,
      yield: item.aggregate_yield ?? null,
    }));
  const hasSugarcane = crops.some((crop) => crop.name.toLowerCase() === "sugarcane");

  return (
    <ChartCard
      title={`Top ${crops.length} crops by production`}
      description="Total production 1997–2015, in tonnes. Select a crop to analyse it."
      action={
<CardLink href="/crops">All crops</CardLink>
      }
      footer={
        <>
          {hasSugarcane && <span>Sugarcane is weighed as harvested cane, so it outweighs grains by volume.</span>}
          <SourceNote>{SOURCES.des}</SourceNote>
        </>
      }
    >
      <TopCropsChart data={crops} />
    </ChartCard>
  );
}
