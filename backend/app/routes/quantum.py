"""Quantum entropy status, simulation, and randomness diagnostic endpoints."""

from fastapi import APIRouter, HTTPException, status

from app.core.logging import get_logger
from app.providers.qrng_provider import get_configured_genuine_qrng
from app.schemas.quantum import (
    EntropySampleRequest,
    EntropySampleResponse,
    QuantumSimulateRequest,
    QuantumSimulateResponse,
    QuantumStatusResponse,
)
from app.services.entropy_engine import entropy_engine
from app.services.quantum_engine import quantum_engine

logger = get_logger("routes.quantum")
router = APIRouter(prefix="/api/v1/quantum", tags=["Quantum Entropy"])


@router.get("/status", response_model=QuantumStatusResponse)
async def quantum_status() -> QuantumStatusResponse:
    """Return health and honest classification of all entropy providers."""
    providers = entropy_engine.get_provider_statuses()
    active_qrng = get_configured_genuine_qrng()
    genuine_available = any(
        p.is_genuine_quantum and p.configured and p.available for p in providers
    )

    # Fresh diagnostic check on OS CSPRNG bits for baseline health telemetry
    sample = entropy_engine.acquire_raw_sample("csprng", 512)
    bits = entropy_engine.bytes_to_bits(sample.raw_bytes, limit=512)
    diagnostics = entropy_engine.run_diagnostics(bits)

    return QuantumStatusResponse(
        active_mode_default="csprng",
        qiskit_available=quantum_engine.qiskit_available,
        qiskit_version=quantum_engine.qiskit_version,
        qiskit_backend=quantum_engine.backend_name,
        genuine_qrng_configured=active_qrng is not None,
        genuine_qrng_available=genuine_available,
        active_qrng_provider=active_qrng.name if active_qrng else None,
        fallback_behavior=(
            "If a genuine QRNG provider is unconfigured or unreachable, QuantumPass "
            "automatically falls back to OS CSPRNG (Python secrets) and reports fallback_used=true."
        ),
        providers=providers,
        latest_diagnostics=diagnostics,
        scientific_notice=(
            "Qiskit circuit simulations execute classically and are NOT genuine quantum randomness. "
            "Neither CSPRNG nor quantum randomness alone makes a short or reused password unbreakable."
        ),
    )


@router.post("/simulate", response_model=QuantumSimulateResponse)
async def simulate_quantum_circuit(
    payload: QuantumSimulateRequest,
) -> QuantumSimulateResponse:
    """Run a classical simulation of a qubit superposition circuit and return diagnostics."""
    try:
        sim = quantum_engine.simulate_bits(
            bit_count=payload.bit_count,
            qubits=payload.qubits,
            theta_radians=payload.theta_radians,
        )
        diagnostics = entropy_engine.run_diagnostics(sim.bits)
        # Keep state_counts bounded for clean chart rendering
        top_counts = dict(sorted(sim.state_counts.items(), key=lambda kv: kv[0])[:32])
        return QuantumSimulateResponse(
            backend_name=sim.backend_name,
            qubits=sim.qubits,
            shots=sim.shots,
            theta_radians=sim.theta_radians,
            theoretical_prob_zero=sim.theoretical_prob_zero,
            theoretical_prob_one=sim.theoretical_prob_one,
            bit_sample_preview=sim.bits[:128],
            state_counts=top_counts,
            diagnostics=diagnostics,
            disclaimer=(
                "CLASSICAL SIMULATION ONLY: These outcomes were computed from simulated quantum "
                "statevector probabilities and sampled with OS CSPRNG. Do not treat this as "
                "physical quantum hardware randomness."
            ),
        )
    except Exception:
        logger.exception("Quantum simulation failed")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Quantum simulation failed due to an internal error.",
        )


@router.post("/sample", response_model=EntropySampleResponse)
async def acquire_entropy_sample(
    payload: EntropySampleRequest,
) -> EntropySampleResponse:
    """Acquire a random-bit sample from a selected source and run bias/quality diagnostics."""
    acq = entropy_engine.acquire_raw_sample(payload.source, payload.bit_count)
    bits = entropy_engine.bytes_to_bits(acq.raw_bytes, limit=payload.bit_count)
    diagnostics = entropy_engine.run_diagnostics(bits)
    return EntropySampleResponse(
        requested_source=acq.requested_source,
        effective_source=acq.effective_source,
        source_type=acq.source_type,
        is_genuine_quantum=acq.is_genuine_quantum,
        fallback_used=acq.fallback_used,
        fallback_reason=acq.fallback_reason,
        provider_name=acq.provider_name,
        bit_count=len(bits),
        hex_preview=acq.raw_bytes[:32].hex(),
        diagnostics=diagnostics,
        disclaimer=acq.disclaimer,
    )
