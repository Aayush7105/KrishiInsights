import type { RainfallTrendPoint } from "@/lib/api/types";

type YearPoint = Partial<RainfallTrendPoint> & { year: number };

export function fillYears(points: RainfallTrendPoint[]): YearPoint[] {
  if (points.length === 0) return [];
  const byYear = new Map(points.map((point) => [point.year, point]));
  const first = points[0].year;
  const last = points[points.length - 1].year;
  return Array.from({ length: last - first + 1 }, (_, index) => byYear.get(first + index) ?? { year: first + index });
}

export function signTone(value: number | null | undefined) {
  if (value == null || value === 0) return undefined;
  return value > 0 ? "text-(--chart-positive)" : "text-(--chart-negative)";
}

export function rainTone(value: number | null | undefined) {
  if (value == null || value === 0) return undefined;
  return value > 0 ? "text-(--chart-rain)" : "text-(--chart-negative)";
}

export function formatPeriod(timePeriod: string) {
  return timePeriod.replace(/\s*-\s*/, "–");
}
