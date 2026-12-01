"use client";

import { CartesianGrid, Line, LineChart, XAxis, YAxis } from "recharts";
import { formatNumber, formatYieldValue, UNIT } from "@/lib/format";
import { yearRange } from "@/lib/years";
import { ChartCard } from "@/components/shared/chart-card";
import { EmptyState } from "@/components/shared/empty-state";
import { SourceNote, SOURCES } from "@/components/shared/source-note";
import { type ChartConfig, ChartContainer, ChartLegend, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";

export type CompareSeries = { key: string; id: number; name: string; zeroProduction: boolean };
export type CompareRow = { year: number } & Record<string, number | null>;

const SERIES_STYLES = [
  { color: "var(--chart-1)", dash: undefined },
  { color: "var(--chart-2)", dash: "6 4" },
  { color: "var(--chart-3)", dash: "2 3" },
  { color: "var(--chart-4)", dash: "10 4 2 4" },
] as const;

type CompareChartProps = {
  series: CompareSeries[];
  rows: CompareRow[];
  partialYears: number[];
};

export function CompareChart({ series, rows, partialYears }: CompareChartProps) {
  const config: ChartConfig = Object.fromEntries(
    series.map((item, index) => {
      const style = SERIES_STYLES[index % SERIES_STYLES.length];
      return [item.key, { label: item.name, color: style.color }];
    }),
  );
  const years = rows.map((row) => row.year);
  const gaps = years.length > 1 && years[years.length - 1] - years[0] + 1 !== years.length;
  const zeroCrops = series.filter((item) => item.zeroProduction).map((item) => item.name);
  const names = series.map((item) => item.name).join(", ");

  return (
    <ChartCard
      title={`Annual yield (${UNIT.tonnesPerHectare})`}
      description={`${names} over the years all of them have records. Yield only: production scales differ too much between crops to share one axis.`}
      footer={
        <>
          <SourceNote>{SOURCES.des}</SourceNote>
          <SourceNote>
            Common complete years: {yearRange(years[0], years.at(-1))} ({formatNumber(years.length)}{" "}
            {years.length === 1 ? "year" : "years"}){gaps ? ", with gaps where a crop has no records" : ""}.
            {partialYears.length > 0 && ` ${partialYears.join(", ")} left out as a partial year.`} Yield = production ÷
            area, all states combined.
          </SourceNote>
          {zeroCrops.length > 0 && (
            <SourceNote>
              {zeroCrops.join(", ")}: DES records report zero production, so the yield line sits at 0.
            </SourceNote>
          )}
        </>
      }
    >
      {rows.length === 0 ? (
        <EmptyState
          className="min-h-64"
          title="No common years"
          description="These crops have no complete year of records in common. Try a different combination."
        />
      ) : (
        <ChartContainer config={config} className="aspect-auto h-80 w-full">
          <LineChart data={rows} margin={{ left: 4, right: 12, top: 8, bottom: 0 }}>
            <ChartLegend verticalAlign="top" content={<SeriesLegend series={series} />} />
            <CartesianGrid vertical={false} />
            <XAxis dataKey="year" tickLine={false} axisLine={false} tickMargin={8} minTickGap={16} />
            <YAxis
              tickLine={false}
              axisLine={false}
              width={48}
              domain={[0, "auto"]}
              tickFormatter={(value: number) => formatNumber(value, { decimals: 1 })}
            />
            <ChartTooltip
              cursor
              content={
                <ChartTooltipContent
                  indicator="line"
                  formatter={(value, name, item) => (
                    <div className="flex w-full items-center gap-2">
                      <span className="h-0.5 w-3 shrink-0 rounded-full" style={{ background: item.color }} />
                      <span className="text-muted-foreground">{config[String(name)]?.label ?? name}</span>
                      <span className="ml-auto font-mono font-medium text-foreground tabular-nums">
                        {formatYieldValue(Number(value))} {UNIT.tonnesPerHectare}
                      </span>
                    </div>
                  )}
                />
              }
            />
            {series.map((item, index) => (
              <Line
                key={item.key}
                dataKey={item.key}
                name={item.key}
                type="linear"
                stroke={`var(--color-${item.key})`}
                strokeWidth={2}
                strokeDasharray={SERIES_STYLES[index % SERIES_STYLES.length].dash}
                dot={false}
                activeDot={{ r: 4 }}
                isAnimationActive={false}
              />
            ))}
          </LineChart>
        </ChartContainer>
      )}
    </ChartCard>
  );
}

function SeriesLegend({ series }: { series: CompareSeries[] }) {
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-1 pb-3 text-xs" aria-label="Legend">
      {series.map((item, index) => (
        <li key={item.key} className="flex items-center gap-1.5">
          <svg width="24" height="8" aria-hidden className="shrink-0">
            <line
              x1="0"
              x2="24"
              y1="4"
              y2="4"
              stroke={`var(--color-${item.key})`}
              strokeWidth={2}
              strokeDasharray={SERIES_STYLES[index % SERIES_STYLES.length].dash}
            />
          </svg>
          {item.name}
        </li>
      ))}
    </ul>
  );
}
