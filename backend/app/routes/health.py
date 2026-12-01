"""Health check endpoint."""

from datetime import datetime, timezone

from fastapi import APIRouter

from app.core.config import get_settings
from app.services.quantum_engine import quantum_engine

router = APIRouter(prefix="/api/v1", tags=["Health"])


@router.get("/health")
async def health_check() -> dict:
    settings = get_settings()
    return {
        "status": "ok",
        "service": settings.app_name,
        "version": settings.app_version,
        "environment": settings.environment,
        "qiskit_available": quantum_engine.qiskit_available,
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "privacy": "no_password_storage_or_logging",
    }
