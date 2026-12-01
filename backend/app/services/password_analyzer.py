"""Local password security analyzer.

Performs pattern detection, diversity analysis, dictionary weakness checks, and
effective entropy estimation without storing, logging, or echoing the password.
"""

from __future__ import annotations

import math
import re
from typing import List, Set

from app.data.common_passwords import (
    COMMON_PASSWORDS,
    DICTIONARY_WORDS,
    KEYBOARD_ROWS,
    LEET_MAP,
)
from app.schemas.password import (
    DiversityBreakdown,
    PasswordAnalyzeResponse,
    PatternFinding,
)

_YEAR_PATTERN = re.compile(r"(19[5-9]\d|20[0-3]\d)")
_REPEATED_RUN_PATTERN = re.compile(r"(.)\1{2,}")
_REPEATED_CHUNK_PATTERN = re.compile(r"(.{2,4})\1{1,}")


def _normalize_leet(text: str) -> str:
    return "".join(LEET_MAP.get(ch, ch) for ch in text.lower())


def _has_ascii_sequence(text: str, min_len: int = 3) -> List[str]:
    lower = text.lower()
    found: List[str] = []
    if len(lower) < min_len:
        return found

    run_len = 1
    direction = 0
    for i in range(1, len(lower)):
        prev = ord(lower[i - 1])
        curr = ord(lower[i])
        both_alpha = lower[i - 1].isalpha() and lower[i].isalpha()
        both_digit = lower[i - 1].isdigit() and lower[i].isdigit()
        diff = curr - prev

        if (both_alpha or both_digit) and diff in (1, -1):
            if direction == diff:
                run_len += 1
            else:
                if run_len >= min_len:
                    found.append(lower[i - run_len : i])
                direction = diff
                run_len = 2
        else:
            if run_len >= min_len:
                found.append(lower[i - run_len : i])
            direction = 0
            run_len = 1

    if run_len >= min_len:
        found.append(lower[len(lower) - run_len :])
    return found


def _has_keyboard_walk(text: str, min_len: int = 4) -> bool:
    lower = text.lower()
    for row in KEYBOARD_ROWS:
        rev_row = row[::-1]
        for i in range(len(row) - min_len + 1):
            seq = row[i : i + min_len]
            if seq in lower:
                return True
        for i in range(len(rev_row) - min_len + 1):
            seq = rev_row[i : i + min_len]
            if seq in lower:
                return True
    return False


