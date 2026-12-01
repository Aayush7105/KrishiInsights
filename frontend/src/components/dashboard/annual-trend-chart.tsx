"use client";

import { Area, AreaChart, CartesianGrid, XAxis, YAxis } from "recharts";
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart";
import { formatNumber } from "@/lib/format";
import { formatMeasure, formatMeasureTick, MEASURE_LABEL, MEASURE_UNIT, type Measure } from "@/lib/measures";
import { TooltipRow } from "@/components/shared/tooltip-row";

type AnnualTrendDatum = {
  year: number;
  production: number | null;
  area: number | null;
  yield: number | null;
  records: number;
};

export function AnnualTrendChart({ data, metric }: { data: AnnualTrendDatum[]; metric: Measure }) {
  const unit = MEASURE_UNIT[metric];
  const config = { [metric]: { label: `${MEASURE_LABEL[metric]} (${unit})`, color: "var(--chart-primary)" } } satisfies ChartConfig;

  return (
    <ChartContainer config={config} className="aspect-auto h-64 w-full @[640px]/card:h-72">
      <AreaChart data={data} margin={{ left: 4, right: 12, top: 8 }} accessibilityLayer>
        <defs>
          <linearGradient id="trend-fill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor={`var(--color-${metric})`} stopOpacity={0.4} />
            <stop offset="95%" stopColor={`var(--color-${metric})`} stopOpacity={0.05} />
          </linearGradient>
        </defs>
        <CartesianGrid vertical={false} />
        <XAxis dataKey="year" tickLine={false} axisLine={false} tickMargin={8} minTickGap={24} />
        <YAxis
          tickLine={false}
          axisLine={false}
          tickMargin={4}
          width={64}
          domain={[0, "auto"]}
          tickFormatter={(value: number) => formatMeasureTick(metric, value)}
          label={{ value: unit, position: "insideTopLeft", offset: 0, dy: -8, className: "fill-muted-foreground" }}
        />
        <ChartTooltip
          cursor={false}
          content={
            <ChartTooltipContent
              labelFormatter={(_, payload) => {
                const datum = payload?.[0]?.payload as AnnualTrendDatum | undefined;
                return datum ? `${datum.year} · ${formatNumber(datum.records)} records` : null;
              }}
              formatter={(value) => (
                <TooltipRow
                  label={MEASURE_LABEL[metric]}
                  value={formatMeasure(metric, typeof value === "number" ? value : null, { compact: true })}
                />
              )}
            />
          }
        />
        <Area
          dataKey={metric}
          type="monotone"
          fill="url(#trend-fill)"
          stroke={`var(--color-${metric})`}
          strokeWidth={2}
          connectNulls={false}
          isAnimationActive={false}
        />
      </AreaChart>
    </ChartContainer>
  );
}
