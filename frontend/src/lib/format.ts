export const UNIT = {
  tonnes: "t",
  hectares: "ha",
  tonnesPerHectare: "t/ha",
  nuts: "nuts",
  nutsPerHectare: "nuts/ha",
  millimetres: "mm",
} as const;

export type Unit = (typeof UNIT)[keyof typeof UNIT];

const YIELD_DECIMALS = 2;

const EMPTY = "—";

const API_UNITS: Record<string, Unit> = {
  tonnes: UNIT.tonnes,
  hectares: UNIT.hectares,
  "tonnes/hectare": UNIT.tonnesPerHectare,
  "tonnes per hectare": UNIT.tonnesPerHectare,
  "number of nuts": UNIT.nuts,
  "nuts/hectare": UNIT.nutsPerHectare,
  "nuts per hectare": UNIT.nutsPerHectare,
  "millimetres (mm)": UNIT.millimetres,
  millimetres: UNIT.millimetres,
  mm: UNIT.millimetres,
};

export function toUnit(apiUnit: string | null | undefined): Unit | undefined {
  return apiUnit ? API_UNITS[apiUnit.trim().toLowerCase()] : undefined;
}

export function isCoconut(cropName: string | null | undefined) {
  return cropName?.trim().toLowerCase() === "coconut";
}

const BALE_CROPS = new Set(["cotton(lint)", "jute", "jute & mesta", "mesta", "sannhamp"]);

export function isBaleCrop(cropName: string | null | undefined) {
  return BALE_CROPS.has(cropName?.trim().toLowerCase() ?? "");
}

export function cropUnits(cropName: string | null | undefined) {
  return isCoconut(cropName)
    ? { production: UNIT.nuts, area: UNIT.hectares, yield: UNIT.nutsPerHectare }
    : { production: UNIT.tonnes, area: UNIT.hectares, yield: UNIT.tonnesPerHectare };
}

export function isNumber(value: number | null | undefined): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

const formatters = new Map<string, Intl.NumberFormat>();

function cachedFormat(options: Intl.NumberFormatOptions) {
  const key = JSON.stringify(options);
  let formatter = formatters.get(key);
  if (!formatter) {
    formatter = new Intl.NumberFormat("en-IN", options);
    formatters.set(key, formatter);
  }
  return formatter;
}

function numberFormat(minimumFractionDigits: number, maximumFractionDigits: number, signed = false) {
  return cachedFormat({ minimumFractionDigits, maximumFractionDigits, signDisplay: signed ? "exceptZero" : "auto" });
}

function withUnit(formatted: string, unit?: string) {
  const symbol = toUnit(unit) ?? unit;
  return symbol && formatted !== EMPTY ? `${formatted} ${symbol}` : formatted;
}

export function formatNumber(
  value: number | null | undefined,
  { decimals = 0, fixed = false }: { decimals?: number; fixed?: boolean } = {},
) {
  if (!isNumber(value)) return EMPTY;
  return numberFormat(fixed ? decimals : 0, decimals).format(value);
}

function compact(value: number, fixed: boolean) {
  const abs = Math.abs(value);
  const [scaled, suffix] = abs >= 1e7 ? [value / 1e7, " Cr"] : abs >= 1e5 ? [value / 1e5, " L"] : [value, ""];
  if (scaled === 0 || Math.abs(scaled) >= 100) return `${numberFormat(0, 0).format(scaled)}${suffix}`;
  const format = cachedFormat({ minimumSignificantDigits: fixed && suffix ? 3 : 1, maximumSignificantDigits: 3 });
  return `${format.format(scaled)}${suffix}`;
}

/** Lakh/crore with 3 significant figures, keeping trailing zeros so neighbouring values line up ("9.00 Cr", "12.3 L"). */
export function formatCompact(value: number | null | undefined) {
  return isNumber(value) ? compact(value, true) : EMPTY;
}

/** Like formatCompact but drops trailing zeros, for round axis ticks ("5 Cr", "2.5 L"). */
export function formatCompactTick(value: number) {
  return compact(value, false);
}

export function formatYieldValue(value: number | null | undefined, unit: string = UNIT.tonnesPerHectare) {
  const decimals = (toUnit(unit) ?? unit) === UNIT.nutsPerHectare ? 0 : YIELD_DECIMALS;
  return formatNumber(value, { decimals, fixed: true });
}

export function titleCase(name: string) {
  return name === name.toUpperCase() ? name.toLowerCase().replace(/\b\p{L}/gu, (letter) => letter.toUpperCase()) : name;
}

type QuantityOptions = { unit?: string; compact?: boolean };

export function formatProduction(value: number | null | undefined, { unit = UNIT.tonnes, compact = false }: QuantityOptions = {}) {
  return withUnit(compact ? formatCompact(value) : formatNumber(value), unit);
}

export function formatArea(value: number | null | undefined, { compact = false }: { compact?: boolean } = {}) {
  return withUnit(compact ? formatCompact(value) : formatNumber(value), UNIT.hectares);
}

export function formatYield(value: number | null | undefined, unit: string = UNIT.tonnesPerHectare) {
  return withUnit(formatYieldValue(value, unit), unit);
}

export function formatRainfall(value: number | null | undefined, { decimals = 0 }: { decimals?: number } = {}) {
  return withUnit(formatNumber(value, { decimals, fixed: true }), UNIT.millimetres);
}

export function formatPercent(
  value: number | null | undefined,
  { decimals = 1, signed = false }: { decimals?: number; signed?: boolean } = {},
) {
  if (!isNumber(value)) return EMPTY;
  return `${numberFormat(decimals, decimals, signed).format(value)}%`;
}

export function formatCorrelation(value: number | null | undefined) {
  if (!isNumber(value)) return EMPTY;
  return numberFormat(2, 2, true).format(value);
}
