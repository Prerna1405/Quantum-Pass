"""Entropy acquisition, unbiased rejection sampling, and statistical diagnostics."""

from __future__ import annotations

import math
from dataclasses import dataclass
from typing import Callable, List, Optional

from app.core.config import get_settings
from app.core.logging import get_logger
from app.providers.qrng_provider import (
    CSPRNGProvider,
    QRNGProviderError,
    get_configured_genuine_qrng,
    list_genuine_qrng_providers,
)
from app.schemas.password import EntropySourceType, GenerationMode
from app.schemas.quantum import ProviderHealth, RandomnessDiagnostics
from app.services.quantum_engine import quantum_engine

logger = get_logger("entropy_engine")


@dataclass
class EntropyAcquisition:
    raw_bytes: bytes
    requested_source: str
    effective_source: str
    source_type: EntropySourceType
    is_genuine_quantum: bool
    is_csprng_conditioned: bool
    fallback_used: bool
    fallback_reason: Optional[str]
    provider_name: str
    quantum_circuit_qubits: Optional[int] = None
    quantum_backend: Optional[str] = None
    disclaimer: str = ""


class BitStreamSampler:
    """Unbiased bit-level rejection sampler backed by a pluggable byte source.

    Guarantees strictly uniform sampling over [0, upper_bound) with ZERO modulo bias.
    """

    def __init__(self, byte_source: Callable[[int], bytes], chunk_size: int = 32) -> None:
        self._byte_source = byte_source
        self._chunk_size = max(8, chunk_size)
        self._bit_buffer = 0
        self._bits_available = 0
        self.bits_requested_from_source = 0
        self.bits_consumed = 0
        self.rejection_count = 0

    def _refill(self, min_bits: int) -> None:
        needed_bytes = max(self._chunk_size, math.ceil(min_bits / 8))
        raw = self._byte_source(needed_bytes)
        self.bits_requested_from_source += len(raw) * 8
        for byte in raw:
            self._bit_buffer = (self._bit_buffer << 8) | byte
            self._bits_available += 8

    def read_bits(self, k: int) -> int:
        if k <= 0:
            return 0
        if self._bits_available < k:
            self._refill(k - self._bits_available)
        shift = self._bits_available - k
        value = self._bit_buffer >> shift
        self._bit_buffer &= (1 << shift) - 1
        self._bits_available = shift
        self.bits_consumed += k
        return value

    def randbelow(self, n: int) -> int:
        """Return a uniformly random integer in [0, n) using rejection sampling."""
        if n <= 0:
            raise ValueError("Upper bound n must be positive.")
        if n == 1:
            return 0
        k = (n - 1).bit_length()
        while True:
            candidate = self.read_bits(k)
            if candidate < n:
                return candidate
            self.rejection_count += 1


