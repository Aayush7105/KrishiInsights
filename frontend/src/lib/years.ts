export function yearRange(first: number | undefined, last: number | undefined) {
  if (first === undefined || last === undefined) return "—";
  return first === last ? String(first) : `${first}–${last}`;
}

export function missingYears(years: number[]) {
  if (years.length < 2) return [];
  const present = new Set(years);
  const missing: number[] = [];
  for (let year = Math.min(...years); year <= Math.max(...years); year++) if (!present.has(year)) missing.push(year);
  return missing;
}
