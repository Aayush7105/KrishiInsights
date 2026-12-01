"use client";

import { useState } from "react";
import { Bar, BarChart, Cell, LabelList, XAxis, YAxis } from "recharts";
import type { RainfallRegionItem } from "@/lib/api/types";
import { formatNumber, formatPercent, formatRainfall } from "@/lib/format";
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { CategoryTick } from "@/components/shared/category-tick";
import { TooltipRow } from "@/components/shared/tooltip-row";

const METRICS = {
  avg_annual_rainfall_mm: { label: "Annual", format: (value: number) => formatNumber(value) },
  avg_monsoon_rainfall_mm: { label: "Monsoon", format: (value: number) => formatNumber(value) },
  cv_pct: { label: "Variability (CV)", format: (value: number) => formatPercent(value, { decimals: 0 }) },
} as const;

type Metric = keyof typeof METRICS;


const ROW_HEIGHT = 26;

export function StateRainfallChart({ items, selectedStateId }: { items: RainfallRegionItem[]; selectedStateId?: number }) {
  const [metric, setMetric] = useState<Metric>("avg_annual_rainfall_mm");
  const { format } = METRICS[metric];
  const config = {
    value: { label: "Value", color: selectedStateId ? "var(--chart-muted)" : "var(--chart-rain)" },
    selected: { label: "Selected state", color: "var(--chart-rain)" },
  } satisfies ChartConfig;
  const data = items
    .filter((item) => item[metric] != null)
    .map((item) => ({ ...item, value: item[metric] as number }))
    .sort((a, b) => b.value - a.value);

  return (
    <div className="flex flex-col gap-3">
      <ToggleGroup
        type="single"
        variant="outline"
        size="sm"
        spacing={0}
        value={metric}
        onValueChange={(next) => next && setMetric(next as Metric)}
        aria-label="Rank states by"
        className="self-start"
      >
        {Object.entries(METRICS).map(([key, { label }]) => (
          <ToggleGroupItem key={key} value={key} className="px-3">
            {label}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
      <p className="text-xs text-muted-foreground">
        {metric === "cv_pct"
          ? "Coefficient of variation: year-to-year standard deviation as a % of the state's mean. Higher means less dependable rainfall."
          : `Mean ${metric === "avg_monsoon_rainfall_mm" ? "June–September" : "annual"} rainfall in mm over each state's full record.`}
      </p>
      <ChartContainer config={config} className="aspect-auto w-full" style={{ height: data.length * ROW_HEIGHT + 16 }}>
        <BarChart data={data} layout="vertical" margin={{ top: 0, right: 48, left: 0, bottom: 0 }} barCategoryGap={4}>
          <XAxis type="number" hide domain={[0, "dataMax"]} />
          <YAxis
            type="category"
            dataKey="state_name"
            tickLine={false}
            axisLine={false}
            width={150}
            interval={0}
            tick={(props) => <CategoryTick {...props} maxLength={20} />}
          />
          <ChartTooltip
            cursor={false}
            content={
              <ChartTooltipContent
                hideIndicator
                labelKey="state_name"
                labelFormatter={(_, payload) => payload[0]?.payload.state_name}
                formatter={(_value, _name, item) => {
                  const row = item.payload as RainfallRegionItem;
                  return (
                    <div className="flex flex-col gap-1">
                      <TooltipRow label="Annual" value={formatRainfall(row.avg_annual_rainfall_mm)} />
                      <TooltipRow label="Monsoon" value={formatRainfall(row.avg_monsoon_rainfall_mm)} />
                      <TooltipRow label="Variability (CV)" value={formatPercent(row.cv_pct)} />
                      <TooltipRow
                        label="Record"
                        value={`${row.first_year ?? "—"}–${row.last_year ?? "—"}`}
                        note={`${formatNumber(row.years_recorded)} years with data`}
                      />
                    </div>
                  );
                }}
              />
            }
          />
          <Bar dataKey="value" radius={[0, 4, 4, 0]} isAnimationActive={false}>
            {data.map((item) => (
              <Cell
                key={item.state_id}
                fill={item.state_id === selectedStateId ? "var(--color-selected)" : "var(--color-value)"}
              />
            ))}
            <LabelList
              dataKey="value"
              position="right"
              offset={6}
              className="fill-muted-foreground tabular-nums"
              fontSize={12}
              formatter={(value) => format(Number(value))}
            />
          </Bar>
        </BarChart>
      </ChartContainer>
    </div>
  );
}
