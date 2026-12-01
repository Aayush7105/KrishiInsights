import type { MetadataFiltersResponse } from "@/lib/api/types";
import { isCoconut } from "./format";

export type FilterOption = {
  value: string;
  label: string;
  group?: string;
};

export const AGGREGATE_GROUP = "Aggregates (sums of other crops)";

const byLabel = (a: FilterOption, b: FilterOption) => a.label.localeCompare(b.label, "en", { sensitivity: "base" });

export function stateOptions(states: MetadataFiltersResponse["states"]): FilterOption[] {
  return states.map((state) => ({ value: String(state.id), label: state.name })).sort(byLabel);
}

export function districtOptions(districts: MetadataFiltersResponse["districts"], stateId: number | undefined): FilterOption[] {
  if (stateId === undefined) return [];
  return districts
    .filter((district) => district.state_id === stateId)
    .map((district) => ({ value: String(district.id), label: district.name }))
    .sort(byLabel);
}

export function cropOptions(
  crops: MetadataFiltersResponse["crops"],
  { excludeCoconut = false }: { excludeCoconut?: boolean } = {},
): FilterOption[] {
  const rank = (group: string) => Number(group === AGGREGATE_GROUP);
  return crops
    .filter((crop) => !excludeCoconut || !isCoconut(crop.name))
    .map((crop) => ({
      value: String(crop.id),
      label: crop.name,
      group: crop.is_aggregate ? AGGREGATE_GROUP : (crop.category ?? "Other"),
    }))
    .sort((a, b) => rank(a.group) - rank(b.group) || a.group.localeCompare(b.group) || byLabel(a, b));
}

export function seasonOptions(seasons: string[]): FilterOption[] {
  return seasons.map((season) => ({ value: season, label: season }));
}

export function yearOptions(years: number[], partialYears: number[] = []): FilterOption[] {
  return years.map((year) => ({
    value: String(year),
    label: partialYears.includes(year) ? `${year} (partial)` : String(year),
  }));
}
