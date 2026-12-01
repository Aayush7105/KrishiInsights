import type { RainfallCorrelationsResponse, Schemas } from "@/lib/api/types";
import { formatCorrelation, formatNumber } from "@/lib/format";

export const CORRELATION_SCOPES = ["seasonal", "crop", "state"] as const;
export type CorrelationScope = (typeof CORRELATION_SCOPES)[number];

const SIGNIFICANCE_LEVEL = 0.05;

export type CorrelationRow = {
  key: string;
  label: string;
  detail: string;
  r: number;
  n: number;
  p: number | null;
  rho: number | null;
  significant: boolean;
  meanRainfallMm?: number | null;
  meanYield?: number | null;
};

function correlationStrength(r: number) {
  const magnitude = Math.abs(r);
  if (magnitude < 0.1) return "negligible";
  if (magnitude < 0.3) return "weak";
  if (magnitude < 0.5) return "moderate";
  return "strong";
}

export function describeCorrelation(r: number) {
  const strength = correlationStrength(r);
  if (strength === "negligible") return "No meaningful linear association";
  return `${strength[0].toUpperCase()}${strength.slice(1)} ${r > 0 ? "positive" : "negative"}`;
}

export function formatPValue(p: number | null | undefined) {
  if (p === null || p === undefined || !Number.isFinite(p)) return "—";
  if (p < 0.001) return "< 0.001";
  return formatNumber(p, { decimals: 3, fixed: true });
}

export function summarizeRow(row: CorrelationRow) {
  return `r = ${formatCorrelation(row.r)}, n = ${formatNumber(row.n)}, p ${row.p !== null && row.p < 0.001 ? "" : "= "}${formatPValue(row.p)}`;
}

function seasonalRows(items: Schemas["SeasonalCorrelationItem"][]): CorrelationRow[] {
  return items.map((item) => {
    const [rainfall, outcome] = item.relationship.split(" vs ");
    return {
      key: item.relationship,
      label: outcome ?? item.relationship,
      detail: `${rainfall ?? "Rainfall"} vs ${outcome ?? item.season}`,
      r: item.pearson_r,
      n: item.sample_size,
      p: item.pearson_p_value,
      rho: item.spearman_rho,
      significant: item.significance_at_5pct,
    };
  });
}

function cropRows(items: Schemas["CropCorrelationItem"][]): CorrelationRow[] {
  return items.map((item) => ({
    key: item.crop_name,
    label: item.crop_name,
    detail: `${item.aligned_rainfall} rainfall vs ${item.crop_name} yield`,
    r: item.yield_pearson_r,
    n: item.sample_size,
    p: item.yield_pearson_p,
    rho: item.yield_spearman_rho,
    significant: item.statistically_significant,
  }));
}

function stateRows(items: Schemas["StateSensitivityItem"][]): CorrelationRow[] {
  return items.map((item) => ({
    key: String(item.state_id),
    label: item.state_name,
    detail: `${item.state_name}: monsoon rainfall vs ${item.crop} yield`,
    r: item.yield_pearson_r,
    n: item.years_analyzed,
    p: item.p_value,
    rho: item.yield_spearman_rho,
    significant: item.p_value < SIGNIFICANCE_LEVEL,
    meanRainfallMm: item.mean_monsoon_rainfall_mm,
    meanYield: item.mean_yield,
  }));
}

export function correlationRows(data: RainfallCorrelationsResponse, scope: CorrelationScope): CorrelationRow[] {
  const rows =
    scope === "seasonal"
      ? seasonalRows(data.seasonal ?? [])
      : scope === "crop"
        ? cropRows(data.crop ?? [])
        : stateRows(data.state ?? []);
  return [...rows].sort((a, b) => b.r - a.r);
}
