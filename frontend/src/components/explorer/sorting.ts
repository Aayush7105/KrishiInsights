export const SORT_COLUMNS = ["year", "production", "area", "yield", "crop_name", "state_name", "district_name"] as const;
export const SORT_ORDERS = ["asc", "desc"] as const;

type SortColumn = (typeof SORT_COLUMNS)[number];
export type SortOrder = (typeof SORT_ORDERS)[number];

export const DEFAULT_SORT = { by: "year", order: "desc" } as const satisfies { by: SortColumn; order: SortOrder };

const SORT_LABELS: Record<SortColumn, { name: string; asc: string; desc: string }> = {
  year: { name: "year", asc: "oldest first", desc: "newest first" },
  production: { name: "production", asc: "lowest first", desc: "highest first" },
  area: { name: "area", asc: "smallest first", desc: "largest first" },
  yield: { name: "yield", asc: "lowest first", desc: "highest first" },
  crop_name: { name: "crop", asc: "A–Z", desc: "Z–A" },
  state_name: { name: "state", asc: "A–Z", desc: "Z–A" },
  district_name: { name: "district", asc: "A–Z", desc: "Z–A" },
};

export function describeSort(sortBy: string, sortOrder: string) {
  const labels = SORT_LABELS[sortBy as SortColumn];
  if (!labels) return undefined;
  return `Sorted by ${labels.name}, ${sortOrder === "asc" ? labels.asc : labels.desc}`;
}
