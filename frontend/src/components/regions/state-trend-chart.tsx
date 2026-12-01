"use client";

import { CartesianGrid, Line, LineChart, XAxis, YAxis } from "recharts";
import type { AnnualTrendPoint } from "@/lib/api/types";
import { formatNumber, formatPercent } from "@/lib/format";
import { ChartContainer, ChartTooltip, type ChartConfig } from "@/components/ui/chart";
import { formatMeasure, formatMeasureTick, MEASURE_LABEL, type Measure } from "@/lib/measures";
import { TooltipPanel, TooltipRow } from "@/components/shared/tooltip-row";

const VALUE_KEY = { production: "production", area: "area", yield: "aggregate_yield" } as const;
const YOY_KEY = { production: "production_yoy_pct", area: "area_yoy_pct", yield: "yield_yoy_pct" } as const;

type TrendRow = { year: number; value: number | null; yoy: number | null; records: number | null };

export function StateTrendChart({ points, metric }: { points: AnnualTrendPoint[]; metric: Measure }) {
  const config = { value: { label: MEASURE_LABEL[metric], color: "var(--chart-primary)" } } satisfies ChartConfig;
  const byYear = new Map(points.map((point) => [point.year, point]));
  const years = points.map((point) => point.year);
  const data: TrendRow[] = [];
  for (let year = Math.min(...years); year <= Math.max(...years); year++) {
    const point = byYear.get(year);
    data.push({
      year,
      value: point?.[VALUE_KEY[metric]] ?? null,
      yoy: point?.[YOY_KEY[metric]] ?? null,
      records: point?.record_count ?? null,
    });
  }

  return (
    <ChartContainer config={config} className="aspect-auto h-72 w-full">
      <LineChart data={data} margin={{ left: 4, right: 12, top: 8 }} accessibilityLayer>
        <CartesianGrid vertical={false} />
        <XAxis dataKey="year" tickLine={false} axisLine={false} tickMargin={8} minTickGap={16} />
        <YAxis
          width={56}
          tickLine={false}
          axisLine={false}
          tickFormatter={(value: number) => formatMeasureTick(metric, value)}
          domain={[0, "auto"]}
        />
        <ChartTooltip
          content={({ active, payload }) => {
            const row = payload?.[0]?.payload as TrendRow | undefined;
            if (!active || !row) return null;
            return (
              <TooltipPanel title={row.year}>
                {row.records === null ? (
                  <span className="text-muted-foreground">No records reported</span>
                ) : (
                  <>
                    <TooltipRow label={MEASURE_LABEL[metric]} value={formatMeasure(metric, row.value)} color="var(--color-value)" />
                    <TooltipRow
                      label="Change vs previous reported year"
                      value={<span className={yoyTone(row.yoy)}>{formatPercent(row.yoy, { signed: true })}</span>}
                    />
                    <TooltipRow label="Records" value={formatNumber(row.records)} />
                  </>
                )}
              </TooltipPanel>
            );
          }}
        />
        <Line
          dataKey="value"
          type="linear"
          stroke="var(--color-value)"
          strokeWidth={2}
          dot={{ r: 3, fill: "var(--color-value)", strokeWidth: 0 }}
          activeDot={{ r: 5 }}
          connectNulls={false}
          isAnimationActive={false}
        />
      </LineChart>
    </ChartContainer>
  );
}

function yoyTone(value: number | null) {
  if (!value) return undefined;
  return value > 0 ? "text-(--chart-positive)" : "text-(--chart-negative)";
}
