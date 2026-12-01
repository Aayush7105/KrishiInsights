import { getCropRankings } from "@/lib/api";
import { isCoconut } from "@/lib/format";
import { Card } from "@/components/ui/card";
import { ErrorState } from "@/components/shared/error-state";
import type { Measure } from "@/lib/measures";
import { RankingsChart, type RankedCrop } from "./rankings-chart";

const TOP_N = 15;
const FETCH_LIMIT = 100;

export async function RankingsSection({ metric, selectedCropId }: { metric: Measure; selectedCropId?: number }) {
  let rankings;
  try {
    rankings = await getCropRankings({ metric, limit: FETCH_LIMIT });
  } catch (error) {
    return (
      <Card>
        <ErrorState error={error} />
      </Card>
    );
  }

  const items: RankedCrop[] = rankings.items
    .filter((item) => !isCoconut(item.crop_name))
    .slice(0, TOP_N)
    .map((item) => ({ id: item.crop_id, name: item.crop_name, value: item.metric_value ?? null }));

  return (
    <RankingsChart
      items={items}
      metric={metric}
      selectedCropId={selectedCropId}
      minObservations={rankings.min_observations}
    />
  );
}
