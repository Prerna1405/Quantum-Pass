"""Modular Quantum Random Number Generator (QRNG) provider interface & adapters."""

from __future__ import annotations

import base64
import secrets
import time
from abc import ABC, abstractmethod
from typing import Dict, List, Optional

import httpx

from app.core.config import Settings, get_settings
from app.core.logging import get_logger
from app.schemas.password import EntropySourceType
from app.schemas.quantum import ProviderHealth

logger = get_logger("qrng_provider")


class QRNGProviderError(RuntimeError):
    """Raised when a QRNG provider cannot fulfill a randomness request."""


class QRNGProvider(ABC):
    """Abstract interface for any randomness provider (CSPRNG, simulation, genuine QRNG)."""

    provider_id: str
    name: str
    source_type: EntropySourceType
    is_genuine_quantum: bool
    required_env_vars: List[str] = []

    @abstractmethod
    def is_configured(self) -> bool:
        """Return True if all required credentials/settings are present."""

    @abstractmethod
    def check_health(self) -> ProviderHealth:
        """Return live availability and health metadata without exposing secrets."""

    @abstractmethod
    def get_random_bytes(self, num_bytes: int) -> bytes:
        """Fetch exactly `num_bytes` bytes or raise QRNGProviderError."""

    def get_metadata(self) -> Dict[str, object]:
        return {
            "provider_id": self.provider_id,
            "name": self.name,
            "source_type": self.source_type.value,
            "is_genuine_quantum": self.is_genuine_quantum,
            "configured": self.is_configured(),
        }


class CSPRNGProvider(QRNGProvider):
    """OS-backed cryptographically secure pseudorandom generator (Python secrets)."""

    provider_id = "csprng"
    name = "Python CSPRNG (OS Entropy)"
    source_type = EntropySourceType.CSPRNG
    is_genuine_quantum = False
    required_env_vars = []

    def is_configured(self) -> bool:
        return True

    def check_health(self) -> ProviderHealth:
        start = time.perf_counter()
        _ = secrets.token_bytes(16)
        latency_ms = round((time.perf_counter() - start) * 1000, 3)
        return ProviderHealth(
            provider_id=self.provider_id,
            name=self.name,
            source_type=self.source_type,
            is_genuine_quantum=False,
            configured=True,
            available=True,
            status="healthy",
            message="Operating system CSPRNG active via Python secrets module.",
            latency_ms=latency_ms,
        )

    def get_random_bytes(self, num_bytes: int) -> bytes:
        if num_bytes <= 0 or num_bytes > 65536:
            raise ValueError("num_bytes must be between 1 and 65536.")
        return secrets.token_bytes(num_bytes)


class ANUQRNGProvider(QRNGProvider):
    """Adapter for the ANU Quantum Random Numbers API (genuine optical vacuum QRNG)."""

    provider_id = "anu_qrng"
    name = "ANU Quantum Random Numbers API"
    source_type = EntropySourceType.GENUINE_QRNG
    is_genuine_quantum = True
    required_env_vars = ["QRNG_PROVIDER=anu", "ANU_QRNG_API_KEY"]

    def __init__(self, settings: Optional[Settings] = None) -> None:
        self._settings = settings or get_settings()

    def is_configured(self) -> bool:
        return (
            self._settings.qrng_provider.lower() == "anu"
            and bool(self._settings.anu_qrng_api_key.strip())
        )

    def check_health(self) -> ProviderHealth:
        if not self.is_configured():
            return ProviderHealth(
                provider_id=self.provider_id,
                name=self.name,
                source_type=self.source_type,
                is_genuine_quantum=True,
                configured=False,
                available=False,
                status="unconfigured",
                message=(
                    "Genuine QRNG provider is not configured. Set QRNG_PROVIDER=anu and "
                    "ANU_QRNG_API_KEY in backend environment to enable."
                ),
                required_env_vars=list(self.required_env_vars),
            )
        start = time.perf_counter()
        try:
            data = self.get_random_bytes(16)
            latency_ms = round((time.perf_counter() - start) * 1000, 2)
            ok = len(data) == 16
            return ProviderHealth(
                provider_id=self.provider_id,
                name=self.name,
                source_type=self.source_type,
                is_genuine_quantum=True,
                configured=True,
                available=ok,
                status="healthy" if ok else "unavailable",
                message="ANU QRNG endpoint responded with quantum bytes." if ok else "Unexpected response size.",
                required_env_vars=list(self.required_env_vars),
                latency_ms=latency_ms,
            )
        except Exception as exc:
            logger.warning("ANU QRNG health check failed: %s", type(exc).__name__)
            return ProviderHealth(
                provider_id=self.provider_id,
                name=self.name,
                source_type=self.source_type,
                is_genuine_quantum=True,
                configured=True,
                available=False,
                status="unavailable",
                message="ANU QRNG endpoint unreachable; CSPRNG fallback will be used.",
                required_env_vars=list(self.required_env_vars),
            )

    def get_random_bytes(self, num_bytes: int) -> bytes:
        if not self.is_configured():
            raise QRNGProviderError("ANU QRNG provider is not configured.")
        if num_bytes <= 0 or num_bytes > 1024:
            raise ValueError("num_bytes must be between 1 and 1024 for ANU QRNG.")

        url = self._settings.anu_qrng_api_url.rstrip("/")
        headers = {"x-api-key": self._settings.anu_qrng_api_key.strip()}
        params = {"length": num_bytes, "type": "uint8"}

        try:
            with httpx.Client(timeout=self._settings.qrng_timeout_seconds) as client:
                response = client.get(url, params=params, headers=headers)
                response.raise_for_status()
                payload = response.json()
        except httpx.HTTPError as exc:
            raise QRNGProviderError(f"ANU QRNG request failed ({type(exc).__name__}).") from exc

        raw_values = payload.get("data")
        if not isinstance(raw_values, list) or len(raw_values) < num_bytes:
            raise QRNGProviderError("ANU QRNG returned invalid or incomplete byte payload.")

        try:
            return bytes(int(v) & 0xFF for v in raw_values[:num_bytes])
        except (TypeError, ValueError) as exc:
            raise QRNGProviderError("ANU QRNG returned non-integer byte values.") from exc


