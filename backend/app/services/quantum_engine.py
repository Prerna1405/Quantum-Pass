"""Quantum circuit simulation service using Qiskit.

IMPORTANT:
Outputs from this module are CLASSICAL SIMULATIONS of quantum circuits.
They are NOT genuine quantum randomness and must never be misrepresented as such.
"""

from __future__ import annotations

import math
import secrets
from dataclasses import dataclass
from typing import Dict, Optional

import numpy as np

from app.core.config import get_settings
from app.core.logging import get_logger

logger = get_logger("quantum_engine")

try:
    import qiskit
    from qiskit import QuantumCircuit
    from qiskit.quantum_info import Statevector

    QISKIT_AVAILABLE = True
    QISKIT_VERSION: Optional[str] = getattr(qiskit, "__version__", "unknown")
except Exception:
    QISKIT_AVAILABLE = False
    QISKIT_VERSION = None


@dataclass
class SimulationResult:
    bits: str
    raw_bytes: bytes
    backend_name: str
    qubits: int
    shots: int
    theta_radians: float
    theoretical_prob_zero: float
    theoretical_prob_one: float
    state_counts: Dict[str, int]
    is_genuine_quantum: bool = False


class QuantumEngine:
    """Builds and simulates single-qubit / multi-qubit superposition circuits."""

    def __init__(self) -> None:
        self._settings = get_settings()

    @property
    def qiskit_available(self) -> bool:
        return QISKIT_AVAILABLE

    @property
    def qiskit_version(self) -> Optional[str]:
        return QISKIT_VERSION

    @property
    def backend_name(self) -> str:
        if QISKIT_AVAILABLE:
            return f"Qiskit Statevector Simulation (v{QISKIT_VERSION})"
        return "Classical Bloch-Sphere Probability Simulator (Qiskit unavailable)"

    def simulate_bits(
        self,
        bit_count: int = 256,
        qubits: Optional[int] = None,
        theta_radians: Optional[float] = None,
    ) -> SimulationResult:
        """Simulate repeated projective measurements of prepared qubit superposition states.

        When theta_radians is None (default), uses Hadamard gates (theta = pi/2), yielding
        P(|0>) = 0.5 and P(|1>) = 0.5. Otherwise prepares Ry(theta)|0> so users can explore
        biased quantum measurement probabilities.

        Sampling of measurement outcomes from the computed statevector probabilities uses
        OS CSPRNG (secrets) to avoid predictable numpy seeds.
        """
        max_bits = self._settings.qiskit_max_bits
        max_qubits = self._settings.qiskit_max_qubits
        n_bits = max(8, min(bit_count, max_bits))
        n_qubits = max(1, min(qubits or self._settings.qiskit_default_qubits, max_qubits))
        theta = math.pi / 2.0 if theta_radians is None else float(max(0.0, min(math.pi, theta_radians)))

        shots = math.ceil(n_bits / n_qubits)
        prob_zero = math.cos(theta / 2.0) ** 2
        prob_one = math.sin(theta / 2.0) ** 2

        if QISKIT_AVAILABLE:
            probs = self._compute_qiskit_probabilities(n_qubits, theta, theta_radians is None)
            backend_label = self.backend_name
        else:
            probs = self._compute_classical_state_probabilities(n_qubits, prob_zero, prob_one)
            backend_label = self.backend_name

        # Sample shot outcomes using CSPRNG (never a fixed/predictable seed!)
        sampled_bits, state_counts = self._sample_bitstrings_csprng(probs, n_qubits, shots)
        trimmed_bits = sampled_bits[:n_bits]
        raw_bytes = self._bits_to_bytes(trimmed_bits)

        return SimulationResult(
            bits=trimmed_bits,
            raw_bytes=raw_bytes,
            backend_name=backend_label,
            qubits=n_qubits,
            shots=shots,
            theta_radians=round(theta, 6),
            theoretical_prob_zero=round(prob_zero, 6),
            theoretical_prob_one=round(prob_one, 6),
            state_counts=state_counts,
            is_genuine_quantum=False,
        )

    def _compute_qiskit_probabilities(
        self, n_qubits: int, theta: float, use_hadamard: bool
    ) -> np.ndarray:
        qc = QuantumCircuit(n_qubits)
        if use_hadamard:
            for q in range(n_qubits):
                qc.h(q)
        else:
            for q in range(n_qubits):
                qc.ry(theta, q)
        statevector = Statevector.from_instruction(qc)
        probs = np.asarray(statevector.probabilities(), dtype=np.float64)
        probs = np.maximum(probs, 0.0)
        total = float(probs.sum())
        if total > 0:
            probs /= total
        return probs

    @staticmethod
    def _compute_classical_state_probabilities(
        n_qubits: int, prob_zero: float, prob_one: float
    ) -> np.ndarray:
        num_states = 1 << n_qubits
        probs = np.zeros(num_states, dtype=np.float64)
        for state in range(num_states):
            ones = state.bit_count()
            zeros = n_qubits - ones
            probs[state] = (prob_one ** ones) * (prob_zero ** zeros)
        total = float(probs.sum())
        if total > 0:
            probs /= total
        return probs

    @staticmethod
    def _sample_bitstrings_csprng(
        probs: np.ndarray, n_qubits: int, shots: int
    ) -> tuple[str, Dict[str, int]]:
        """Draw measurement outcomes according to Born-rule probabilities via OS CSPRNG."""
        cdf = np.cumsum(probs)
        cdf[-1] = 1.0
        scale = 1 << 53
        bits_out: list[str] = []
        counts: Dict[str, int] = {}

        for _ in range(shots):
            u = secrets.randbelow(scale) / scale
            idx = int(np.searchsorted(cdf, u, side="right"))
            if idx >= len(probs):
                idx = len(probs) - 1
            bitstr = format(idx, f"0{n_qubits}b")
            bits_out.append(bitstr)
            counts[bitstr] = counts.get(bitstr, 0) + 1

        return "".join(bits_out), dict(sorted(counts.items()))

    @staticmethod
    def _bits_to_bytes(bitstring: str) -> bytes:
        padded_len = math.ceil(len(bitstring) / 8) * 8
        padded = bitstring.ljust(padded_len, "0")
        return int(padded, 2).to_bytes(padded_len // 8, "big") if padded_len else b""

    @staticmethod
    def condition_with_csprng(simulated_bytes: bytes) -> bytes:
        """XOR simulated quantum bytes with equal-length OS CSPRNG bytes.

        Ensures conditioned output has at least OS CSPRNG cryptographic strength
        even though the circuit simulation itself is classical.
        """
        csprng_bytes = secrets.token_bytes(len(simulated_bytes))
        return bytes(a ^ b for a, b in zip(simulated_bytes, csprng_bytes))


quantum_engine = QuantumEngine()
