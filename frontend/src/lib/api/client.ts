import "server-only";
import { ApiError } from "./errors";
import type { ApiPath, ResponseOf } from "./types";

const API_URL = process.env.API_URL ?? "http://localhost:8000";

const REVALIDATE_SECONDS = 3600;

type QueryValue = string | number | boolean | null | undefined;

type RequestOptions = {
  path?: Record<string, string | number>;
  query?: Record<string, QueryValue>;
};

function buildUrl(path: string, { path: pathParams, query }: RequestOptions = {}) {
  const resolved = path.replace(/\{(\w+)\}/g, (_, key: string) => {
    const value = pathParams?.[key];
    if (value === undefined) throw new Error(`Missing path parameter "${key}" for ${path}`);
    return encodeURIComponent(String(value));
  });
  const url = new URL(resolved, API_URL);
  for (const [key, value] of Object.entries(query ?? {})) {
    if (value === undefined || value === null || value === "") continue;
    url.searchParams.set(key, String(value));
  }
  return url;
}

export async function apiGet<P extends ApiPath>(path: P, options?: RequestOptions): Promise<ResponseOf<P>> {
  const url = buildUrl(path, options);

  let response: Response;
  try {
    response = await fetch(url, {
      headers: { Accept: "application/json" },
      next: { revalidate: REVALIDATE_SECONDS },
    });
  } catch (cause) {
    throw new ApiError({
      status: 503,
      code: "network_error",
      message: `Could not reach the KrishiInsights API at ${API_URL}. Check that the backend is running.`,
      details: cause instanceof Error ? cause.message : null,
    });
  }

  if (!response.ok) throw await toApiError(response);
  return response.json() as Promise<ResponseOf<P>>;
}

async function toApiError(response: Response) {
  const body: unknown = await response.json().catch(() => null);
  const envelope = isErrorEnvelope(body) ? body.error : null;
  return new ApiError({
    status: response.status,
    code: envelope?.code ?? "http_error",
    message: envelope?.message ?? `The API responded with ${response.status} ${response.statusText}.`,
    details: envelope?.details,
  });
}

type ErrorEnvelope = { error: { code: string; message: string; details?: unknown } };

function isErrorEnvelope(body: unknown): body is ErrorEnvelope {
  if (typeof body !== "object" || body === null || !("error" in body)) return false;
  const { error } = body as { error: unknown };
  return (
    typeof error === "object" &&
    error !== null &&
    typeof (error as { code?: unknown }).code === "string" &&
    typeof (error as { message?: unknown }).message === "string"
  );
}
