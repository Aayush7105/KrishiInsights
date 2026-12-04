"use client";

import { Bar, BarChart, Cell, ReferenceLine, XAxis, YAxis } from "recharts";
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart";
import { cn } from "@/lib/utils";
import { formatPercent, formatRainfall } from "@/lib/format";
import { signedTextClass } from "./signed-text";

type RainfallDatum = {
  year: number;
  deviation: number | null;
  rainfall: number | null;
  category: string | null;
};

const config = {
  above: { label: "Above average", color: "var(--chart-rain)" },
  below: { label: "Below average", color: "var(--chart-negative)" },
} satisfies ChartConfig;

export function RainfallSparkline({ data }: { data: RainfallDatum[] }) {
  const first = data[0]?.year;
  const last = data.at(-1)?.year;

  return (
    <div className="flex flex-col gap-1.5">
      <ChartContainer config={config} className="aspect-auto h-32 w-full">
        <BarChart data={data} margin={{ left: 0, right: 0, top: 4, bottom: 0 }} barCategoryGap={1} accessibilityLayer>
          <XAxis dataKey="year" hide />
          <YAxis hide domain={["dataMin", "dataMax"]} />
          <ReferenceLine y={0} stroke="var(--border)" strokeDasharray="3 3" />
          <ChartTooltip
            cursor={{ fill: "var(--muted)", opacity: 0.35 }}
            content={
              <ChartTooltipContent
                hideIndicator
                labelFormatter={(_, payload) => {
                  const datum = payload?.[0]?.payload as RainfallDatum | undefined;
                  if (!datum) return null;
                  return datum.category ? `${datum.year} · ${datum.category}` : String(datum.year);
                }}
                formatter={(_, __, item) => {
                  const datum = item.payload as RainfallDatum;
                  return (
                    <div className="flex w-full flex-col gap-1">
                      <span className="font-mono font-medium tabular-nums text-foreground">
                        {formatRainfall(datum.rainfall)}
                      </span>
                      <span className="text-muted-foreground">
                        <span className={cn("font-medium tabular-nums", signedTextClass(datum.deviation))}>
                          {formatPercent(datum.deviation, { signed: true })}
                        </span>{" "}
                        vs long-period average
                      </span>
                    </div>
                  );
                }}
              />
            }
          />
          <Bar dataKey="deviation" radius={1} isAnimationActive={false}>
            {data.map((datum) => (
              <Cell key={datum.year} fill={(datum.deviation ?? 0) < 0 ? "var(--color-below)" : "var(--color-above)"} />
            ))}
          </Bar>
        </BarChart>
      </ChartContainer>
      <div className="flex items-center justify-between text-xs text-muted-foreground tabular-nums">
        <span>{first}</span>
        <span className="text-[11px]">0% baseline (LPA)</span>
        <span>{last}</span>
      </div>
    </div>
  );
}