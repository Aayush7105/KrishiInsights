export const REPORT_FILTER_PARAMS = ["state_id", "crop_id", "season", "start_year", "end_year"] as const;

export type ReportQuery = {
  state_id?: number;
  crop_id?: number;
  season?: string;
  start_year?: number;
  end_year?: number;
};

export function reportHref(path: string, query: ReportQuery) {
  const params = new URLSearchParams();
  for (const key of REPORT_FILTER_PARAMS) {
    const value = query[key];
    if (value !== undefined && value !== "") params.set(key, String(value));
  }
  const search = params.toString();
  return search ? `${path}?${search}` : path;
}
