"""Pydantic schemas for password generation and analysis endpoints."""

from enum import Enum
from typing import Dict, List, Optional

from pydantic import BaseModel, Field, field_validator, model_validator


class GenerationMode(str, Enum):
    CSPRNG = "csprng"
    QUANTUM_INSPIRED = "quantum_inspired"
    GENUINE_QRNG = "genuine_qrng"


class EntropySourceType(str, Enum):
    CSPRNG = "csprng"
    QUANTUM_SIMULATION = "quantum_simulation"
    GENUINE_QRNG = "genuine_qrng"


class PasswordGenerateRequest(BaseModel):
    length: int = Field(default=20, ge=12, le=128, description="Password length (12-128)")
    include_uppercase: bool = True
    include_lowercase: bool = True
    include_numbers: bool = True
    include_special: bool = True
    exclude_ambiguous: bool = False
    mode: GenerationMode = GenerationMode.CSPRNG

    @model_validator(mode="after")
    def check_categories(self) -> "PasswordGenerateRequest":
        enabled = sum([
            self.include_uppercase,
            self.include_lowercase,
            self.include_numbers,
            self.include_special,
        ])
        if enabled == 0:
            raise ValueError("At least one character category must be enabled.")
        if self.length < enabled:
            raise ValueError("Password length must be at least the number of enabled categories.")
        return self


class CharacterDistribution(BaseModel):
    uppercase: int
    lowercase: int
    numbers: int
    special: int


class EntropyMetadata(BaseModel):
    requested_mode: GenerationMode
    effective_source: str
    source_type: EntropySourceType
    is_genuine_quantum: bool
    is_csprng_conditioned: bool
    fallback_used: bool = False
    fallback_reason: Optional[str] = None
    provider_name: str
    bits_consumed: int
    bits_requested: int
    rejection_count: int
    sampling_method: str
    quantum_circuit_qubits: Optional[int] = None
    quantum_backend: Optional[str] = None
    disclaimer: str


class PasswordGenerateResponse(BaseModel):
    password: str
    length: int
    alphabet_size: int
    entropy_bits: float
    unconstrained_entropy_bits: float
    constraint_penalty_bits: float
    strength_score: int = Field(ge=0, le=100)
    strength_label: str
    character_distribution: CharacterDistribution
    ambiguous_chars_excluded: str
    entropy_metadata: EntropyMetadata


class PasswordAnalyzeRequest(BaseModel):
    password: str = Field(
        ...,
        min_length=1,
        max_length=256,
        description="Password to analyze (never logged or stored).",
        repr=False,
    )

    @field_validator("password")
    @classmethod
    def check_non_empty(cls, value: str) -> str:
        if len(value) == 0:
            raise ValueError("Password must not be empty.")
        return value


class PatternFinding(BaseModel):
    category: str
    severity: str  # low | medium | high | critical
    message: str
    detail: Optional[str] = None


class DiversityBreakdown(BaseModel):
    uppercase: int
    lowercase: int
    numbers: int
    special: int
    other: int
    unique_chars: int
    unique_ratio: float


class PasswordAnalyzeResponse(BaseModel):
    length: int
    strength_score: int = Field(ge=0, le=100)
    strength_label: str
    estimated_entropy_bits: float
    effective_entropy_bits: float
    charset_size: int
    diversity: DiversityBreakdown
    findings: List[PatternFinding]
    recommendations: List[str]
    warnings: List[str]
    analyzed_locally_preferred: bool = True
    disclaimer: str
