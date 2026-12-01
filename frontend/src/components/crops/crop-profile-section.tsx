import { HugeiconsIcon } from "@hugeicons/react";
import { InformationCircleIcon } from "@hugeicons/core-free-icons";
import { getCropPerformance } from "@/lib/api";
import { cropUnits, formatArea, formatNumber, isBaleCrop, toUnit } from "@/lib/format";
import { yearRange } from "@/lib/years";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Card } from "@/components/ui/card";
import { ErrorState } from "@/components/shared/error-state";
import { BALE_CONVERSION_NOTE } from "@/components/shared/source-note";
import { type CatalogCrop } from "./crop-catalog";
import { CropKpis } from "./crop-kpis";
import { type CropSummary, formatYearList, summarizeCrop } from "./crop-stats";
import { CropTrendChart, type TrendRow } from "./crop-trend-chart";
import { SeasonBreakdown } from "./season-breakdown";
import { TopDistrictsTable, TopStatesTable } from "./top-regions";

const TOP_LIMIT = 10;

type CropProfileSectionProps = {
  crop: CatalogCrop;
};

export async function CropProfileSection({ crop }: CropProfileSectionProps) {
  let performance;
  try {
    performance = await getCropPerformance(crop.id, { top_limit: TOP_LIMIT });
  } catch (error) {
    return (
      <Card>
        <ErrorState error={error} />
      </Card>
    );
  }

  const summary = summarizeCrop(performance);
  const fallback = cropUnits(crop.name);
  const units = {
    production: toUnit(performance.production_unit) ?? fallback.production,
    area: fallback.area,
    yield: toUnit(performance.yield_unit) ?? fallback.yield,
  };

  return (
    <div className="flex flex-col gap-4 md:gap-6">
      <CropNotices crop={crop} summary={summary} />
      <CropKpis summary={summary} units={units} />
      <CropTrendChart
        cropName={crop.name}
        rows={trendRows(summary)}
        units={units}
        notes={isBaleCrop(crop.name) ? [BALE_CONVERSION_NOTE, ...trendNotes(summary)] : trendNotes(summary)}
        zeroProduction={summary.zeroProduction}
      />
      <div className="grid grid-cols-1 gap-4 md:gap-6 @5xl/main:grid-cols-2">
        <SeasonBreakdown seasons={performance.seasonal_breakdown} units={units} zeroProduction={summary.zeroProduction} />
        <TopStatesTable rows={performance.top_states} units={units} zeroProduction={summary.zeroProduction} />
      </div>
      <TopDistrictsTable rows={performance.top_districts} units={units} zeroProduction={summary.zeroProduction} />
    </div>
  );
}

function trendRows(summary: CropSummary): TrendRow[] {
  const byYear = new Map(summary.complete.map((point) => [point.year, point]));
  const rows: TrendRow[] = [];
  if (summary.completeFirstYear === undefined || summary.completeLastYear === undefined) return rows;
  for (let year = summary.completeFirstYear; year <= summary.completeLastYear; year++) {
    const point = byYear.get(year);
    rows.push({ year, production: point?.production ?? null, yield: point?.aggregate_yield ?? null });
  }
  return rows;
}

function trendNotes(summary: CropSummary) {
  const notes: string[] = [];
  for (const point of summary.partial) {
    notes.push(
      `${point.year} is left out: a partial year in the source (${formatNumber(point.record_count)} records), not a real drop.`,
    );
  }
  if (summary.missingYears.length) {
    notes.push(`No records for ${formatYearList(summary.missingYears)}; the line breaks there.`);
  }
  if (summary.lowCoverageYears.length && summary.typicalRecords) {
    notes.push(
      `${formatYearList(summary.lowCoverageYears)}: fewer district records than usual (under 75% of the typical ${formatNumber(summary.typicalRecords)}), so totals for ${summary.lowCoverageYears.length === 1 ? "that year" : "those years"} may be understated.`,
    );
  }
  if (summary.anomalousYears.length) {
    notes.push(
      `${formatYearList(summary.anomalousYears)}: yield is under 2% of this crop's typical year in the source records, likely a reporting inconsistency. Shown as published.`,
    );
  }
  return notes;
}

function CropNotices({ crop, summary }: { crop: CatalogCrop; summary: CropSummary }) {
  const notices: { title: string; description: string }[] = [];
  const years = yearRange(summary.firstYear, summary.lastYear);

  if (crop.kind === "aggregate") {
    notices.push({
      title: `${crop.name} is an aggregate row, not a single crop`,
      description: `DES reports it as its own line for only some states and years (here: ${formatYearList(summary.trend.map((point) => point.year))}). It is not the national total of its crops, so it is never added to individual crops or ranked with them.`,
    });
  }
  if (crop.kind === "coconut") {
    notices.push({
      title: "Coconut is counted in nuts",
      description:
        "Production is in number of nuts and yield in nuts per hectare, so coconut is kept out of the field-crop rankings and the yield comparison.",
    });
  }
  if (summary.zeroProduction) {
    const records = summary.trend.reduce((total, point) => total + point.record_count, 0);
    notices.push({
      title: `DES records report zero production for ${crop.name}`,
      description: `The source lists ${formatArea(summary.totalArea)} of cultivated area across ${formatNumber(records)} records (${years}), but production is 0 in every one, so yield can't be computed meaningfully.`,
    });
  }

  if (!notices.length) return null;
  return (
    <div className="flex flex-col gap-3">
      {notices.map((notice) => (
        <Alert key={notice.title}>
          <HugeiconsIcon icon={InformationCircleIcon} strokeWidth={2} />
          <AlertTitle>{notice.title}</AlertTitle>
          <AlertDescription>{notice.description}</AlertDescription>
        </Alert>
      ))}
    </div>
  );
}
