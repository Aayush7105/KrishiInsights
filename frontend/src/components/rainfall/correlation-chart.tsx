"use client";

import { Bar, BarChart, CartesianGrid, Cell, LabelList, ReferenceLine, XAxis, YAxis } from "recharts";
import { formatCorrelation, formatNumber } from "@/lib/format";
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart";
import { describeCorrelation, formatPValue, type CorrelationRow } from "./correlation";
import { CategoryTick } from "@/components/shared/category-tick";
import { TooltipRow } from "@/components/shared/tooltip-row";

const config = {
  positive: { label: "Positive r", color: "var(--chart-positive)" },
  negative: { label: "Negative r", color: "var(--chart-negative)" },
} satisfies ChartConfig;

const ROW_HEIGHT = 30;
const NOT_SIGNIFICANT_OPACITY = 0.4;

type BarLabelProps = { x?: number | string; y?: number | string; width?: number | string; height?: number | string; value?: unknown };

function BarEndLabel({ x = 0, y = 0, width = 0, height = 0, value }: BarLabelProps) {
  const r = Number(value);
  const left = Number(x);
  const right = left + Number(width);
  const end = r >= 0 ? Math.max(left, right) : Math.min(left, right);
  return (
    <text
      x={end + (r >= 0 ? 6 : -6)}
      y={Number(y) + Number(height) / 2}
      dy="0.35em"
      textAnchor={r >= 0 ? "start" : "end"}
      className="fill-muted-foreground text-xs tabular-nums"
    >
      {formatCorrelation(r)}
    </text>
  );
}

export function CorrelationChart({ rows, labelWidth = 130 }: { rows: CorrelationRow[]; labelWidth?: number }) {
  return (
    <ChartContainer config={config} className="aspect-auto w-full" style={{ height: rows.length * ROW_HEIGHT + 40 }}>
      <BarChart data={rows} layout="vertical" margin={{ top: 4, right: 16, left: 0, bottom: 4 }} barCategoryGap={6}>
        <CartesianGrid horizontal={false} />
        <XAxis
          type="number"
          domain={[-1, 1]}
          ticks={[-1, -0.5, 0, 0.5, 1]}
          tickLine={false}
          axisLine={false}
          tickFormatter={(value: number) => formatCorrelation(value)}
        />
        <YAxis
          type="category"
          dataKey="label"
          tickLine={false}
          axisLine={false}
          width={labelWidth}
          interval={0}
          tick={(props) => <CategoryTick {...props} maxLength={Math.floor(labelWidth / 7)} />}
        />
        <ReferenceLine x={0} stroke="var(--muted-foreground)" />
        <ChartTooltip
          cursor={false}
          content={
            <ChartTooltipContent
              hideIndicator
              labelFormatter={(_, payload) => payload[0]?.payload.detail}
              formatter={(_value, _name, item) => {
                const row = item.payload as CorrelationRow;
                return (
                  <div className="flex flex-col gap-1">
                    <TooltipRow label="Pearson r" value={formatCorrelation(row.r)} note={describeCorrelation(row.r)} />
                    <TooltipRow label="n" value={formatNumber(row.n)} />
                    <TooltipRow
                      label="p-value"
                      value={formatPValue(row.p)}
                      note={row.significant ? "Significant at 5%" : "Not significant at 5%"}
                    />
                  </div>
                );
              }}
            />
          }
        />
        <Bar dataKey="r" isAnimationActive={false}>
          {rows.map((row) => (
            <Cell
              key={row.key}
              fill={row.r >= 0 ? "var(--color-positive)" : "var(--color-negative)"}
              fillOpacity={row.significant ? 1 : NOT_SIGNIFICANT_OPACITY}
            />
          ))}
          <LabelList dataKey="r" content={BarEndLabel} />
        </Bar>
      </BarChart>
    </ChartContainer>
  );
}
