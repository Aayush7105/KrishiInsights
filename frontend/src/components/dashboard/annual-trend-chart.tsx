"use client";

import { Area, AreaChart, CartesianGrid, ReferenceLine, XAxis, YAxis } from "recharts";
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart";
import { formatNumber, formatPercent, isNumber } from "@/lib/format";
import { formatMeasure, formatMeasureTick, MEASURE_LABEL, MEASURE_UNIT, type Measure } from "@/lib/measures";
import { TooltipRow } from "@/components/shared/tooltip-row";
import { cn } from "@/lib/utils";

type AnnualTrendDatum = {
  year: number;
  production: number | null;
  area: number | null;
  yield: number | null;
  productionYoy: number | null;
  areaYoy: number | null;
  yieldYoy: number | null;
  records: number;
};

const YOY_KEY: Record<Measure, keyof Pick<AnnualTrendDatum, "productionYoy" | "areaYoy" | "yieldYoy">> = {
  production: "productionYoy",
  area: "areaYoy",
  yield: "yieldYoy",
};

export function AnnualTrendChart({
  data,
  metric,
  average,
}: {
  data: AnnualTrendDatum[];
  metric: Measure;
  average: number | null;
}) {
  const unit = MEASURE_UNIT[metric];
  const config = { [metric]: { label: `${MEASURE_LABEL[metric]} (${unit})`, color: "var(--chart-primary)" } } satisfies ChartConfig;
  const yoyKey = YOY_KEY[metric];

  return (
    <ChartContainer config={config} className="aspect-auto h-64 w-full @[640px]/card:h-72">
      <AreaChart data={data} margin={{ left: 4, right: 12, top: 8 }} accessibilityLayer>
        <defs>
          <linearGradient id="trend-fill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor={`var(--color-${metric})`} stopOpacity={0.38} />
            <stop offset="95%" stopColor={`var(--color-${metric})`} stopOpacity={0.03} />
          </linearGradient>
        </defs>
        <CartesianGrid vertical={false} strokeDasharray="3 3" />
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
        {isNumber(average) && (
          <ReferenceLine
            y={average}
            stroke="var(--muted-foreground)"
            strokeDasharray="4 4"
            strokeOpacity={0.5}
            label={{
              value: "Avg",
              position: "insideTopRight",
              className: "fill-muted-foreground text-[11px]",
            }}
          />
        )}
        <ChartTooltip
          cursor={{ stroke: "var(--border)", strokeWidth: 1, strokeDasharray: "3 3" }}
          content={
            <ChartTooltipContent
              labelFormatter={(_, payload) => {
                const datum = payload?.[0]?.payload as AnnualTrendDatum | undefined;
                return datum ? `${datum.year} · ${formatNumber(datum.records)} records` : null;
              }}
              formatter={(value, _, item) => {
                const datum = item.payload as AnnualTrendDatum | undefined;
                const yoy = datum?.[yoyKey] ?? null;
                return (
                  <div className="flex w-full flex-col gap-1">
                    <TooltipRow
                      color={`var(--color-${metric})`}
                      label={MEASURE_LABEL[metric]}
                      value={formatMeasure(metric, typeof value === "number" ? value : null, { compact: true })}
                    />
                    <TooltipRow
                      label="YoY change"
                      value={
                        <span
                          className={cn(
                            isNumber(yoy) && yoy > 0 && "text-(--chart-positive)",
                            isNumber(yoy) && yoy < 0 && "text-(--chart-negative)",
                          )}
                        >
                          {formatPercent(yoy, { signed: true })}
                        </span>
                      }
                    />
                  </div>
                );
              }}
            />
          }
        />
        <Area
          dataKey={metric}
          type="monotone"
          fill="url(#trend-fill)"
          stroke={`var(--color-${metric})`}
          strokeWidth={2.25}
          dot={{ r: 2.5, fill: `var(--color-${metric})`, strokeWidth: 0 }}
          activeDot={{ r: 5, strokeWidth: 2, stroke: "var(--background)" }}
          connectNulls={false}
          isAnimationActive={false}
        />
      </AreaChart>
    </ChartContainer>
  );
}