import { HugeiconsIcon, type IconSvgElement } from "@hugeicons/react";
import {
  ArrowDown02Icon,
  ArrowUp02Icon,
  ChartLineData01Icon,
  DatabaseIcon,
  InformationCircleIcon,
  MapsLocation01Icon,
  WheatIcon,
} from "@hugeicons/core-free-icons";
import { KpiGrid } from "@/components/shared/kpi-card";
import { Badge } from "@/components/ui/badge";
import { Card, CardFooter, CardHeader } from "@/components/ui/card";
import type { AnnualTrendsResponse, OverviewResponse } from "@/lib/api";
import { formatCompact, formatNumber, formatPercent, formatYield, formatYieldValue, isNumber, UNIT } from "@/lib/format";
import { cn } from "@/lib/utils";

type DashboardKpisProps = {
  overview: OverviewResponse;
  trends: AnnualTrendsResponse;
};

function ChangeBadge({ value, periodLabel }: { value: number | null | undefined; periodLabel: string }) {
  if (!isNumber(value)) return null;
  const isPositive = value > 0;
  const isNegative = value < 0;

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium tabular-nums",
        isPositive && "border-(--chart-positive)/25 bg-(--chart-positive)/10 text-(--chart-positive)",
        isNegative && "border-(--chart-negative)/25 bg-(--chart-negative)/10 text-(--chart-negative)",
        !isPositive && !isNegative && "border-border bg-muted/60 text-muted-foreground",
      )}
    >
      {isPositive && <HugeiconsIcon icon={ArrowUp02Icon} strokeWidth={2.25} className="size-3" />}
      {isNegative && <HugeiconsIcon icon={ArrowDown02Icon} strokeWidth={2.25} className="size-3" />}
      <span>{formatPercent(value, { signed: true })}</span>
      <span className="text-muted-foreground font-normal">({periodLabel})</span>
    </span>
  );
}

type EnhancedKpiCardProps = {
  label: string;
  value: string;
  unit?: string;
  icon: IconSvgElement;
  iconToneClass: string;
  accentBarClass: string;
  badge?: React.ReactNode;
  footnote: React.ReactNode;
};

function EnhancedKpiCard({
  label,
  value,
  unit,
  icon,
  iconToneClass,
  accentBarClass,
  badge,
  footnote,
}: EnhancedKpiCardProps) {
  return (
    <Card className="@container/card relative transition-shadow duration-200 hover:shadow-sm hover:ring-foreground/20">
      <div className={cn("absolute inset-x-0 top-0 h-0.5 opacity-80", accentBarClass)} aria-hidden />
      <CardHeader className="gap-2.5">
        <div className="flex items-start justify-between gap-2">
          <span className="text-sm font-medium text-muted-foreground leading-snug">{label}</span>
          <span className={cn("flex size-8 shrink-0 items-center justify-center rounded-lg border", iconToneClass)}>
            <HugeiconsIcon icon={icon} strokeWidth={2} className="size-4" />
          </span>
        </div>
        <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-1.5">
          <div className="flex items-baseline gap-1.5 text-2xl font-semibold tracking-tight tabular-nums @[250px]/card:text-3xl">
            <span>{value}</span>
            {unit && <span className="text-sm font-normal text-muted-foreground">{unit}</span>}
          </div>
          {badge}
        </div>
      </CardHeader>
      <CardFooter className="mt-auto border-t/60 bg-muted/25 py-2.5 text-xs text-muted-foreground">{footnote}</CardFooter>
    </Card>
  );
}

