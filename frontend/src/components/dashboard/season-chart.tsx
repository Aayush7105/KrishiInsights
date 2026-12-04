"use client";

import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts";
import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import { formatNumber, formatPercent, formatYield } from "@/lib/format";
import { TooltipRow } from "@/components/shared/tooltip-row";

type SeasonDatum = {
  season: string;
  productionShare: number | null;
  areaShare: number | null;
  yield: number | null;
  crops: number;
};

const config = {
  productionShare: { label: "Share of production", color: "var(--chart-1)" },
  areaShare: { label: "Share of area", color: "var(--chart-2)" },
} satisfies ChartConfig;

function SeasonTick({ x = 0, y = 0, payload }: { x?: number | string; y?: number | string; payload?: { value?: string } }) {
  const words = String(payload?.value ?? "").split(" ");
  return (
    <text x={x} y={y} dy={12} textAnchor="middle" className="fill-muted-foreground text-xs">
      {words.map((word, index) => (
        <tspan key={word} x={x} dy={index === 0 ? 12 : 13}>
          {word}
        </tspan>
      ))}
    </text>
  );
}

export function SeasonChart({ data }: { data: SeasonDatum[] }) {
  return (
    <ChartContainer config={config} className="aspect-auto h-64 w-full">
      <BarChart data={data} margin={{ left: 0, right: 4, top: 8 }} barGap={3} accessibilityLayer>
        <CartesianGrid vertical={false} strokeDasharray="3 3" />
        <XAxis dataKey="season" tickLine={false} axisLine={false} interval={0} height={36} tick={<SeasonTick />} />
        <YAxis tickLine={false} axisLine={false} width={40} tickFormatter={(value: number) => `${value}%`} />
        <ChartTooltip
          cursor={{ fill: "var(--muted)", opacity: 0.35 }}
          content={
            <ChartTooltipContent
              labelFormatter={(_, payload) => {
                const datum = payload?.[0]?.payload as SeasonDatum | undefined;
                return datum ? `${datum.season} · ${formatNumber(datum.crops)} crops · ${formatYield(datum.yield)}` : null;
              }}
              formatter={(value, name, item) => (
                <TooltipRow
                  color={item.color}
                  label={config[name as keyof typeof config]?.label ?? name}
                  value={formatPercent(typeof value === "number" ? value : null)}
                />
              )}
            />
          }
        />
        <ChartLegend content={<ChartLegendContent />} itemSorter={null} />
        <Bar dataKey="productionShare" fill="var(--color-productionShare)" radius={[5, 5, 0, 0]} isAnimationActive={false} />
        <Bar dataKey="areaShare" fill="var(--color-areaShare)" radius={[5, 5, 0, 0]} isAnimationActive={false} />
      </BarChart>
    </ChartContainer>
  );
}