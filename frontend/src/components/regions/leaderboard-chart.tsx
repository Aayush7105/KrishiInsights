"use client";

import { useRouter } from "next/navigation";
import { useIsMobile } from "@/hooks/use-mobile";
import { Bar, BarChart, CartesianGrid, LabelList, XAxis, YAxis } from "recharts";
import type { StateRankingItem } from "@/lib/api/types";
import { formatNumber } from "@/lib/format";
import { ChartContainer, ChartTooltip, type ChartConfig } from "@/components/ui/chart";
import { formatMeasure, formatMeasureTick, type Measure } from "@/lib/measures";
import { CategoryTick } from "@/components/shared/category-tick";
import { TooltipPanel, TooltipRow } from "@/components/shared/tooltip-row";
import { useStateHref } from "./use-state-href";

type LeaderboardMetric = Measure | "diversity";

const VALUE_KEY = {
  production: "total_production",
  area: "total_area",
  yield: "aggregate_yield",
  diversity: "crop_diversity_count",
} as const satisfies Record<LeaderboardMetric, keyof StateRankingItem>;

const config = { value: { label: "Value", color: "var(--chart-primary)" } } satisfies ChartConfig;

function formatValue(metric: LeaderboardMetric, value: number | null | undefined, compact = false) {
  return metric === "diversity" ? `${formatNumber(value)} crops` : formatMeasure(metric, value, { compact });
}

export function LeaderboardChart({ items, metric, limit = 10 }: { items: StateRankingItem[]; metric: LeaderboardMetric; limit?: number }) {
  const router = useRouter();
  const isMobile = useIsMobile();
  const stateHref = useStateHref();
  const key = VALUE_KEY[metric];
  const data = items
    .filter((item) => item[key] !== null && item[key] !== undefined)
    .sort((a, b) => (b[key] ?? 0) - (a[key] ?? 0))
    .slice(0, limit)
    .map((item) => ({ ...item, value: item[key] }));

  return (
    <ChartContainer config={config} className="aspect-auto w-full" style={{ height: Math.max(data.length * 36 + 40, 120) }}>
      <BarChart data={data} layout="vertical" margin={{ left: 0, right: 72 }} barCategoryGap={6} accessibilityLayer>
        <CartesianGrid horizontal={false} />
        <YAxis
          type="category"
          dataKey="state_name"
          width={isMobile ? 108 : 150}
          tickLine={false}
          axisLine={false}
          tick={(props) => <CategoryTick {...props} maxLength={isMobile ? 14 : 20} />}
        />
        <XAxis
          type="number"
          tickLine={false}
          axisLine={false}
          tickFormatter={(value: number) => (metric === "diversity" ? formatNumber(value) : formatMeasureTick(metric, value))}
        />
        <ChartTooltip
          cursor={{ fill: "var(--muted)" }}
          content={({ active, payload }) => {
            const row = payload?.[0]?.payload as (typeof data)[number] | undefined;
            if (!active || !row) return null;
            return (
              <TooltipPanel title={<>#{row.rank} {row.state_name}</>}>
                <TooltipRow label="Production" value={formatMeasure("production", row.total_production)} />
                <TooltipRow label="Area" value={formatMeasure("area", row.total_area)} />
                <TooltipRow label="Aggregate yield" value={formatMeasure("yield", row.aggregate_yield)} />
                <TooltipRow label="Crops grown" value={formatNumber(row.crop_diversity_count)} />
                <TooltipRow label="Records" value={formatNumber(row.record_count)} />
              </TooltipPanel>
            );
          }}
        />
        <Bar
          isAnimationActive={false}
          dataKey="value"
          fill="var(--color-value)"
          radius={4}
          className="cursor-pointer"
          onClick={(entry) => {
            const stateId = (entry.payload as StateRankingItem | undefined)?.state_id;
            if (stateId) router.push(stateHref(stateId));
          }}
        >
          <LabelList
            dataKey="value"
            position="right"
            className="fill-muted-foreground tabular-nums"
            formatter={(value) => formatValue(metric, typeof value === "number" ? value : null, true)}
          />
        </Bar>
      </BarChart>
    </ChartContainer>
  );
}