class GenericHTTPQRNGProvider(QRNGProvider):
    """Configurable HTTP QRNG provider supporting uint8 JSON array, hex, or base64 data."""

    provider_id = "custom_http_qrng"
    name = "Custom External QRNG Provider"
    source_type = EntropySourceType.GENUINE_QRNG
    is_genuine_quantum = True
    required_env_vars = ["QRNG_PROVIDER=custom_http", "QRNG_API_URL", "QRNG_API_KEY"]

    def __init__(self, settings: Optional[Settings] = None) -> None:
        self._settings = settings or get_settings()

    def is_configured(self) -> bool:
        return (
            self._settings.qrng_provider.lower() == "custom_http"
            and bool(self._settings.qrng_api_url.strip())
        )

    def check_health(self) -> ProviderHealth:
        if not self.is_configured():
            return ProviderHealth(
                provider_id=self.provider_id,
                name=self.name,
                source_type=self.source_type,
                is_genuine_quantum=True,
                configured=False,
                available=False,
                status="unconfigured",
                message=(
                    "Custom QRNG provider is not configured. Set QRNG_PROVIDER=custom_http "
                    "and QRNG_API_URL (plus optional QRNG_API_KEY) to enable."
                ),
                required_env_vars=list(self.required_env_vars),
            )
        start = time.perf_counter()
        try:
            data = self.get_random_bytes(16)
            latency_ms = round((time.perf_counter() - start) * 1000, 2)
            ok = len(data) == 16
            return ProviderHealth(
                provider_id=self.provider_id,
                name=self.name,
                source_type=self.source_type,
                is_genuine_quantum=True,
                configured=True,
                available=ok,
                status="healthy" if ok else "unavailable",
                message="Custom QRNG provider is reachable." if ok else "Unexpected response size.",
                required_env_vars=list(self.required_env_vars),
                latency_ms=latency_ms,
            )
        except Exception as exc:
            logger.warning("Custom QRNG health check failed: %s", type(exc).__name__)
            return ProviderHealth(
                provider_id=self.provider_id,
                name=self.name,
                source_type=self.source_type,
                is_genuine_quantum=True,
                configured=True,
                available=False,
                status="unavailable",
                message="Custom QRNG endpoint unreachable; CSPRNG fallback will be used.",
                required_env_vars=list(self.required_env_vars),
            )

    def get_random_bytes(self, num_bytes: int) -> bytes:
        if not self.is_configured():
            raise QRNGProviderError("Custom HTTP QRNG provider is not configured.")
        if num_bytes <= 0 or num_bytes > 4096:
            raise ValueError("num_bytes must be between 1 and 4096.")

        headers: Dict[str, str] = {}
        if self._settings.qrng_api_key.strip():
            headers[self._settings.qrng_api_auth_header] = self._settings.qrng_api_key.strip()

        try:
            with httpx.Client(timeout=self._settings.qrng_timeout_seconds) as client:
                response = client.get(
                    self._settings.qrng_api_url.strip(),
                    params={"length": num_bytes},
                    headers=headers,
                )
                response.raise_for_status()
                payload = response.json()
        except httpx.HTTPError as exc:
            raise QRNGProviderError(f"Custom QRNG request failed ({type(exc).__name__}).") from exc

        if isinstance(payload.get("data"), list):
            raw = payload["data"]
            if len(raw) < num_bytes:
                raise QRNGProviderError("Custom QRNG returned fewer bytes than requested.")
            return bytes(int(v) & 0xFF for v in raw[:num_bytes])
        if isinstance(payload.get("hex"), str):
            raw_bytes = bytes.fromhex(payload["hex"])
            if len(raw_bytes) < num_bytes:
                raise QRNGProviderError("Custom QRNG hex payload too short.")
            return raw_bytes[:num_bytes]
        if isinstance(payload.get("base64"), str):
            raw_bytes = base64.b64decode(payload["base64"])
            if len(raw_bytes) < num_bytes:
                raise QRNGProviderError("Custom QRNG base64 payload too short.")
            return raw_bytes[:num_bytes]

        raise QRNGProviderError("Custom QRNG payload must contain 'data', 'hex', or 'base64'.")


def get_configured_genuine_qrng(settings: Optional[Settings] = None) -> Optional[QRNGProvider]:
    """Return the active genuine QRNG provider adapter if configured, else None."""
    cfg = settings or get_settings()
    choice = cfg.qrng_provider.lower().strip()
    if choice == "anu":
        provider = ANUQRNGProvider(cfg)
        return provider if provider.is_configured() else None
    if choice == "custom_http":
        provider = GenericHTTPQRNGProvider(cfg)
        return provider if provider.is_configured() else None
    return None


def list_genuine_qrng_providers(settings: Optional[Settings] = None) -> List[QRNGProvider]:
    cfg = settings or get_settings()
    return [ANUQRNGProvider(cfg), GenericHTTPQRNGProvider(cfg)]
