export type SearchParams = Record<string, string | string[] | undefined>;

export function getString(searchParams: SearchParams, key: string): string | undefined {
  const raw = searchParams[key];
  const value = (Array.isArray(raw) ? raw[0] : raw)?.trim();
  return value ? value : undefined;
}

export function getInt(
  searchParams: SearchParams,
  key: string,
  { min, max }: { min?: number; max?: number } = {},
): number | undefined {
  const value = getString(searchParams, key);
  if (!value || !/^-?\d+$/.test(value)) return undefined;
  const parsed = Number(value);
  if ((min !== undefined && parsed < min) || (max !== undefined && parsed > max)) return undefined;
  return parsed;
}

export function getEnum<const T extends string>(
  searchParams: SearchParams,
  key: string,
  allowed: readonly T[],
): T | undefined {
  const value = getString(searchParams, key);
  return allowed.find((option) => option === value);
}

export function toQueryString(params: URLSearchParams) {
  return params.toString().replace(/%2C/gi, ",");
}
