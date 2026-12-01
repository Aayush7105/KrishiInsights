"use client";

import { useSearchParams } from "next/navigation";
import { CartesianGrid, Line, LineChart, XAxis, YAxis } from "recharts";
import { formatCompact, formatCompactTick, formatNumber, formatYieldValue } from "@/lib/format";
import { ChartCard } from "@/components/shared/chart-card";
import { EmptyState } from "@/components/shared/empty-state";
import { MetricToggle } from "@/components/shared/metric-toggle";
import { SourceNote, SOURCES } from "@/components/shared/source-note";
import { TooltipRow } from "@/components/shared/tooltip-row";
import { type ChartConfig, ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";

export type TrendRow = { year: number; production: number | null; yield: number | null };

const chartConfig = {
  production: { label: "Production", color: "var(--chart-primary)" },
  yield: { label: "Yield", color: "var(--chart-primary)" },
} satisfies ChartConfig;

const TREND_OPTIONS = [
  { value: "production", label: "Production" },
  { value: "yield", label: "Yield" },
] as const;

type CropTrendChartProps = {
  cropName: string;
  rows: TrendRow[];
  units: { production: string; yield: string };
  notes: string[];
  zeroProduction: boolean;
};

export function CropTrendChart({ cropName, rows, units, notes, zeroProduction }: CropTrendChartProps) {
  const measure = useSearchParams().get("trend") === "yield" ? "yield" : "production";
  const unit = units[measure];
  const format = (value: number | null) =>
    measure === "production" ? formatCompact(value) : formatYieldValue(value, units.yield);
  const plotted = rows.filter((row) => row[measure] !== null).length;

  return (
    <ChartCard
      title={`Annual ${measure} (${unit})`}
      description={
        measure === "production"
          ? `Total ${cropName} harvested each year, all states combined.`
          : `Production ÷ area each year: how much ${cropName} each hectare gave.`
      }
      action={
        <MetricToggle
          param="trend"
          options={TREND_OPTIONS}
          defaultValue="production"
          label="Trend measure"
          disabled={zeroProduction}
        />
      }
      footer={
        <>
          <SourceNote>{SOURCES.des}</SourceNote>
          {notes.map((note) => (
            <SourceNote key={note}>{note}</SourceNote>
          ))}
        </>
      }
    >
      {zeroProduction || plotted === 0 ? (
        <EmptyState
          className="min-h-64"
          title="No production to plot"
          description={`DES records list cultivated area for ${cropName} but report zero production in every year, so there is no production or yield trend.`}
        />
      ) : (
        <ChartContainer config={chartConfig} className="aspect-auto h-72 w-full">
          <LineChart data={rows} margin={{ left: 4, right: 12, top: 8, bottom: 0 }}>
            <CartesianGrid vertical={false} />
            <XAxis dataKey="year" tickLine={false} axisLine={false} tickMargin={8} minTickGap={16} />
            <YAxis
              tickLine={false}
              axisLine={false}
              width={64}
              domain={[0, "auto"]}
              tickFormatter={(value: number) =>
                measure === "production" ? formatCompactTick(value) : formatNumber(value, { decimals: 2 })
              }
            />
            <ChartTooltip
              cursor
              content={
                <ChartTooltipContent
                  indicator="line"
                  formatter={(value) => (
                    <TooltipRow label={chartConfig[measure].label} value={`${format(Number(value))} ${unit}`} />
                  )}
                />
              }
            />
            <Line
              key={measure}
              dataKey={measure}
              type="linear"
              stroke={`var(--color-${measure})`}
              strokeWidth={2}
              dot={{ r: 3, fill: `var(--color-${measure})`, strokeWidth: 0 }}
              activeDot={{ r: 5 }}
              connectNulls={false}
              isAnimationActive={false}
            />
          </LineChart>
        </ChartContainer>
      )}
    </ChartCard>
  );
}
