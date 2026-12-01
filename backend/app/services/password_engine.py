"""Cryptographically secure, unbiased password generation engine.

Features:
- Zero modulo bias via bit-level rejection sampling (`BitStreamSampler`).
- Guaranteed representation of all enabled character categories.
- Exact constrained generation entropy calculated via inclusion-exclusion (`log2(|S|)`).
- Exact uniform sampling over the valid password space `S` using rejection sampling
  when acceptance probability is high, or exact DP uniform sampling otherwise.
- Fisher-Yates secure shuffling backed by the active unbiased sampler.
"""

from __future__ import annotations

import math
from typing import Dict, List, Tuple

from app.schemas.password import (
    CharacterDistribution,
    EntropyMetadata,
    PasswordGenerateRequest,
    PasswordGenerateResponse,
)
from app.services.entropy_engine import entropy_engine

UPPERCASE = "ABCDEFGHIJKLMNOPQRSTUVWXYZ"
LOWERCASE = "abcdefghijklmnopqrstuvwxyz"
NUMBERS = "0123456789"
SPECIAL = "!@#$%^&*()-_=+[]{}|;:,.<>?/~"
AMBIGUOUS_CHARS = frozenset("O0l1I|")


def build_category_alphabets(request: PasswordGenerateRequest) -> List[Tuple[str, str]]:
    """Return list of (category_name, charset_str) for enabled categories."""
    categories: List[Tuple[str, str]] = []
    ambiguous = AMBIGUOUS_CHARS if request.exclude_ambiguous else frozenset()

    def _filter(chars: str) -> str:
        return "".join(c for c in chars if c not in ambiguous)

    if request.include_uppercase:
        categories.append(("uppercase", _filter(UPPERCASE)))
    if request.include_lowercase:
        categories.append(("lowercase", _filter(LOWERCASE)))
    if request.include_numbers:
        categories.append(("numbers", _filter(NUMBERS)))
    if request.include_special:
        categories.append(("special", _filter(SPECIAL)))

    for name, charset in categories:
        if not charset:
            raise ValueError(f"Character category '{name}' is empty after applying filters.")
    return categories


def exact_constrained_count(length: int, sizes: List[int]) -> int:
    """Count exact number of length-L strings containing >= 1 char from each disjoint category.

    Uses exact integer inclusion-exclusion:
        |S| = sum_{I subseteq [k]} (-1)^|I| * (N - sum_{i in I} |C_i|)^L
    """
    k = len(sizes)
    total_n = sum(sizes)
    valid_count = 0
    for mask in range(1 << k):
        excluded_size = 0
        bits_set = 0
        for i in range(k):
            if mask & (1 << i):
                excluded_size += sizes[i]
                bits_set += 1
        remaining = total_n - excluded_size
        term = remaining ** length if remaining > 0 else 0
        if bits_set % 2 == 1:
            valid_count -= term
        else:
            valid_count += term
    return valid_count


def _log2_int(n: int) -> float:
    """Numerically accurate log2 for arbitrarily large positive Python integers."""
    if n <= 0:
        return 0.0
    if n.bit_length() < 900:
        return math.log2(n)
    shift = n.bit_length() - 64
    return math.log2(n >> shift) + shift


def _sample_uniform_via_dp(
    length: int,
    categories: List[Tuple[str, str]],
    randbelow,
) -> List[str]:
    """Exact uniform sampler over constrained space S using DP suffix counts.

    Complexity: O(L * k * 2^k) where k <= 4. Every valid string in S has exact
    probability 1 / |S|, with zero wasted rejections even for extreme constraints.
    """
    k = len(categories)
    sizes = [len(cs) for _, cs in categories]
    full_mask = (1 << k) - 1

    # dp[pos][mask] = number of valid completions of length (length - pos) given seen bitmask
    dp: List[List[int]] = [[0] * (1 << k) for _ in range(length + 1)]
    dp[length][full_mask] = 1
    for pos in range(length - 1, -1, -1):
        for mask in range(1 << k):
            total = 0
            for cat_idx, sz in enumerate(sizes):
                total += sz * dp[pos + 1][mask | (1 << cat_idx)]
            dp[pos][mask] = total

    result: List[str] = []
    mask = 0
    for pos in range(length):
        total_ways = dp[pos][mask]
        pick = randbelow(total_ways)
        cumulative = 0
        chosen_cat = 0
        for cat_idx, sz in enumerate(sizes):
            ways = sz * dp[pos + 1][mask | (1 << cat_idx)]
            cumulative += ways
            if pick < cumulative:
                chosen_cat = cat_idx
                break
        charset = categories[chosen_cat][1]
        result.append(charset[randbelow(len(charset))])
        mask |= 1 << chosen_cat

    return result


def fisher_yates_shuffle(items: List[str], randbelow) -> List[str]:
    """In-place unbiased Fisher-Yates shuffle."""
    for i in range(len(items) - 1, 0, -1):
        j = randbelow(i + 1)
        items[i], items[j] = items[j], items[i]
    return items


