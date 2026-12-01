"use client";

import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts";
import type { SeasonSummary } from "@/lib/api/types";
import { formatNumber, formatPercent } from "@/lib/format";
import { ChartContainer, ChartLegend, ChartLegendContent, ChartTooltip, type ChartConfig } from "@/components/ui/chart";
import { formatMeasure } from "@/lib/measures";
import { TooltipPanel, TooltipRow } from "@/components/shared/tooltip-row";

const config = {
  production_share_pct: { label: "Share of production", color: "var(--chart-1)" },
  area_share_pct: { label: "Share of area", color: "var(--chart-2)" },
} satisfies ChartConfig;

export function SeasonalChart({ seasons }: { seasons: SeasonSummary[] }) {
  return (
    <ChartContainer config={config} className="aspect-auto w-full" style={{ height: seasons.length * 56 + 72 }}>
      <BarChart data={seasons} layout="vertical" margin={{ left: 0, right: 16 }} barGap={2} barCategoryGap={10} accessibilityLayer>
        <CartesianGrid horizontal={false} />
        <YAxis type="category" dataKey="season" width={84} tickLine={false} axisLine={false} />
        <XAxis type="number" domain={[0, 100]} tickLine={false} axisLine={false} tickFormatter={(value: number) => `${value}%`} />
        <ChartTooltip
          cursor={{ fill: "var(--muted)" }}
          content={({ active, payload }) => {
            const row = payload?.[0]?.payload as SeasonSummary | undefined;
            if (!active || !row) return null;
            return (
              <TooltipPanel title={row.season}>
                <TooltipRow label="Share of production" value={formatPercent(row.production_share_pct)} color="var(--color-production_share_pct)" />
                <TooltipRow label="Share of area" value={formatPercent(row.area_share_pct)} color="var(--color-area_share_pct)" />
                <TooltipRow label="Production" value={formatMeasure("production", row.total_production)} />
                <TooltipRow label="Area" value={formatMeasure("area", row.total_area)} />
                <TooltipRow label="Aggregate yield" value={formatMeasure("yield", row.aggregate_yield)} />
                <TooltipRow label="Crops" value={formatNumber(row.distinct_crops)} />
              </TooltipPanel>
            );
          }}
        />
        <ChartLegend content={<ChartLegendContent />} itemSorter={null} />
        <Bar isAnimationActive={false} dataKey="production_share_pct" fill="var(--color-production_share_pct)" radius={4} />
        <Bar isAnimationActive={false} dataKey="area_share_pct" fill="var(--color-area_share_pct)" radius={4} />
      </BarChart>
    </ChartContainer>
  );
}
