import type { CropPerformanceResponse } from "@/lib/api";
import { isNumber } from "@/lib/format";
import { missingYears } from "@/lib/years";

type CropTrendPoint = CropPerformanceResponse["annual_trend"][number];

const ANOMALY_RATIO = 0.02;
const LOW_COVERAGE_RATIO = 0.75;

function sumOrNull(values: (number | null | undefined)[]) {
  const present = values.filter(isNumber);
  return present.length ? present.reduce((total, value) => total + value, 0) : null;
}

function median(values: number[]) {
  if (!values.length) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
}

function coefficientOfVariation(values: number[]) {
  if (values.length < 2) return null;
  const mean = values.reduce((total, value) => total + value, 0) / values.length;
  if (mean <= 0) return null;
  const variance = values.reduce((total, value) => total + (value - mean) ** 2, 0) / (values.length - 1);
  return (Math.sqrt(variance) / mean) * 100;
}

export function summarizeCrop(performance: CropPerformanceResponse) {
  const trend = [...performance.annual_trend].sort((a, b) => a.year - b.year);
  const complete = trend.filter((point) => !point.is_partial_year);
  const partial = trend.filter((point) => point.is_partial_year);

  const totalProduction = sumOrNull(trend.map((point) => point.production));
  const totalArea = sumOrNull(trend.map((point) => point.area));
  const aggregateYield =
    isNumber(totalProduction) && isNumber(totalArea) && totalArea > 0 ? totalProduction / totalArea : null;

  const completeProduction = complete.map((point) => point.production).filter(isNumber);
  const peak = complete.reduce<CropTrendPoint | null>(
    (best, point) => (isNumber(point.production) && point.production > (best?.production ?? 0) ? point : best),
    null,
  );

  const typicalYield = median(complete.map((point) => point.aggregate_yield).filter(isNumber));
  const anomalousYears =
    typicalYield && typicalYield > 0
      ? complete
          .filter((point) => isNumber(point.aggregate_yield) && point.aggregate_yield < typicalYield * ANOMALY_RATIO)
          .map((point) => point.year)
      : [];

  const typicalRecords = median(complete.map((point) => point.record_count));
  const lowCoverageYears = typicalRecords
    ? complete.filter((point) => point.record_count < typicalRecords * LOW_COVERAGE_RATIO).map((point) => point.year)
    : [];

  return {
    trend,
    typicalRecords,
    lowCoverageYears,
    complete,
    partial,
    totalProduction,
    totalArea,
    aggregateYield,
    zeroProduction: totalProduction === 0,
    productionCvPct: coefficientOfVariation(completeProduction),
    peak,
    anomalousYears,
    firstYear: trend.at(0)?.year,
    lastYear: trend.at(-1)?.year,
    completeFirstYear: complete.at(0)?.year,
    completeLastYear: complete.at(-1)?.year,
    missingYears: missingYears(complete.map((point) => point.year)),
  };
}

export type CropSummary = ReturnType<typeof summarizeCrop>;

export function formatYearList(years: number[]) {
  return years.length > 4 ? `${years.slice(0, 3).join(", ")} and ${years.length - 3} more` : years.join(", ");
}
