import { isNumber } from "@/lib/format";

export function signedTextClass(value: number | null | undefined) {
  if (!isNumber(value) || value === 0) return undefined;
  return value > 0 ? "text-(--chart-rain)" : "text-(--chart-negative)";
}
