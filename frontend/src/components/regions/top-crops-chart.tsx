"use client";

import { Bar, BarChart, CartesianGrid, LabelList, XAxis, YAxis } from "recharts";
import type { CropRankingItem } from "@/lib/api/types";
import { formatCompact, formatCompactTick, formatNumber } from "@/lib/format";
import { ChartContainer, ChartTooltip, type ChartConfig } from "@/components/ui/chart";
import { formatMeasure } from "@/lib/measures";
import { CategoryTick } from "@/components/shared/category-tick";
import { TooltipPanel, TooltipRow } from "@/components/shared/tooltip-row";

const config = { total_production: { label: "Production", color: "var(--chart-primary)" } } satisfies ChartConfig;

export function TopCropsChart({ crops }: { crops: CropRankingItem[] }) {
  return (
    <ChartContainer config={config} className="aspect-auto w-full" style={{ height: crops.length * 32 + 40 }}>
      <BarChart data={crops} layout="vertical" margin={{ left: 0, right: 72 }} barCategoryGap={5} accessibilityLayer>
        <CartesianGrid horizontal={false} />
        <YAxis
          type="category"
          dataKey="crop_name"
          width={112}
          interval={0}
          tickLine={false}
          axisLine={false}
          tick={(props) => <CategoryTick {...props} maxLength={14} />}
        />
        <XAxis type="number" tickLine={false} axisLine={false} tickFormatter={formatCompactTick} />
        <ChartTooltip
          cursor={{ fill: "var(--muted)" }}
          content={({ active, payload }) => {
            const row = payload?.[0]?.payload as CropRankingItem | undefined;
            if (!active || !row) return null;
            return (
              <TooltipPanel
                title={
                  <>
                    {row.crop_name}
                    {row.crop_category && <span className="font-normal text-muted-foreground"> · {row.crop_category}</span>}
                  </>
                }
              >
                <TooltipRow label="Production" value={formatMeasure("production", row.total_production)} color="var(--color-total_production)" />
                <TooltipRow label="Area" value={formatMeasure("area", row.total_area)} />
                <TooltipRow label="Yield" value={formatMeasure("yield", row.aggregate_yield)} />
                <TooltipRow label="Records" value={formatNumber(row.observations)} />
              </TooltipPanel>
            );
          }}
        />
        <Bar isAnimationActive={false} dataKey="total_production" fill="var(--color-total_production)" radius={4}>
          <LabelList
            dataKey="total_production"
            position="right"
            className="fill-muted-foreground tabular-nums"
            formatter={(value) => (typeof value === "number" ? `${formatCompact(value)} t` : "")}
          />
        </Bar>
      </BarChart>
    </ChartContainer>
  );
}
