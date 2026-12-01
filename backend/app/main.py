import logging

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from sqlalchemy.exc import SQLAlchemyError
from starlette.exceptions import HTTPException as StarletteHTTPException

from app.api.routes import agriculture, analytics, health, metadata
from app.api.routes import reports
from app.core.config import settings
from app.core.errors import ApiError, error_payload, validation_details

logger = logging.getLogger("krishiinsights.api")

app = FastAPI(
    title=settings.PROJECT_NAME,
    version=settings.PROJECT_VERSION,
    description=(
        "Backend API for KrishiInsights — Agricultural Data Analytics & Yield Intelligence Platform. "
        "Exposes historical DES crop statistics (1997-2015) and IMD rainfall statistics (1901-2015). "
        "All aggregate yields use Sum(Production) / Sum(Area); field crops and coconut are kept "
        "in separate unit groups. Machine-learning prediction endpoints are not part of Stage 5."
    ),
    docs_url="/docs",
    redoc_url="/redoc",
)

# CORS Middleware Configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.BACKEND_CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ---------------------------------------------------------------------------
# Consistent error handling
# ---------------------------------------------------------------------------

@app.exception_handler(ApiError)
async def api_error_handler(request: Request, exc: ApiError) -> JSONResponse:
    return JSONResponse(
        status_code=exc.status_code,
        content=error_payload(exc.code, exc.message, exc.details),
    )


@app.exception_handler(StarletteHTTPException)
async def http_exception_handler(request: Request, exc: StarletteHTTPException) -> JSONResponse:
    code = "not_found" if exc.status_code == 404 else "http_error"
    return JSONResponse(
        status_code=exc.status_code,
        content=error_payload(code, str(exc.detail)),
    )


@app.exception_handler(RequestValidationError)
async def validation_exception_handler(request: Request, exc: RequestValidationError) -> JSONResponse:
    return JSONResponse(
        status_code=422,
        content=error_payload(
            "validation_error",
            "One or more query parameters or path values are invalid.",
            validation_details(exc.errors()),
        ),
    )


@app.exception_handler(SQLAlchemyError)
async def database_exception_handler(request: Request, exc: SQLAlchemyError) -> JSONResponse:
    # Log the full driver error server-side, but never expose SQL or credentials.
    logger.exception("Database error while handling %s %s", request.method, request.url.path)
    return JSONResponse(
        status_code=503,
        content=error_payload(
            "database_unavailable",
            "The database could not complete the request. Please try again later.",
        ),
    )


@app.exception_handler(Exception)
async def unhandled_exception_handler(request: Request, exc: Exception) -> JSONResponse:
    logger.exception("Unhandled error while handling %s %s", request.method, request.url.path)
    return JSONResponse(
        status_code=500,
        content=error_payload("internal_error", "An unexpected error occurred."),
    )


# ---------------------------------------------------------------------------
# Routers
# ---------------------------------------------------------------------------

app.include_router(health.router, prefix=settings.API_PREFIX)
app.include_router(analytics.router, prefix=f"{settings.API_PREFIX}/v1")
app.include_router(agriculture.router, prefix=f"{settings.API_PREFIX}/v1")
app.include_router(metadata.router, prefix=f"{settings.API_PREFIX}/v1")
app.include_router(reports.router, prefix=f"{settings.API_PREFIX}/v1")


@app.get("/", tags=["Root"])
async def root():
    return {
        "message": "Welcome to KrishiInsights API",
        "docs": "/docs",
        "health": f"{settings.API_PREFIX}/health",
        "api_base": f"{settings.API_PREFIX}/v1",
    }


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("app.main:app", host="127.0.0.1", port=8000, reload=True)
