"use client";

import { useRouter } from "next/navigation";
import { Bar, BarChart, Cell, LabelList, XAxis, YAxis } from "recharts";
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart";
import { formatArea, formatCompact, formatNumber, formatProduction, formatYield } from "@/lib/format";
import { TooltipRow } from "@/components/shared/tooltip-row";

type TopCropDatum = {
  rank: number;
  cropId: number;
  name: string;
  category: string | null;
  production: number | null;
  area: number | null;
  yield: number | null;
  observations: number;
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
      <text x={x} y={y} dx={-8} dy={4} textAnchor="end" className="fill-foreground text-xs font-medium">
        {crop.name}
      </text>
    </a>
  );
}

export function TopCropsChart({ data }: { data: TopCropDatum[] }) {
  const router = useRouter();

  return (
    <ChartContainer config={config} className="aspect-auto w-full" style={{ height: data.length * ROW_HEIGHT + 16 }}>
      <BarChart data={data} layout="vertical" margin={{ left: 0, right: 60, top: 0, bottom: 0 }} accessibilityLayer>
        <XAxis type="number" dataKey="production" hide />
        <YAxis
          type="category"
          dataKey="name"
          tickLine={false}
          axisLine={false}
          width={120}
          interval={0}
          tick={(props: Omit<CropTickProps, "crops" | "onNavigate">) => (
            <CropTick {...props} crops={data} onNavigate={router.push} />
          )}
        />
        <ChartTooltip
          cursor={{ fill: "var(--muted)", opacity: 0.35 }}
          content={
            <ChartTooltipContent
              hideIndicator
              labelFormatter={(_, payload) => {
                const crop = payload?.[0]?.payload as TopCropDatum | undefined;
                if (!crop) return null;
                return crop.category ? `#${crop.rank} ${crop.name} · ${crop.category}` : `#${crop.rank} ${crop.name}`;
              }}
              formatter={(_, __, item) => {
                const crop = item.payload as TopCropDatum;
                return (
                  <div className="flex w-full flex-col gap-1">
                    <TooltipRow label="Production" value={formatProduction(crop.production)} />
                    <TooltipRow label="Area" value={formatArea(crop.area)} />
                    <TooltipRow label="Yield" value={formatYield(crop.yield)} />
                    <TooltipRow label="Records" value={formatNumber(crop.observations)} />
                  </div>
                );
              }}
            />
          }
        />
        <Bar
          dataKey="production"
          fill="var(--color-production)"
          background={{ fill: "var(--muted)", radius: 4, opacity: 0.45 }}
          radius={4}
          barSize={18}
          isAnimationActive={false}
          className="cursor-pointer"
          onClick={(_, index) => {
            const crop = data[index];
            if (crop) router.push(cropHref(crop.cropId));
          }}
        >
          {data.map((crop, index) => (
            <Cell key={crop.cropId} fill="var(--color-production)" fillOpacity={index === 0 ? 1 : 0.78} />
          ))}
          <LabelList
            dataKey="production"
            position="right"
            offset={8}
            className="fill-muted-foreground font-medium tabular-nums"
            fontSize={12}
            formatter={(value: unknown) => (typeof value === "number" ? `${formatCompact(value)} t` : "—")}
          />
        </Bar>
      </BarChart>
    </ChartContainer>
  );
}