export function DashboardKpis({ overview, trends }: DashboardKpisProps) {
  const { coverage, field_crops: fieldCrops, coconut } = overview;
  const completeYears = trends.points.filter((point) => !point.is_partial_year);
  const firstYear = trends.summary.base_year ?? completeYears[0]?.year;
  const lastCompleteYear = trends.summary.complete_period_end_year ?? completeYears.at(-1)?.year;
  const annualProduction = completeYears.flatMap((point) => (point.production == null ? [] : [point.production]));
  const averageAnnualProduction = annualProduction.length
    ? annualProduction.reduce((sum, value) => sum + value, 0) / annualProduction.length
    : null;
  const period = `${coverage.year_start}–${coverage.year_end}`;
  const trendWindow = firstYear && lastCompleteYear ? `${firstYear}–${lastCompleteYear}` : period;

  return (
    <div className="flex flex-col gap-3">
      <KpiGrid className="grid-cols-1 sm:grid-cols-2 @5xl/main:grid-cols-4">
        <EnhancedKpiCard
          label={`Field-crop production, ${period}`}
          value={formatCompact(fieldCrops.total_production)}
          unit={UNIT.tonnes}
          icon={WheatIcon}
          iconToneClass="border-emerald-500/20 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
          accentBarClass="bg-(--chart-1)"
          badge={<ChangeBadge value={trends.summary.production_change_pct} periodLabel={trendWindow} />}
          footnote={`~${formatCompact(averageAnnualProduction)} t/yr average over ${trendWindow}`}
        />
        <EnhancedKpiCard
          label={`Cultivated area, ${period}`}
          value={formatCompact(fieldCrops.total_area)}
          unit={UNIT.hectares}
          icon={MapsLocation01Icon}
          iconToneClass="border-sky-500/20 bg-sky-500/10 text-sky-700 dark:text-sky-400"
          accentBarClass="bg-(--chart-2)"
          badge={<ChangeBadge value={trends.summary.area_change_pct} periodLabel={trendWindow} />}
          footnote="Summed across crops and seasons (land sown twice counts twice)"
        />
        <EnhancedKpiCard
          label="Aggregate yield, field crops"
          value={formatYieldValue(fieldCrops.aggregate_yield)}
          unit={UNIT.tonnesPerHectare}
          icon={ChartLineData01Icon}
          iconToneClass="border-amber-500/20 bg-amber-500/10 text-amber-700 dark:text-amber-400"
          accentBarClass="bg-(--chart-3)"
          badge={<ChangeBadge value={trends.summary.yield_change_pct} periodLabel={trendWindow} />}
          footnote="Weighted ratio: total production ÷ total cultivated area"
        />
        <EnhancedKpiCard
          label="Records analysed"
          value={formatNumber(coverage.total_records)}
          icon={DatabaseIcon}
          iconToneClass="border-violet-500/20 bg-violet-500/10 text-violet-700 dark:text-violet-400"
          accentBarClass="bg-(--chart-4)"
          badge={
            <Badge variant="secondary" className="text-[11px] font-normal tabular-nums">
              {formatNumber(coverage.season_count)} seasons
            </Badge>
          }
          footnote={`${formatNumber(coverage.field_crop_records)} field-crop · ${formatNumber(coverage.coconut_records)} coconut`}
        />
      </KpiGrid>

      <div className="flex flex-col gap-2 rounded-xl border border-border/70 bg-muted/35 px-4 py-2.5 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-2 sm:items-center">
          <HugeiconsIcon icon={InformationCircleIcon} strokeWidth={2} className="mt-0.5 size-4 shrink-0 text-amber-600 dark:text-amber-400 sm:mt-0" />
          <p className="leading-relaxed">
            <span className="font-medium text-foreground">Unit isolation:</span> Coconut is counted in nuts and kept separate from tonne totals —{" "}
            <span className="font-medium text-foreground tabular-nums">
              {formatCompact(coconut.total_production)} {UNIT.nuts}
            </span>{" "}
            from{" "}
            <span className="tabular-nums">
              {formatCompact(coconut.total_area)} {UNIT.hectares}
            </span>{" "}
            ({formatYield(coconut.aggregate_yield, UNIT.nutsPerHectare)}, {formatNumber(coconut.record_count)} records).
          </p>
        </div>
        <span className="shrink-0 font-mono text-[11px] text-muted-foreground/85 tabular-nums">
          1 Cr = 10M · 1 L = 100K
        </span>
      </div>
    </div>
  );
}