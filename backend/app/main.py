"""QuantumPass FastAPI application entry point."""

from fastapi import FastAPI, Request, status
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.core.config import get_settings
from app.core.logging import configure_logging
from app.core.rate_limit import SlidingWindowRateLimiter
from app.core.security import SecurityHeadersMiddleware
from app.routes import health, password, quantum


def create_app() -> FastAPI:
    settings = get_settings()
    configure_logging(settings.log_level)

    app = FastAPI(
        title=settings.app_name,
        version=settings.app_version,
        description=(
            "Quantum-inspired password security platform using unbiased sampling, "
            "OS CSPRNG defaults, Qiskit simulation, and a modular QRNG provider interface."
        ),
        docs_url="/docs" if not settings.is_production else None,
        redoc_url="/redoc" if not settings.is_production else None,
    )

    # Rate limiter state on app for test isolation
    limiter = SlidingWindowRateLimiter(
        max_requests=settings.rate_limit_per_minute,
        window_seconds=60,
    )
    app.state.rate_limiter = limiter

    # CORS configuration
    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origin_list,
        allow_credentials=False,
        allow_methods=["GET", "POST", "OPTIONS"],
        allow_headers=["Content-Type", "Accept"],
    )

    app.add_middleware(SecurityHeadersMiddleware)

    @app.middleware("http")
    async def rate_limit_middleware(request: Request, call_next):
        if request.url.path == "/api/v1/health":
            return await call_next(request)
        client_host = request.client.host if request.client else "unknown"
        allowed, retry_after = request.app.state.rate_limiter.allow(client_host)
        if not allowed:
            return JSONResponse(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                content={"detail": "Rate limit exceeded. Please retry shortly."},
                headers={"Retry-After": str(retry_after)},
            )
        return await call_next(request)

    @app.exception_handler(RequestValidationError)
    async def sanitized_validation_error_handler(
        request: Request, exc: RequestValidationError
    ) -> JSONResponse:
        """Return validation errors while strictly redacting user input (never echo passwords!)."""
        sanitized_errors = []
        for err in exc.errors():
            sanitized_errors.append({
                "loc": [str(part) for part in err.get("loc", [])],
                "msg": str(err.get("msg", "Invalid input.")),
                "type": str(err.get("type", "validation_error")),
            })
        return JSONResponse(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            content={"detail": sanitized_errors},
        )

    @app.exception_handler(Exception)
    async def sanitized_generic_error_handler(
        request: Request, exc: Exception
    ) -> JSONResponse:
        return JSONResponse(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            content={"detail": "An unexpected internal error occurred."},
        )

    app.include_router(health.router)
    app.include_router(password.router)
    app.include_router(quantum.router)

    @app.get("/")
    async def root() -> dict:
        return {
            "service": settings.app_name,
            "version": settings.app_version,
            "health": "/api/v1/health",
            "docs": "/docs" if not settings.is_production else "disabled",
        }

    return app


app = create_app()