class EntropyEngine:
    """Orchestrates randomness sources, fallback policy, and statistical tests."""

    def __init__(self) -> None:
        self._csprng = CSPRNGProvider()

    def get_provider_statuses(self) -> List[ProviderHealth]:
        settings = get_settings()
        statuses: List[ProviderHealth] = [self._csprng.check_health()]

        # Quantum simulation provider status
        sim_status = ProviderHealth(
            provider_id="qiskit_simulator",
            name="Qiskit Quantum Circuit Simulator",
            source_type=EntropySourceType.QUANTUM_SIMULATION,
            is_genuine_quantum=False,
            configured=True,
            available=True,
            status="simulated",
            message=(
                f"Classical simulation active via {quantum_engine.backend_name}. "
                "Output is NOT genuine quantum randomness."
            ),
        )
        statuses.append(sim_status)

        for provider in list_genuine_qrng_providers(settings):
            statuses.append(provider.check_health())

        return statuses

    def acquire_for_mode(self, mode: GenerationMode, num_bytes: int) -> EntropyAcquisition:
        """Acquire bytes according to requested generation mode with explicit fallback."""
        if mode == GenerationMode.CSPRNG:
            raw = self._csprng.get_random_bytes(num_bytes)
            return EntropyAcquisition(
                raw_bytes=raw,
                requested_source=mode.value,
                effective_source="csprng",
                source_type=EntropySourceType.CSPRNG,
                is_genuine_quantum=False,
                is_csprng_conditioned=True,
                fallback_used=False,
                fallback_reason=None,
                provider_name=self._csprng.name,
                disclaimer=(
                    "Generated with the operating system CSPRNG (Python secrets). "
                    "No randomness source alone guarantees security against weak length or reuse."
                ),
            )

        if mode == GenerationMode.QUANTUM_INSPIRED:
            bit_count = num_bytes * 8
            sim = quantum_engine.simulate_bits(bit_count=bit_count)
            conditioned = quantum_engine.condition_with_csprng(sim.raw_bytes[:num_bytes])
            return EntropyAcquisition(
                raw_bytes=conditioned,
                requested_source=mode.value,
                effective_source="quantum_simulation_conditioned_with_csprng",
                source_type=EntropySourceType.QUANTUM_SIMULATION,
                is_genuine_quantum=False,
                is_csprng_conditioned=True,
                fallback_used=False,
                fallback_reason=None,
                provider_name=sim.backend_name,
                quantum_circuit_qubits=sim.qubits,
                quantum_backend=sim.backend_name,
                disclaimer=(
                    "Simulated Hadamard superposition output conditioned (XOR) with OS CSPRNG "
                    "bytes. This is NOT genuine quantum hardware randomness."
                ),
            )

        # GenerationMode.GENUINE_QRNG
        provider = get_configured_genuine_qrng(get_settings())
        if provider is None:
            raw = self._csprng.get_random_bytes(num_bytes)
            return EntropyAcquisition(
                raw_bytes=raw,
                requested_source=mode.value,
                effective_source="csprng",
                source_type=EntropySourceType.CSPRNG,
                is_genuine_quantum=False,
                is_csprng_conditioned=True,
                fallback_used=True,
                fallback_reason=(
                    "No genuine QRNG provider is configured. Fell back safely to OS CSPRNG."
                ),
                provider_name=self._csprng.name,
                disclaimer=(
                    "Fallback active: OS CSPRNG used because no external QRNG API credentials "
                    "are configured. Configure QRNG_PROVIDER in backend .env to connect one."
                ),
            )

        try:
            qrng_bytes = provider.get_random_bytes(num_bytes)
            return EntropyAcquisition(
                raw_bytes=qrng_bytes,
                requested_source=mode.value,
                effective_source=provider.provider_id,
                source_type=EntropySourceType.GENUINE_QRNG,
                is_genuine_quantum=True,
                is_csprng_conditioned=False,
                fallback_used=False,
                fallback_reason=None,
                provider_name=provider.name,
                disclaimer=(
                    "Acquired from configured external QRNG provider. Even genuine quantum "
                    "randomness does not make a short or reused password unbreakable."
                ),
            )
        except QRNGProviderError as exc:
            logger.warning("Genuine QRNG failed (%s); falling back to CSPRNG.", type(exc).__name__)
            raw = self._csprng.get_random_bytes(num_bytes)
            return EntropyAcquisition(
                raw_bytes=raw,
                requested_source=mode.value,
                effective_source="csprng",
                source_type=EntropySourceType.CSPRNG,
                is_genuine_quantum=False,
                is_csprng_conditioned=True,
                fallback_used=True,
                fallback_reason="Configured QRNG provider was unavailable; fell back to OS CSPRNG.",
                provider_name=self._csprng.name,
                disclaimer=(
                    "Fallback active: OS CSPRNG used because the configured QRNG endpoint "
                    "failed to respond."
                ),
            )

    def acquire_raw_sample(self, source: str, bit_count: int) -> EntropyAcquisition:
        """Acquire raw (unconditioned for simulation) sample bits for randomness diagnostics."""
        num_bytes = math.ceil(bit_count / 8)
        if source == "quantum_simulation":
            sim = quantum_engine.simulate_bits(bit_count=bit_count)
            return EntropyAcquisition(
                raw_bytes=sim.raw_bytes[:num_bytes],
                requested_source=source,
                effective_source="quantum_simulation_raw",
                source_type=EntropySourceType.QUANTUM_SIMULATION,
                is_genuine_quantum=False,
                is_csprng_conditioned=False,
                fallback_used=False,
                fallback_reason=None,
                provider_name=sim.backend_name,
                quantum_circuit_qubits=sim.qubits,
                quantum_backend=sim.backend_name,
                disclaimer=(
                    "Raw simulated quantum measurement bits for diagnostic experimentation. "
                    "NOT genuine quantum hardware randomness."
                ),
            )
        if source == "genuine_qrng":
            return self.acquire_for_mode(GenerationMode.GENUINE_QRNG, num_bytes)
        return self.acquire_for_mode(GenerationMode.CSPRNG, num_bytes)

    def make_sampler(self, mode: GenerationMode) -> tuple[BitStreamSampler, List[EntropyAcquisition]]:
        """Create a BitStreamSampler backed by the requested mode and track acquisitions."""
        acquisitions: List[EntropyAcquisition] = []

        def _fetch(n: int) -> bytes:
            acq = self.acquire_for_mode(mode, n)
            acquisitions.append(acq)
            return acq.raw_bytes

        return BitStreamSampler(_fetch, chunk_size=64), acquisitions

    @staticmethod
    def bytes_to_bits(data: bytes, limit: Optional[int] = None) -> str:
        bits = "".join(f"{b:08b}" for b in data)
        return bits[:limit] if limit is not None else bits

    @staticmethod
    def run_diagnostics(bits: str) -> RandomnessDiagnostics:
        """Compute statistical quality & bias diagnostics on a bitstring.

        Note: Passing these tests is a basic sanity check, NOT a cryptographic proof.
        """
        n = len(bits)
        if n == 0:
            return RandomnessDiagnostics(
                bit_count=0,
                ones_count=0,
                zeros_count=0,
                ones_ratio=0.0,
                bias_magnitude=0.5,
                shannon_entropy_per_bit=0.0,
                longest_run_of_same_bit=0,
                monobit_z_score=0.0,
                monobit_p_value=0.0,
                monobit_passed=False,
                runs_count=0,
                runs_z_score=0.0,
                runs_p_value=0.0,
                runs_passed=False,
                quality_verdict="insufficient_sample",
            )

        ones = bits.count("1")
        zeros = n - ones
        pi = ones / n
        bias = abs(pi - 0.5)

        # Shannon entropy per bit
        h = 0.0
        for p in (pi, 1.0 - pi):
            if p > 0.0:
                h -= p * math.log2(p)

        # NIST SP 800-22 Monobit Frequency Test
        s_obs = abs(ones - zeros) / math.sqrt(n)
        monobit_p = math.erfc(s_obs / math.sqrt(2.0))
        monobit_passed = monobit_p >= 0.01

        # Runs count & longest identical run
        runs = 1
        longest_run = 1
        current_run = 1
        for i in range(1, n):
            if bits[i] == bits[i - 1]:
                current_run += 1
                if current_run > longest_run:
                    longest_run = current_run
            else:
                runs += 1
                current_run = 1

        # NIST SP 800-22 Runs Test
        if abs(pi - 0.5) >= (2.0 / math.sqrt(n)) or pi in (0.0, 1.0):
            runs_z = 0.0
            runs_p = 0.0
            runs_passed = False
        else:
            expected_runs = 2.0 * n * pi * (1.0 - pi)
            denom = 2.0 * math.sqrt(2.0 * n) * pi * (1.0 - pi)
            runs_z = (runs - expected_runs) / denom if denom > 0 else 0.0
            runs_p = math.erfc(abs(runs_z) / math.sqrt(2.0))
            runs_passed = runs_p >= 0.01

        # 16-bin byte nibble histogram (0..15) for clean UI visualization
        histogram = [0] * 16
        full_nibbles = n // 4
        for i in range(full_nibbles):
            val = int(bits[i * 4 : (i + 1) * 4], 2)
            histogram[val] += 1

        chi_sq: Optional[float] = None
        chi_note: Optional[str] = None
        if full_nibbles >= 80:
            expected = full_nibbles / 16.0
            chi_sq = round(sum(((c - expected) ** 2) / expected for c in histogram), 3)
            # df = 15, critical value at alpha = 0.01 is ~30.578
            chi_note = (
                "Uniform across 16 nibble bins (p > 0.01, df=15)"
                if chi_sq <= 30.578
                else "Possible nibble distribution skew detected (df=15)"
            )
        else:
            chi_note = "Need >= 320 bits for 16-bin nibble chi-squared check."

        if n < 64:
            verdict = "insufficient_sample"
        elif monobit_passed and runs_passed and (chi_sq is None or chi_sq <= 30.578):
            verdict = "pass"
        else:
            verdict = "warning"

        return RandomnessDiagnostics(
            bit_count=n,
            ones_count=ones,
            zeros_count=zeros,
            ones_ratio=round(pi, 4),
            bias_magnitude=round(bias, 4),
            shannon_entropy_per_bit=round(h, 4),
            longest_run_of_same_bit=longest_run,
            monobit_z_score=round(s_obs, 4),
            monobit_p_value=round(monobit_p, 4),
            monobit_passed=monobit_passed,
            runs_count=runs,
            runs_z_score=round(runs_z, 4),
            runs_p_value=round(runs_p, 4),
            runs_passed=runs_passed,
            chi_squared_bytes=chi_sq,
            chi_squared_note=chi_note,
            byte_histogram=histogram,
            quality_verdict=verdict,
        )


entropy_engine = EntropyEngine()
