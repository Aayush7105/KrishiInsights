import { formatArea, formatCompactTick, formatNumber, formatProduction, formatYield, UNIT } from "./format";

export const MEASURES = ["production", "area", "yield"] as const;
export type Measure = (typeof MEASURES)[number];

export const DEFAULT_MEASURE: Measure = "production";

export const MEASURE_LABEL: Record<Measure, string> = {
  production: "Production",
  area: "Area",
  yield: "Yield",
};

export const MEASURE_UNIT: Record<Measure, string> = {
  production: UNIT.tonnes,
  area: UNIT.hectares,
  yield: UNIT.tonnesPerHectare,
};

export const MEASURE_OPTIONS = MEASURES.map((value) => ({ value, label: MEASURE_LABEL[value] }));

export function formatMeasure(measure: Measure, value: number | null | undefined, { compact = false } = {}) {
  if (measure === "production") return formatProduction(value, { compact });
  if (measure === "area") return formatArea(value, { compact });
  return formatYield(value);
}

export function formatMeasureTick(measure: Measure, value: number) {
  return measure === "yield" ? formatNumber(value, { decimals: 2 }) : formatCompactTick(value);
}
