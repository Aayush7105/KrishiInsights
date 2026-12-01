import "server-only";

const API_URL = process.env.API_URL ?? "http://localhost:8000";

export const SUMMARY_REPORT_PARAMS = ["state_id", "crop_id", "season", "start_year", "end_year"] as const;
export const RECORDS_REPORT_PARAMS = [
  "state_id",
  "district_id",
  "crop_id",
  "season",
  "year",
  "start_year",
  "end_year",
  "sort_by",
  "sort_order",
] as const;

const FORWARDED_HEADERS = ["content-type", "content-disposition", "content-length", "x-total-records"];

function errorResponse(status: number, code: string, message: string) {
  return Response.json({ error: { code, message } }, { status, headers: { "cache-control": "no-store" } });
}

export async function proxyReport(path: string, incoming: URLSearchParams, allowed: readonly string[] = []) {
  const url = new URL(path, API_URL);
  for (const key of allowed) {
    const value = incoming.get(key);
    if (value) url.searchParams.set(key, value);
  }

  let upstream: Response;
  try {
    upstream = await fetch(url, { cache: "no-store" });
  } catch {
    return errorResponse(503, "network_error", "Could not reach the KrishiInsights API. Check that the backend is running.");
  }

  const headers = new Headers({ "cache-control": "no-store" });
  for (const name of FORWARDED_HEADERS) {
    const value = upstream.headers.get(name);
    if (value) headers.set(name, value);
  }
  return new Response(upstream.body, { status: upstream.status, headers });
}
