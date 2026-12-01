import math

from app.services.quantum_engine import quantum_engine


def test_quantum_simulation_outputs_valid_bits_and_metadata():
    sim = quantum_engine.simulate_bits(bit_count=256, qubits=4)
    assert len(sim.bits) == 256
    assert set(sim.bits).issubset({"0", "1"})
    assert sim.is_genuine_quantum is False
    assert abs(sim.theoretical_prob_zero - 0.5) < 1e-5
    assert abs(sim.theoretical_prob_one - 0.5) < 1e-5
    assert len(sim.raw_bytes) == 32
    assert sum(sim.state_counts.values()) == sim.shots


def test_quantum_simulation_respects_rotation_angle():
    sim_zero = quantum_engine.simulate_bits(bit_count=64, qubits=2, theta_radians=0.0)
    assert sim_zero.theoretical_prob_zero == 1.0
    assert sim_zero.bits == "0" * 64

    sim_one = quantum_engine.simulate_bits(bit_count=64, qubits=2, theta_radians=math.pi)
    assert sim_one.theoretical_prob_one == 1.0
    assert sim_one.bits == "1" * 64


def test_conditioning_with_csprng_preserves_length():
    sim = quantum_engine.simulate_bits(bit_count=128, qubits=4)
    conditioned = quantum_engine.condition_with_csprng(sim.raw_bytes)
    assert len(conditioned) == len(sim.raw_bytes)
