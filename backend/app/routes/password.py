"""Password generation and analysis REST endpoints."""

from fastapi import APIRouter, HTTPException, status

from app.core.logging import get_logger
from app.schemas.password import (
    PasswordAnalyzeRequest,
    PasswordAnalyzeResponse,
    PasswordGenerateRequest,
    PasswordGenerateResponse,
)
from app.services.password_analyzer import analyze_password
from app.services.password_engine import generate_password

logger = get_logger("routes.password")
router = APIRouter(prefix="/api/v1/password", tags=["Password"])


@router.post("/generate", response_model=PasswordGenerateResponse)
async def generate_password_endpoint(
    payload: PasswordGenerateRequest,
) -> PasswordGenerateResponse:
    """Generate a cryptographically secure password with exact entropy metadata."""
    try:
        result = generate_password(payload)
        # Log only non-sensitive telemetry (NEVER log the password!)
        logger.info(
            "generation_completed length=%d mode=%s effective_source=%s entropy=%.2f",
            result.length,
            payload.mode.value,
            result.entropy_metadata.effective_source,
            result.entropy_bits,
        )
        return result
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(exc),
        ) from exc
    except Exception:
        logger.exception("Unexpected error during password generation")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Unable to generate password due to an internal error.",
        )


@router.post("/analyze", response_model=PasswordAnalyzeResponse)
async def analyze_password_endpoint(
    payload: PasswordAnalyzeRequest,
) -> PasswordAnalyzeResponse:
    """Analyze a password in memory without storing, logging, or echoing it."""
    try:
        result = analyze_password(payload.password)
        logger.info(
            "analysis_completed length=%d score=%d findings=%d",
            result.length,
            result.strength_score,
            len(result.findings),
        )
        return result
    except Exception:
        # Never expose input or stack details containing the password
        logger.error("Unexpected error during password analysis")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Unable to analyze password due to an internal error.",
        )
