import type { MetadataFiltersResponse } from "@/lib/api";
import { isCoconut } from "@/lib/format";
import { AGGREGATE_GROUP } from "@/lib/filter-options";

type CropKind = "field" | "coconut" | "aggregate";

export type CatalogCrop = {
  id: number;
  name: string;
  category: string | null;
  kind: CropKind;
};

export const MAX_COMPARE = 4;

export const PROFILE_ANCHOR = "crop-profile";

function cropKind(crop: MetadataFiltersResponse["crops"][number]): CropKind {
  if (isCoconut(crop.name)) return "coconut";
  if (crop.is_aggregate) return "aggregate";
  return "field";
}

export function buildCatalog(crops: MetadataFiltersResponse["crops"]): CatalogCrop[] {
  return crops
    .map((crop) => ({
      id: crop.id,
      name: crop.name,
      category: crop.category ?? null,
      kind: cropKind(crop),
    }))
    .sort(
      (a, b) =>
        Number(a.kind === "aggregate") - Number(b.kind === "aggregate") ||
        groupLabel(a).localeCompare(groupLabel(b)) ||
        a.name.localeCompare(b.name),
    );
}

export function groupLabel(crop: Pick<CatalogCrop, "category" | "kind">) {
  if (crop.kind === "aggregate") return AGGREGATE_GROUP;
  return crop.category ?? "Uncategorised";
}

export function findCropByName(catalog: CatalogCrop[], name: string) {
  return catalog.find((crop) => crop.name.toLowerCase() === name.toLowerCase());
}

export function compareBlockReason(crop: CatalogCrop) {
  if (crop.kind === "coconut") return "nuts/ha, not t/ha";
  if (crop.kind === "aggregate") return "aggregate row";
  return null;
}

export function parseCompareIds(raw: string | undefined, catalog: CatalogCrop[]) {
  const comparable = new Set(catalog.filter((crop) => !compareBlockReason(crop)).map((crop) => crop.id));
  const ids = (raw ?? "")
    .split(",")
    .map((part) => Number(part.trim()))
    .filter((id) => Number.isInteger(id) && comparable.has(id));
  return [...new Set(ids)].slice(0, MAX_COMPARE);
}
