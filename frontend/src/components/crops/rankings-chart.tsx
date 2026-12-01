"use client";

import { Bar, BarChart, Cell, LabelList, XAxis, YAxis } from "recharts";
import { useQueryParams } from "@/hooks/use-query-params";
import { formatCompact, formatNumber, formatYieldValue, UNIT } from "@/lib/format";
import { DEFAULT_MEASURE, MEASURE_OPTIONS, type Measure } from "@/lib/measures";
import { CategoryTick } from "@/components/shared/category-tick";
import { ChartCard } from "@/components/shared/chart-card";
import { MetricToggle } from "@/components/shared/metric-toggle";
import { SourceNote, SOURCES } from "@/components/shared/source-note";
import { TooltipRow } from "@/components/shared/tooltip-row";
import { type ChartConfig, ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";
import { PROFILE_ANCHOR } from "./crop-catalog";

export type RankedCrop = { id: number; name: string; value: number | null };

const METRICS: Record<Measure, { label: string; unit: string; format: (value: number | null) => string }> = {
  production: { label: "production", unit: UNIT.tonnes, format: formatCompact },
  area: { label: "cultivated area", unit: UNIT.hectares, format: formatCompact },
  yield: { label: "yield", unit: UNIT.tonnesPerHectare, format: (value) => formatYieldValue(value) },
};

type RankingsChartProps = {
  items: RankedCrop[];
  metric: Measure;
  selectedCropId?: number;
  minObservations: number;
};

export function RankingsChart({ items, metric, selectedCropId, minObservations }: RankingsChartProps) {
  const { setParams } = useQueryParams();
  const { label, unit, format } = METRICS[metric];
  const hasSelection = items.some((item) => item.id === selectedCropId);
  const chartConfig = {
    value: { label: "Value", color: hasSelection ? "var(--chart-muted)" : "var(--chart-primary)" },
    selected: { label: "Selected", color: "var(--chart-primary)" },
  } satisfies ChartConfig;

  const selectCrop = (cropId: number) => {
    setParams({ crop_id: cropId });
    document.getElementById(PROFILE_ANCHOR)?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <ChartCard
      title={`Top ${items.length} crops by ${label} (${unit})`}
      description="Totals across all DES records. Click a bar to open that crop's profile."
      action={<MetricToggle param="metric" options={MEASURE_OPTIONS} defaultValue={DEFAULT_MEASURE} label="Ranking metric" />}
      footer={
        <>
          <SourceNote>{SOURCES.des}</SourceNote>
          <SourceNote>
            Field crops with at least {formatNumber(minObservations)} district records. Coconut (counted in nuts) is left
            out so every crop is ranked in tonnes; DES summary rows such as Total foodgrain are excluded at the source.
          </SourceNote>
        </>
      }
    >
      <ChartContainer config={chartConfig} className="aspect-auto w-full" style={{ height: Math.max(items.length * 30 + 16, 160) }}>
        <BarChart data={items} layout="vertical" margin={{ left: 0, right: 64, top: 0, bottom: 0 }} barCategoryGap={4}>
          <YAxis
            type="category"
            dataKey="name"
            tickLine={false}
            axisLine={false}
            width={132}
            interval={0}
            tick={(props) => <CategoryTick {...props} maxLength={18} />}
          />
          <XAxis type="number" dataKey="value" hide />
          <ChartTooltip
            cursor={false}
            content={
              <ChartTooltipContent
                hideIndicator
                formatter={(value) => (
                  <TooltipRow label={<span className="capitalize">{label}</span>} value={`${format(Number(value))} ${unit}`} />
                )}
              />
            }
          />
          <Bar
            dataKey="value"
            radius={4}
            className="cursor-pointer"
            isAnimationActive={false}
            onClick={(_, index) => {
              const crop = items[index];
              if (crop) selectCrop(crop.id);
            }}
          >
            {items.map((item) => (
              <Cell key={item.id} fill={item.id === selectedCropId ? "var(--color-selected)" : "var(--color-value)"} />
            ))}
            <LabelList
              dataKey="value"
              position="right"
              offset={8}
              className="fill-muted-foreground tabular-nums"
              fontSize={12}
              formatter={(value: unknown) => format(typeof value === "number" ? value : null)}
            />
          </Bar>
        </BarChart>
      </ChartContainer>
    </ChartCard>
  );
}