def classify_entropy_strength(entropy_bits: float) -> Tuple[int, str]:
    """Map exact generation entropy bits to a 0-100 score and label."""
    if entropy_bits < 40:
        return max(10, int(entropy_bits * 0.7)), "Very Weak"
    if entropy_bits < 60:
        return int(30 + (entropy_bits - 40) * 1.0), "Weak"
    if entropy_bits < 80:
        return int(50 + (entropy_bits - 60) * 1.0), "Fair"
    if entropy_bits < 112:
        return int(70 + (entropy_bits - 80) * 0.625), "Strong"
    score = min(100, int(90 + (entropy_bits - 112) * 0.2))
    return score, "Very Strong"


def generate_password(request: PasswordGenerateRequest) -> PasswordGenerateResponse:
    """Generate a password with unbiased sampling and exact constrained entropy."""
    categories = build_category_alphabets(request)
    sizes = [len(cs) for _, cs in categories]
    alphabet = "".join(cs for _, cs in categories)
    alphabet_size = len(alphabet)
    length = request.length

    if length < len(categories):
        raise ValueError("Password length is smaller than the number of enabled categories.")

    valid_space_size = exact_constrained_count(length, sizes)
    total_space_size = alphabet_size ** length
    acceptance_prob = valid_space_size / total_space_size if total_space_size > 0 else 0.0

    unconstrained_entropy = length * math.log2(alphabet_size)
    exact_entropy = _log2_int(valid_space_size)
    constraint_penalty = max(0.0, unconstrained_entropy - exact_entropy)

    sampler, acquisitions = entropy_engine.make_sampler(request.mode)
    char_sets = [frozenset(cs) for _, cs in categories]

    if acceptance_prob >= 0.05:
        sampling_method = "rejection_uniform_with_fisher_yates"
        # Draw uniformly from A^L until all required categories are present
        chars: List[str] = []
        max_attempts = 200
        for _ in range(max_attempts):
            candidate = [alphabet[sampler.randbelow(alphabet_size)] for _ in range(length)]
            if all(any(ch in cset for ch in candidate) for cset in char_sets):
                chars = candidate
                break
        if not chars:
            # Extremely unlikely fallback to exact DP uniform sampler
            chars = _sample_uniform_via_dp(length, categories, sampler.randbelow)
            sampling_method = "exact_dp_uniform_with_fisher_yates"
    else:
        sampling_method = "exact_dp_uniform_with_fisher_yates"
        chars = _sample_uniform_via_dp(length, categories, sampler.randbelow)

    # Apply unbiased Fisher-Yates shuffle
    fisher_yates_shuffle(chars, sampler.randbelow)
    password = "".join(chars)

    counts: Dict[str, int] = {"uppercase": 0, "lowercase": 0, "numbers": 0, "special": 0}
    upper_set = set(UPPERCASE)
    lower_set = set(LOWERCASE)
    num_set = set(NUMBERS)
    for ch in password:
        if ch in upper_set:
            counts["uppercase"] += 1
        elif ch in lower_set:
            counts["lowercase"] += 1
        elif ch in num_set:
            counts["numbers"] += 1
        else:
            counts["special"] += 1

    # Aggregate metadata across any chunk refills
    first_acq = acquisitions[0]
    fallback_used = any(a.fallback_used for a in acquisitions)
    fallback_reason = next((a.fallback_reason for a in acquisitions if a.fallback_reason), None)

    score, label = classify_entropy_strength(exact_entropy)

    metadata = EntropyMetadata(
        requested_mode=request.mode,
        effective_source=first_acq.effective_source,
        source_type=first_acq.source_type,
        is_genuine_quantum=all(a.is_genuine_quantum for a in acquisitions),
        is_csprng_conditioned=all(a.is_csprng_conditioned for a in acquisitions),
        fallback_used=fallback_used,
        fallback_reason=fallback_reason,
        provider_name=first_acq.provider_name,
        bits_consumed=sampler.bits_consumed,
        bits_requested=sampler.bits_requested_from_source,
        rejection_count=sampler.rejection_count,
        sampling_method=sampling_method,
        quantum_circuit_qubits=first_acq.quantum_circuit_qubits,
        quantum_backend=first_acq.quantum_backend,
        disclaimer=first_acq.disclaimer,
    )

    return PasswordGenerateResponse(
        password=password,
        length=length,
        alphabet_size=alphabet_size,
        entropy_bits=round(exact_entropy, 2),
        unconstrained_entropy_bits=round(unconstrained_entropy, 2),
        constraint_penalty_bits=round(constraint_penalty, 4),
        strength_score=score,
        strength_label=label,
        character_distribution=CharacterDistribution(**counts),
        ambiguous_chars_excluded="".join(sorted(AMBIGUOUS_CHARS)) if request.exclude_ambiguous else "",
        entropy_metadata=metadata,
    )
