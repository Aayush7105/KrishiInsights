import { getCropPerformance } from "@/lib/api";
import { isNumber } from "@/lib/format";
import { Card } from "@/components/ui/card";
import { ErrorState } from "@/components/shared/error-state";
import { type CatalogCrop } from "./crop-catalog";
import { CompareChart, type CompareRow, type CompareSeries } from "./compare-chart";
import { ComparePrompt } from "./compare-prompt";

type CompareSectionProps = {
  crops: CatalogCrop[];
  presets: { label: string; ids: number[] }[];
};

export async function CompareSection({ crops, presets }: CompareSectionProps) {
  if (crops.length < 2) return <ComparePrompt presets={presets} />;

  const results = await Promise.allSettled(crops.map((crop) => getCropPerformance(crop.id, { top_limit: 1 })));
  const failed = results.find((result) => result.status === "rejected");
  if (failed) {
    return (
      <Card>
        <ErrorState error={failed.reason} />
      </Card>
    );
  }

  const series: (CompareSeries & { yields: Map<number, number> })[] = results.flatMap((result, index) => {
    if (result.status !== "fulfilled") return [];
    const yields = new Map<number, number>();
    for (const point of result.value.annual_trend) {
      if (!point.is_partial_year && isNumber(point.aggregate_yield)) yields.set(point.year, point.aggregate_yield);
    }
    const zeroProduction = result.value.annual_trend.every((point) => (point.production ?? 0) === 0);
    return [{ key: `crop${crops[index].id}`, id: crops[index].id, name: crops[index].name, yields, zeroProduction }];
  });

  const partialYears = [
    ...new Set(
      results.flatMap((result) => (result.status === "fulfilled" ? (result.value.partial_years ?? []) : [])),
    ),
  ].sort();
  const commonYears = [...series[0].yields.keys()]
    .filter((year) => series.every((item) => item.yields.has(year)))
    .sort((a, b) => a - b);

  const rows: CompareRow[] = commonYears.map((year) => ({
    year,
    ...Object.fromEntries(series.map((item) => [item.key, item.yields.get(year) ?? null])),
  }));

  return (
    <CompareChart
      series={series.map(({ key, id, name, zeroProduction }) => ({ key, id, name, zeroProduction }))}
      rows={rows}
      partialYears={partialYears}
    />
  );
}
