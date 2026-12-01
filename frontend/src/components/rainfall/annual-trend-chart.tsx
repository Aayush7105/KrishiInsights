"use client";

import { useState } from "react";
import { Bar, BarChart, CartesianGrid, Cell, Line, LineChart, ReferenceArea, ReferenceLine, XAxis, YAxis } from "recharts";
import type { RainfallTrendPoint } from "@/lib/api/types";
import { formatNumber, formatPercent, formatRainfall } from "@/lib/format";
import { ChartCard } from "@/components/shared/chart-card";
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { fillYears, rainTone } from "./series";
import { TooltipRow } from "@/components/shared/tooltip-row";

type View = "total" | "deviation";

const config = {
  annual_rainfall_mm: { label: "Annual rainfall", color: "var(--chart-rain)" },
  excess: { label: "Above LPA", color: "var(--chart-rain)" },
  deficit: { label: "Below LPA", color: "var(--chart-negative)" },
} satisfies ChartConfig;

const NORMAL_BAND_PCT = 10;

type AnnualTrendChartProps = {
  points: RainfallTrendPoint[];
  lpa: number | null | undefined;
  title: React.ReactNode;
  description: React.ReactNode;
  footer: React.ReactNode;
};

export function AnnualTrendChart({ points, lpa, title, description, footer }: AnnualTrendChartProps) {
  const [view, setView] = useState<View>("total");
  const data = fillYears(points);
  const deviationTicks = percentTicks(points.map((point) => point.lpa_deviation_pct));

  return (
    <ChartCard
      title={title}
      description={description}
      footer={footer}
      action={
        <ToggleGroup
          type="single"
          variant="outline"
          size="sm"
          spacing={0}
          value={view}
          onValueChange={(next) => next && setView(next as View)}
          aria-label="Trend view"
        >
          <ToggleGroupItem value="total" className="px-3">
            Total
          </ToggleGroupItem>
          <ToggleGroupItem value="deviation" className="px-3">
            vs LPA
          </ToggleGroupItem>
        </ToggleGroup>
      }
    >
      <ChartContainer config={config} className="aspect-auto h-72 w-full">
        {view === "total" ? (
          <LineChart data={data} margin={{ top: 16, right: 12, left: 4, bottom: 0 }}>
            <CartesianGrid vertical={false} />
            <XAxis dataKey="year" tickLine={false} axisLine={false} tickMargin={8} minTickGap={32} />
            <YAxis
              tickLine={false}
              axisLine={false}
              width={56}
              domain={["auto", "auto"]}
              tickFormatter={(value: number) => formatNumber(value)}
            />
            {lpa != null && (
              <>
                <ReferenceArea
                  y1={lpa * (1 - NORMAL_BAND_PCT / 100)}
                  y2={lpa * (1 + NORMAL_BAND_PCT / 100)}
                  fill="var(--muted-foreground)"
                  fillOpacity={0.08}
                  ifOverflow="extendDomain"
                />
                <ReferenceLine
                  y={lpa}
                  stroke="var(--muted-foreground)"
                  strokeOpacity={0.6}
                  strokeDasharray="4 4"
                />
              </>
            )}
            <ChartTooltip
              cursor
              content={
                <ChartTooltipContent
                  hideIndicator
                  formatter={(value, _name, item) => (
                    <TooltipRow
                      color="var(--color-annual_rainfall_mm)"
                      label="Annual"
                      value={formatRainfall(Number(value))}
                      note={
                        <>
                          <span className={rainTone(item.payload.lpa_deviation_pct)}>
                            {formatPercent(item.payload.lpa_deviation_pct, { signed: true })}
                          </span>{" "}
                          vs LPA · {item.payload.rainfall_category ?? ""}
                        </>
                      }
                    />
                  )}
                />
              }
            />
            <Line
              dataKey="annual_rainfall_mm"
              type="linear"
              stroke="var(--color-annual_rainfall_mm)"
              strokeWidth={2}
              dot={false}
              connectNulls={false}
              isAnimationActive={false}
            />
          </LineChart>
        ) : (
          <BarChart data={data} margin={{ top: 16, right: 12, left: 4, bottom: 0 }} barCategoryGap="15%">
            <CartesianGrid vertical={false} />
            <XAxis dataKey="year" tickLine={false} axisLine={false} tickMargin={8} minTickGap={32} />
            <YAxis
              tickLine={false}
              axisLine={false}
              width={56}
              domain={[deviationTicks[0], deviationTicks[deviationTicks.length - 1]]}
              ticks={deviationTicks}
              tickFormatter={(value: number) => formatPercent(value, { decimals: 0, signed: true })}
            />
            <ReferenceLine y={0} stroke="var(--border)" />
            {[NORMAL_BAND_PCT, -NORMAL_BAND_PCT].map((threshold) => (
              <ReferenceLine
                key={threshold}
                y={threshold}
                stroke="var(--muted-foreground)"
                strokeOpacity={0.5}
                strokeDasharray="4 4"
              />
            ))}
            <ChartTooltip
              cursor={false}
              content={
                <ChartTooltipContent
                  hideIndicator
                  formatter={(value, _name, item) => (
                    <TooltipRow
                      color={Number(value) < 0 ? "var(--color-deficit)" : "var(--color-excess)"}
                      label="vs LPA"
                      value={<span className={rainTone(Number(value))}>{formatPercent(Number(value), { signed: true })}</span>}
                      note={`${formatRainfall(item.payload.annual_rainfall_mm)} · ${item.payload.rainfall_category ?? ""}`}
                    />
                  )}
                />
              }
            />
            <Bar dataKey="lpa_deviation_pct" isAnimationActive={false}>
              {data.map((point) => (
                <Cell
                  key={point.year}
                  fill={(point.lpa_deviation_pct ?? 0) < 0 ? "var(--color-deficit)" : "var(--color-excess)"}
                />
              ))}
            </Bar>
          </BarChart>
        )}
      </ChartContainer>
      {view === "deviation" && (
        <p className="mt-2 text-xs text-muted-foreground">
          Dashed lines mark ±{NORMAL_BAND_PCT}% of LPA. Bars beyond them are deficit (red, below) or excess (blue, above) years.
        </p>
      )}
      {view === "total" && lpa != null && (
        <p className="mt-2 text-xs text-muted-foreground">
          Dashed line: long-period average (LPA), {formatRainfall(lpa)}. Shaded band: normal range, within ±{NORMAL_BAND_PCT}% of
          LPA.
        </p>
      )}
    </ChartCard>
  );
}

function percentTicks(values: (number | null | undefined)[]) {
  const valid = values.filter((value): value is number => value != null);
  const min = Math.min(-NORMAL_BAND_PCT, ...valid);
  const max = Math.max(NORMAL_BAND_PCT, ...valid);
  const step = max - min > 120 ? 50 : 25;
  const ticks = [];
  for (let tick = Math.floor(min / step) * step; tick <= Math.ceil(max / step) * step; tick += step) ticks.push(tick);
  return ticks;
}
