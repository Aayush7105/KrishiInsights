export type ApiErrorCode =
  | "invalid_filter"
  | "not_found"
  | "validation_error"
  | "database_unavailable"
  | "internal_error"
  | "network_error"
  | "http_error"
  | (string & {});

export class ApiError extends Error {
  readonly status: number;
  readonly code: ApiErrorCode;
  readonly details: unknown;

  constructor({ status, code, message, details }: { status: number; code: ApiErrorCode; message: string; details?: unknown }) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.details = details ?? null;
  }
}

export function isApiError(error: unknown): error is ApiError {
  return error instanceof ApiError;
}
