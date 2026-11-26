"""Domain-level exceptions and consistent API error responses."""

from typing import Any, List, Optional


class ApiError(Exception):
    """Base class for expected API failures that map to a specific HTTP status."""

    status_code = 400
    code = "bad_request"

    def __init__(
        self,
        message: str,
        *,
        status_code: Optional[int] = None,
        code: Optional[str] = None,
        details: Optional[Any] = None,
    ) -> None:
        super().__init__(message)
        self.message = message
        self.details = details
        if status_code is not None:
            self.status_code = status_code
        if code is not None:
            self.code = code


class NotFoundError(ApiError):
    status_code = 404
    code = "not_found"


class InvalidFilterError(ApiError):
    status_code = 400
    code = "invalid_filter"


class DatabaseUnavailableError(ApiError):
    status_code = 503
    code = "database_unavailable"


def error_payload(code: str, message: str, details: Optional[Any] = None) -> dict:
    """Serialises errors as ``{"error": {"code", "message", "details"}}``."""
    payload = {"error": {"code": code, "message": message}}
    if details is not None:
        payload["error"]["details"] = details
    return payload


def validation_details(errors: List[dict]) -> List[dict]:
    """Keeps Pydantic validation errors informative without leaking internals."""
    cleaned = []
    for item in errors:
        cleaned.append({
            "loc": list(item.get("loc", [])),
            "msg": item.get("msg", "Invalid value"),
            "type": item.get("type", "value_error"),
        })
    return cleaned
