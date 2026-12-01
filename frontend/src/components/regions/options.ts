import type { SortOrder } from "@/components/shared/sortable-head";

export const STATE_SORTS = ["production", "area", "yield", "diversity"] as const;
export type StateSort = (typeof STATE_SORTS)[number];

export const DISTRICT_SORTS = ["production", "area", "yield", "crop_count", "record_count"] as const;
export type DistrictSort = (typeof DISTRICT_SORTS)[number];

export const SORT_ORDERS = ["asc", "desc"] as const satisfies readonly SortOrder[];

export const DEFAULT_SORT = { by: "production", order: "desc" } as const;

export const LEADERBOARD_PARAMS = ["crop_id", "season", "start_year", "end_year"] as const;
export const DETAIL_ONLY_PARAMS = ["state_id", "sort_by", "sort_order", "page", "metric"] as const;
