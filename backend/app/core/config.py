"""Application configuration loaded from environment variables."""

from functools import lru_cache
from typing import List

from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Typed application settings. Secrets are never serialized to clients."""

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
        case_sensitive=False,
    )

    app_name: str = "QuantumPass API"
    app_version: str = "1.0.0"
    environment: str = "development"
    log_level: str = "INFO"

    backend_host: str = "127.0.0.1"
    backend_port: int = 8000
    cors_origins: str = "http://localhost:3000,http://127.0.0.1:3000"
    rate_limit_per_minute: int = Field(default=60, ge=5, le=1000)

    # Genuine QRNG provider settings (unconfigured by default)
    qrng_provider: str = "none"  # none | anu | custom_http
    anu_qrng_api_key: str = Field(default="", repr=False)
    anu_qrng_api_url: str = "https://api.quantumnumbers.anu.edu.au"
    qrng_api_url: str = ""
    qrng_api_key: str = Field(default="", repr=False)
    qrng_api_auth_header: str = "x-api-key"
    qrng_timeout_seconds: float = Field(default=5.0, ge=1.0, le=30.0)

    # Qiskit simulation bounds
    qiskit_max_qubits: int = Field(default=8, ge=1, le=12)
    qiskit_default_qubits: int = Field(default=4, ge=1, le=8)
    qiskit_max_bits: int = Field(default=2048, ge=8, le=8192)

    @property
    def cors_origin_list(self) -> List[str]:
        return [o.strip() for o in self.cors_origins.split(",") if o.strip()]

    @property
    def is_production(self) -> bool:
        return self.environment.lower() == "production"


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    return Settings()
