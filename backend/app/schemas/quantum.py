"""Pydantic schemas for quantum status, simulation, and randomness diagnostics."""

from typing import Dict, List, Optional

from pydantic import BaseModel, Field

from app.schemas.password import EntropySourceType


class ProviderHealth(BaseModel):
    provider_id: str
    name: str
    source_type: EntropySourceType
    is_genuine_quantum: bool
    configured: bool
    available: bool
    status: str  # healthy | simulated | unconfigured | unavailable
    message: str
    required_env_vars: List[str] = Field(default_factory=list)
    latency_ms: Optional[float] = None


class RandomnessDiagnostics(BaseModel):
    bit_count: int
    ones_count: int
    zeros_count: int
    ones_ratio: float
    bias_magnitude: float
    shannon_entropy_per_bit: float
    longest_run_of_same_bit: int
    monobit_z_score: float
    monobit_p_value: float
    monobit_passed: bool
    runs_count: int
    runs_z_score: float
    runs_p_value: float
    runs_passed: bool
    chi_squared_bytes: Optional[float] = None
    chi_squared_note: Optional[str] = None
    byte_histogram: List[int] = Field(default_factory=list)
    quality_verdict: str  # pass | warning | insufficient_sample


class QuantumStatusResponse(BaseModel):
    active_mode_default: str
    qiskit_available: bool
    qiskit_version: Optional[str] = None
    qiskit_backend: str
    genuine_qrng_configured: bool
    genuine_qrng_available: bool
    active_qrng_provider: Optional[str] = None
    fallback_behavior: str
    providers: List[ProviderHealth]
    latest_diagnostics: Optional[RandomnessDiagnostics] = None
    scientific_notice: str


class QuantumSimulateRequest(BaseModel):
    qubits: int = Field(default=4, ge=1, le=8)
    bit_count: int = Field(default=256, ge=32, le=2048)
    theta_radians: Optional[float] = Field(
        default=None,
        ge=0.0,
        le=3.14159265359,
        description="Optional Ry rotation angle. Defaults to pi/2 (Hadamard equal superposition).",
    )


class QuantumSimulateResponse(BaseModel):
    source_type: EntropySourceType = EntropySourceType.QUANTUM_SIMULATION
    is_genuine_quantum: bool = False
    backend_name: str
    qubits: int
    shots: int
    theta_radians: float
    theoretical_prob_zero: float
    theoretical_prob_one: float
    bit_sample_preview: str
    state_counts: Dict[str, int]
    diagnostics: RandomnessDiagnostics
    disclaimer: str


class EntropySampleRequest(BaseModel):
    source: str = Field(default="csprng", pattern="^(csprng|quantum_simulation|genuine_qrng)$")
    bit_count: int = Field(default=512, ge=64, le=2048)


class EntropySampleResponse(BaseModel):
    requested_source: str
    effective_source: str
    source_type: EntropySourceType
    is_genuine_quantum: bool
    fallback_used: bool
    fallback_reason: Optional[str] = None
    provider_name: str
    bit_count: int
    hex_preview: str
    diagnostics: RandomnessDiagnostics
    disclaimer: str
