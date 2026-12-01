"use client";

import { useRouter } from "next/navigation";
import { useIsMobile } from "@/hooks/use-mobile";
import { Bar, BarChart, CartesianGrid, Cell, XAxis, YAxis } from "recharts";
import type { DiversityItem } from "@/lib/api/types";
import { formatArea, formatNumber } from "@/lib/format";
import { ChartContainer, ChartTooltip, type ChartConfig } from "@/components/ui/chart";
import { CategoryTick } from "@/components/shared/category-tick";
import { TooltipPanel, TooltipRow } from "@/components/shared/tooltip-row";
import { useStateHref } from "./use-state-href";

const config = {
  shannon_diversity_index: { label: "Shannon index (H′)", color: "var(--chart-primary)" },
  other: { label: "Other states", color: "var(--chart-muted)" },
} satisfies ChartConfig;

type DiversityChartProps = {
  items: DiversityItem[];
  selectedStateId?: number;
};

export function DiversityChart({ items, selectedStateId }: DiversityChartProps) {
  const router = useRouter();
  const isMobile = useIsMobile();
  const stateHref = useStateHref();

  return (
    <ChartContainer config={config} className="aspect-auto w-full" style={{ height: items.length * 24 + 40 }}>
      <BarChart data={items} layout="vertical" margin={{ left: 0, right: 16 }} barCategoryGap={3} accessibilityLayer>
        <CartesianGrid horizontal={false} />
        <YAxis
          type="category"
          dataKey="state_name"
          width={isMobile ? 108 : 150}
          interval={0}
          tickLine={false}
          axisLine={false}
          tick={(props) => <CategoryTick {...props} maxLength={isMobile ? 14 : 20} />}
        />
        <XAxis type="number" tickLine={false} axisLine={false} tickFormatter={(value: number) => formatNumber(value, { decimals: 2 })} />
        <ChartTooltip
          cursor={{ fill: "var(--muted)" }}
          content={({ active, payload }) => {
            const row = payload?.[0]?.payload as DiversityItem | undefined;
            if (!active || !row) return null;
            return (
              <TooltipPanel title={<>#{row.rank} {row.state_name}</>}>
                <TooltipRow label="Shannon index (H′)" value={formatNumber(row.shannon_diversity_index, { decimals: 3, fixed: true })} />
                <TooltipRow label="Effective crops" value={formatNumber(row.effective_crops_count, { decimals: 1, fixed: true })} />
                <TooltipRow label="Crops grown" value={formatNumber(row.crop_richness)} />
                <TooltipRow label="Largest crop by area" value={row.primary_crop ?? "—"} />
                <TooltipRow label="Cultivated area" value={formatArea(row.total_cultivated_area, { compact: true })} />
              </TooltipPanel>
            );
          }}
        />
        <Bar
          isAnimationActive={false}
          dataKey="shannon_diversity_index"
          radius={4}
          className="cursor-pointer"
          onClick={(entry) => {
            const stateId = (entry.payload as DiversityItem | undefined)?.state_id;
            if (stateId) router.push(stateHref(stateId));
          }}
        >
          {items.map((item) => (
            <Cell
              key={item.state_id}
              fill={selectedStateId && item.state_id !== selectedStateId ? "var(--color-other)" : "var(--color-shannon_diversity_index)"}
            />
          ))}
        </Bar>
      </BarChart>
    </ChartContainer>
  );
}
