import math
from collections import Counter

import pytest
from pydantic import ValidationError

from app.schemas.password import GenerationMode, PasswordGenerateRequest
from app.services.entropy_engine import BitStreamSampler
from app.services.password_engine import (
    AMBIGUOUS_CHARS,
    LOWERCASE,
    NUMBERS,
    SPECIAL,
    UPPERCASE,
    exact_constrained_count,
    generate_password,
)


def test_default_generation_meets_all_categories_and_exact_entropy():
    req = PasswordGenerateRequest(length=24, mode=GenerationMode.CSPRNG)
    res = generate_password(req)

    assert len(res.password) == 24
    assert any(c in UPPERCASE for c in res.password)
    assert any(c in LOWERCASE for c in res.password)
    assert any(c in NUMBERS for c in res.password)
    assert any(c in SPECIAL for c in res.password)
    assert res.entropy_bits <= res.unconstrained_entropy_bits
    assert res.entropy_metadata.is_genuine_quantum is False
    assert res.entropy_metadata.source_type.value == "csprng"
    assert res.entropy_metadata.bits_consumed > 0


def test_exclude_ambiguous_chars_removes_all_ambiguous():
    req = PasswordGenerateRequest(length=64, exclude_ambiguous=True)
    res = generate_password(req)
    assert not any(c in AMBIGUOUS_CHARS for c in res.password)
    assert res.ambiguous_chars_excluded != ""


def test_quantum_inspired_mode_is_clearly_marked_simulated_and_conditioned():
    req = PasswordGenerateRequest(length=20, mode=GenerationMode.QUANTUM_INSPIRED)
    res = generate_password(req)
    assert len(res.password) == 20
    assert res.entropy_metadata.source_type.value == "quantum_simulation"
    assert res.entropy_metadata.is_genuine_quantum is False
    assert res.entropy_metadata.is_csprng_conditioned is True
    assert "NOT genuine quantum" in res.entropy_metadata.disclaimer


def test_genuine_qrng_unconfigured_falls_back_explicitly_to_csprng():
    req = PasswordGenerateRequest(length=20, mode=GenerationMode.GENUINE_QRNG)
    res = generate_password(req)
    assert len(res.password) == 20
    assert res.entropy_metadata.fallback_used is True
    assert res.entropy_metadata.is_genuine_quantum is False
    assert res.entropy_metadata.effective_source == "csprng"
    assert res.entropy_metadata.fallback_reason is not None


def test_rejects_impossible_configurations():
    with pytest.raises(ValidationError):
        PasswordGenerateRequest(length=8)  # below minimum 12
    with pytest.raises(ValidationError):
        PasswordGenerateRequest(length=200)  # above maximum 128
    with pytest.raises(ValidationError):
        PasswordGenerateRequest(
            length=16,
            include_uppercase=False,
            include_lowercase=False,
            include_numbers=False,
            include_special=False,
        )


def test_exact_constrained_count_matches_bruteforce_small_case():
    # Length 4 over 2 categories of sizes 2 and 3 => total 5^4 = 625
    # Missing cat 1: 3^4 = 81; Missing cat 2: 2^4 = 16; Valid = 625 - 81 - 16 = 528
    assert exact_constrained_count(4, [2, 3]) == 528
    # Unconstrained single category: N^L
    assert exact_constrained_count(5, [10]) == 10 ** 5


def test_unbiased_rejection_sampler_eliminates_modulo_bias():
    # Deterministic cyclic byte stream to prove values >= n are rejected, never modulo-folded
    stream = iter([0xFE, 0x05, 0xFF, 0x03])  # with n=6 (k=3 bits), 0b111=7 rejected, 0b110=6 rejected
    raw = bytes([0xE5, 0xC3])  # bits: 111 001 01 1 100 0011 -> 7(rej),1(acc)...

    def source(_: int) -> bytes:
        return raw

    sampler = BitStreamSampler(source, chunk_size=8)
    val = sampler.randbelow(6)
    assert 0 <= val < 6
    assert sampler.rejection_count >= 1


def test_generated_passwords_are_unique_across_trials():
    req = PasswordGenerateRequest(length=20)
    samples = {generate_password(req).password for _ in range(50)}
    assert len(samples) == 50


def test_unconstrained_entropy_formula_matches_single_category():
    req = PasswordGenerateRequest(
        length=16,
        include_uppercase=False,
        include_lowercase=True,
        include_numbers=False,
        include_special=False,
    )
    res = generate_password(req)
    expected = round(16 * math.log2(26), 2)
    assert res.entropy_bits == expected
    assert res.constraint_penalty_bits == 0.0
    assert Counter(res.password).total() == 16