def analyze_password(password: str) -> PasswordAnalyzeResponse:
    """Analyze a supplied password without ever including the password in output text."""
    length = len(password)
    upper = sum(1 for c in password if c.isupper())
    lower = sum(1 for c in password if c.islower())
    digits = sum(1 for c in password if c.isdigit())
    special = sum(1 for c in password if not c.isalnum() and 32 <= ord(c) <= 126)
    other = length - (upper + lower + digits + special)
    unique_chars = len(set(password))
    unique_ratio = unique_chars / length if length > 0 else 0.0

    charset_size = 0
    if upper > 0:
        charset_size += 26
    if lower > 0:
        charset_size += 26
    if digits > 0:
        charset_size += 10
    if special > 0:
        charset_size += 32
    if other > 0:
        charset_size += 32
    charset_size = max(charset_size, 1)

    naive_entropy = length * math.log2(charset_size) if length > 0 else 0.0
    effective_entropy = naive_entropy

    findings: List[PatternFinding] = []
    recommendations: List[str] = []
    warnings: List[str] = []
    penalty = 0.0

    pw_lower = password.lower()
    pw_leet = _normalize_leet(password)

    # Length checks
    if length < 8:
        penalty += 40
        effective_entropy *= 0.45
        findings.append(PatternFinding(
            category="length",
            severity="critical",
            message="Password is critically short (under 8 characters).",
        ))
        recommendations.append("Use at least 16 characters; longer passwords resist brute force dramatically better.")
    elif length < 12:
        penalty += 20
        effective_entropy *= 0.72
        findings.append(PatternFinding(
            category="length",
            severity="high",
            message="Password is shorter than the recommended 12-character minimum.",
        ))
        recommendations.append("Increase password length to 16–24+ characters for stronger protection.")
    elif length < 16:
        recommendations.append("Consider extending length to 16+ characters for long-term resilience.")

    # Diversity checks
    categories_used = sum(1 for c in (upper, lower, digits, special) if c > 0)
    if categories_used <= 1:
        penalty += 22
        effective_entropy *= 0.7
        findings.append(PatternFinding(
            category="diversity",
            severity="high",
            message="Only one character category is used.",
        ))
        recommendations.append("Combine uppercase, lowercase, numbers, and special symbols.")
    elif categories_used == 2:
        penalty += 10
        effective_entropy *= 0.88
        findings.append(PatternFinding(
            category="diversity",
            severity="medium",
            message="Only two character categories are used.",
        ))
        recommendations.append("Add additional character types to expand the search space.")

    # Low uniqueness
    if length >= 8 and unique_ratio < 0.5:
        penalty += 18
        effective_entropy *= 0.65
        findings.append(PatternFinding(
            category="repetition",
            severity="high",
            message="Low character uniqueness indicates significant repetition.",
            detail=f"{unique_chars} unique characters out of {length}.",
        ))
        recommendations.append("Avoid repeating characters; generate uniformly random passwords instead.")

    # Repeated runs (e.g. aaa, 1111)
    if _REPEATED_RUN_PATTERN.search(password):
        penalty += 12
        effective_entropy -= 10
        findings.append(PatternFinding(
            category="repetition",
            severity="medium",
            message="Contains 3 or more identical consecutive characters.",
        ))
        recommendations.append("Eliminate repeated character runs.")

    # Repeated short chunks (e.g. abab, 123123)
    if _REPEATED_CHUNK_PATTERN.search(password):
        penalty += 10
        effective_entropy -= 8
        findings.append(PatternFinding(
            category="repetition",
            severity="medium",
            message="Contains a repeated short character pattern.",
        ))

    # Sequential runs (abc, 1234, cba)
    seqs = _has_ascii_sequence(password, min_len=3)
    if seqs:
        penalty += 16
        effective_entropy -= 12 * min(len(seqs), 2)
        findings.append(PatternFinding(
            category="sequence",
            severity="high",
            message="Contains sequential alphabetical or numeric characters.",
            detail=f"{len(seqs)} sequential run(s) detected (values redacted for privacy).",
        ))
        recommendations.append("Remove predictable sequences such as ascending/descending letters or digits.")

    # Keyboard walks
    if _has_keyboard_walk(password, min_len=4):
        penalty += 18
        effective_entropy -= 16
        findings.append(PatternFinding(
            category="keyboard_walk",
            severity="high",
            message="Contains a predictable keyboard adjacency pattern.",
        ))
        recommendations.append("Avoid keyboard row walks (e.g., adjacent horizontal keys).")

    # Exact common password match (including leetspeak normalized)
    if pw_lower in COMMON_PASSWORDS or pw_leet in COMMON_PASSWORDS:
        penalty += 60
        effective_entropy = min(effective_entropy, 12.0)
        findings.append(PatternFinding(
            category="common_password",
            severity="critical",
            message="Matches a widely known common password (or simple substitution variant).",
        ))
        warnings.append("Common passwords are tried first in automated credential-stuffing and cracking attacks.")
        recommendations.append("Replace immediately with a randomly generated password.")
    else:
        # Dictionary substring check
        matched_words: Set[str] = set()
        for word in DICTIONARY_WORDS:
            if len(word) >= 4 and (word in pw_lower or word in pw_leet):
                matched_words.add(word)
        if matched_words:
            longest_len = max(len(w) for w in matched_words)
            if longest_len >= 6 or len(matched_words) >= 2:
                penalty += 22
                effective_entropy -= min(28, longest_len * 3.0)
                sev = "high"
            else:
                penalty += 12
                effective_entropy -= 12
                sev = "medium"
            findings.append(PatternFinding(
                category="dictionary",
                severity=sev,
                message="Contains common dictionary word(s) or predictable substitution patterns.",
                detail=f"{len(matched_words)} dictionary term(s) detected (redacted for privacy).",
            ))
            recommendations.append("Avoid dictionary words and predictable character substitutions.")

    # Year / date-like pattern
    if _YEAR_PATTERN.search(password):
        penalty += 8
        effective_entropy -= 6
        findings.append(PatternFinding(
            category="date_pattern",
            severity="low",
            message="Contains a 4-digit year-like numeric pattern.",
        ))
        recommendations.append("Avoid including years, birthdays, or dates.")

    effective_entropy = max(0.0, effective_entropy)

    # Base score derived from effective entropy, adjusted by structural penalties
    if effective_entropy >= 112:
        base_score = 96.0
    elif effective_entropy >= 80:
        base_score = 76.0 + (effective_entropy - 80) * 0.625
    elif effective_entropy >= 60:
        base_score = 54.0 + (effective_entropy - 60) * 1.1
    elif effective_entropy >= 40:
        base_score = 32.0 + (effective_entropy - 40) * 1.1
    else:
        base_score = effective_entropy * 0.8

    score = int(max(0, min(100, round(base_score - penalty * 0.45))))

    if score < 25:
        label = "Very Weak"
    elif score < 45:
        label = "Weak"
    elif score < 68:
        label = "Fair"
    elif score < 86:
        label = "Strong"
    else:
        label = "Very Strong"

    warnings.append(
        "Entropy estimates alone do not prove a password is safe—reuse, phishing, "
        "malware, and breached wordlists remain critical risks."
    )
    if not recommendations:
        recommendations.append(
            "Use a unique password per account and store it in a reputable encrypted password manager."
        )

    return PasswordAnalyzeResponse(
        length=length,
        strength_score=score,
        strength_label=label,
        estimated_entropy_bits=round(naive_entropy, 2),
        effective_entropy_bits=round(effective_entropy, 2),
        charset_size=charset_size,
        diversity=DiversityBreakdown(
            uppercase=upper,
            lowercase=lower,
            numbers=digits,
            special=special,
            other=other,
            unique_chars=unique_chars,
            unique_ratio=round(unique_ratio, 4),
        ),
        findings=findings,
        recommendations=list(dict.fromkeys(recommendations)),
        warnings=warnings,
        analyzed_locally_preferred=True,
        disclaimer=(
            "This password was analyzed in memory only and was NOT logged, stored, or echoed. "
            "For maximum privacy, prefer the default browser-local analysis mode."
        ),
    )
