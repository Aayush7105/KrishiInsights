"use client";

import { useState } from "react";
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts";
import type { RainfallTrendPoint } from "@/lib/api/types";
import { formatNumber, formatPercent, formatRainfall } from "@/lib/format";
import { ChartCard } from "@/components/shared/chart-card";
import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { TooltipRow } from "@/components/shared/tooltip-row";
import { fillYears } from "./series";

type View = "mm" | "share";

const SERIES = ["monsoon_rainfall_mm", "pre_monsoon_rainfall_mm", "rabi_rainfall_mm"] as const;

const config = {
  monsoon_rainfall_mm: { label: "Monsoon (Jun–Sep)", color: "var(--chart-rain)" },
  pre_monsoon_rainfall_mm: { label: "Pre-monsoon (Mar–May)", color: "var(--chart-3)" },
  rabi_rainfall_mm: { label: "Post-monsoon & winter (Oct–Feb)", color: "var(--chart-4)" },
} satisfies ChartConfig;

type SeasonalChartProps = {
  points: RainfallTrendPoint[];
  title: React.ReactNode;
  description: React.ReactNode;
  footer: React.ReactNode;
};

export function SeasonalChart({ points, title, description, footer }: SeasonalChartProps) {
  const [view, setView] = useState<View>("mm");
  const data = fillYears(points);
  const isShare = view === "share";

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
          aria-label="Seasonal view"
        >
          <ToggleGroupItem value="mm" className="px-3">
            mm
          </ToggleGroupItem>
          <ToggleGroupItem value="share" className="px-3">
            Share
          </ToggleGroupItem>
        </ToggleGroup>
      }
    >
      <ChartContainer config={config} className="aspect-auto h-80 w-full">
        <BarChart
          data={data}
          stackOffset={isShare ? "expand" : "none"}
          barCategoryGap="15%"
          margin={{ top: 16, right: 12, left: 4, bottom: 0 }}
        >
          <CartesianGrid vertical={false} />
          <XAxis dataKey="year" tickLine={false} axisLine={false} tickMargin={8} minTickGap={32} />
          <YAxis
            tickLine={false}
            axisLine={false}
            width={56}
            tickFormatter={(value: number) => (isShare ? formatPercent(value * 100, { decimals: 0 }) : formatNumber(value))}
          />
          <ChartTooltip
            cursor={false}
            content={
              <ChartTooltipContent
                indicator="dot"
                formatter={(value, name, item) => {
                  const annual = item.payload.annual_rainfall_mm as number | null | undefined;
                  const mm = Number(value);
                  const share = annual ? (mm / annual) * 100 : null;
                  return (
                    <TooltipRow
                      color={item.color}
                      label={config[name as keyof typeof config]?.label ?? name}
                      value={`${formatRainfall(mm)} · ${formatPercent(share, { decimals: 0 })}`}
                    />
                  );
                }}
              />
            }
          />
          <ChartLegend content={<ChartLegendContent className="flex-wrap gap-x-4 gap-y-1" />} />
          {SERIES.map((key) => (
            <Bar key={key} dataKey={key} stackId="season" fill={`var(--color-${key})`} isAnimationActive={false} />
          ))}
        </BarChart>
      </ChartContainer>
    </ChartCard>
  );
}
