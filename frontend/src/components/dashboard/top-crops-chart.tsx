"use client";

import { useRouter } from "next/navigation";
import { Bar, BarChart, LabelList, XAxis, YAxis } from "recharts";
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart";
import { formatArea, formatCompact, formatProduction, formatYield } from "@/lib/format";
import { TooltipRow } from "@/components/shared/tooltip-row";

type TopCropDatum = {
  cropId: number;
  name: string;
  production: number | null;
  area: number | null;
  yield: number | null;
};

const config = {
  production: { label: "Production (t)", color: "var(--chart-primary)" },
} satisfies ChartConfig;

const ROW_HEIGHT = 34;

function cropHref(cropId: number) {
  return `/crops?crop_id=${cropId}`;
}

type CropTickProps = {
  x?: number | string;
  y?: number | string;
  index?: number;
  crops: TopCropDatum[];
  onNavigate: (href: string) => void;
};

function CropTick({ x = 0, y = 0, index = 0, crops, onNavigate }: CropTickProps) {
  const crop = crops[index];
  if (!crop) return null;
  const href = cropHref(crop.cropId);
  return (
    <a
      href={href}
      onClick={(event) => {
        event.preventDefault();
        onNavigate(href);
      }}
      className="outline-none [&:focus-visible_text]:underline [&:hover_text]:underline"
    >
      <text x={x} y={y} dx={-8} dy={4} textAnchor="end" className="fill-foreground text-xs">
        {crop.name}
      </text>
    </a>
  );
}

export function TopCropsChart({ data }: { data: TopCropDatum[] }) {
  const router = useRouter();

  return (
    <ChartContainer config={config} className="aspect-auto w-full" style={{ height: data.length * ROW_HEIGHT + 16 }}>
      <BarChart data={data} layout="vertical" margin={{ left: 0, right: 56, top: 0, bottom: 0 }} accessibilityLayer>
        <XAxis type="number" dataKey="production" hide />
        <YAxis
          type="category"
          dataKey="name"
          tickLine={false}
          axisLine={false}
          width={116}
          interval={0}
          tick={(props: Omit<CropTickProps, "crops" | "onNavigate">) => (
            <CropTick {...props} crops={data} onNavigate={router.push} />
          )}
        />
        <ChartTooltip
          cursor={false}
          content={
            <ChartTooltipContent
              hideIndicator
              formatter={(_, __, item) => {
                const crop = item.payload as TopCropDatum;
                return (
                  <div className="flex w-full flex-col gap-1">
                    <TooltipRow label="Production" value={formatProduction(crop.production)} />
                    <TooltipRow label="Area" value={formatArea(crop.area)} />
                    <TooltipRow label="Yield" value={formatYield(crop.yield)} />
                  </div>
                );
              }}
            />
          }
        />
        <Bar
          dataKey="production"
          fill="var(--color-production)"
          radius={4}
          barSize={18}
          isAnimationActive={false}
          className="cursor-pointer"
          onClick={(_, index) => {
            const crop = data[index];
            if (crop) router.push(cropHref(crop.cropId));
          }}
        >
          <LabelList
            dataKey="production"
            position="right"
            offset={8}
            className="fill-muted-foreground tabular-nums"
            fontSize={12}
            formatter={(value: unknown) => (typeof value === "number" ? `${formatCompact(value)} t` : "—")}
          />
        </Bar>
      </BarChart>
    </ChartContainer>
  );
}
