import type { PasswordAnalyzeResponse, PatternFinding } from "@/types/api";
import { COMMON_PASSWORDS, DICTIONARY_WORDS, KEYBOARD_ROWS, LEET_MAP } from "./wordlist";

const YEAR_PATTERN = /(19[5-9]\d|20[0-3]\d)/;
const REPEATED_RUN = /(.)\1{2,}/;
const REPEATED_CHUNK = /(.{2,4})\1{1,}/;

function normalizeLeet(text: string): string {
  return text
    .toLowerCase()
    .split("")
    .map((ch) => LEET_MAP[ch] ?? ch)
    .join("");
}

function findAsciiSequences(text: string, minLen = 3): number {
  const lower = text.toLowerCase();
  if (lower.length < minLen) return 0;
  let count = 0;
  let runLen = 1;
  let direction = 0;

  for (let i = 1; i < lower.length; i++) {
    const prev = lower.charCodeAt(i - 1);
    const curr = lower.charCodeAt(i);
    const isAlpha = (c: number) => c >= 97 && c <= 122;
    const isDigit = (c: number) => c >= 48 && c <= 57;
    const sameClass =
      (isAlpha(prev) && isAlpha(curr)) || (isDigit(prev) && isDigit(curr));
    const diff = curr - prev;

    if (sameClass && (diff === 1 || diff === -1)) {
      if (direction === diff) {
        runLen++;
      } else {
        if (runLen >= minLen) count++;
        direction = diff;
        runLen = 2;
      }
    } else {
      if (runLen >= minLen) count++;
      direction = 0;
      runLen = 1;
    }
  }
  if (runLen >= minLen) count++;
  return count;
}

function hasKeyboardWalk(text: string, minLen = 4): boolean {
  const lower = text.toLowerCase();
  for (const row of KEYBOARD_ROWS) {
    const rev = row.split("").reverse().join("");
    for (let i = 0; i <= row.length - minLen; i++) {
      if (lower.includes(row.slice(i, i + minLen))) return true;
      if (lower.includes(rev.slice(i, i + minLen))) return true;
    }
  }
  return false;
}

/**
 * Privacy-first local password analyzer running entirely inside the browser.
 * Never transmits, logs, stores, or echoes the password string.
 */
export function analyzePasswordLocally(password: string): PasswordAnalyzeResponse {
  const length = password.length;
  let upper = 0;
  let lower = 0;
  let digits = 0;
  let special = 0;

  for (const ch of password) {
    const code = ch.charCodeAt(0);
    if (code >= 65 && code <= 90) upper++;
    else if (code >= 97 && code <= 122) lower++;
    else if (code >= 48 && code <= 57) digits++;
    else if (code >= 32 && code <= 126) special++;
  }
  const other = length - (upper + lower + digits + special);
  const uniqueChars = new Set(password.split("")).size;
  const uniqueRatio = length > 0 ? uniqueChars / length : 0;

  let charsetSize = 0;
  if (upper > 0) charsetSize += 26;
  if (lower > 0) charsetSize += 26;
  if (digits > 0) charsetSize += 10;
  if (special > 0) charsetSize += 32;
  if (other > 0) charsetSize += 32;
  charsetSize = Math.max(charsetSize, 1);

  const naiveEntropy = length > 0 ? length * Math.log2(charsetSize) : 0;
  let effectiveEntropy = naiveEntropy;

  const findings: PatternFinding[] = [];
  const recommendations: string[] = [];
  const warnings: string[] = [];
  let penalty = 0;

  const pwLower = password.toLowerCase();
  const pwLeet = normalizeLeet(password);

  if (length < 8) {
    penalty += 40;
    effectiveEntropy *= 0.45;
    findings.push({
      category: "length",
      severity: "critical",
      message: "Password is critically short (under 8 characters).",
    });
    recommendations.push(
      "Use at least 16 characters; longer passwords resist brute force dramatically better."
    );
  } else if (length < 12) {
    penalty += 20;
    effectiveEntropy *= 0.72;
    findings.push({
      category: "length",
      severity: "high",
      message: "Password is shorter than the recommended 12-character minimum.",
    });
    recommendations.push("Increase password length to 16–24+ characters for stronger protection.");
  } else if (length < 16) {
    recommendations.push("Consider extending length to 16+ characters for long-term resilience.");
  }

  const categoriesUsed = [upper, lower, digits, special].filter((c) => c > 0).length;
  if (categoriesUsed <= 1) {
    penalty += 22;
    effectiveEntropy *= 0.7;
    findings.push({
      category: "diversity",
      severity: "high",
      message: "Only one character category is used.",
    });
    recommendations.push("Combine uppercase, lowercase, numbers, and special symbols.");
  } else if (categoriesUsed === 2) {
    penalty += 10;
    effectiveEntropy *= 0.88;
    findings.push({
      category: "diversity",
      severity: "medium",
      message: "Only two character categories are used.",
    });
    recommendations.push("Add additional character types to expand the search space.");
  }

  if (length >= 8 && uniqueRatio < 0.5) {
    penalty += 18;
    effectiveEntropy *= 0.65;
    findings.push({
      category: "repetition",
      severity: "high",
      message: "Low character uniqueness indicates significant repetition.",
      detail: `${uniqueChars} unique characters out of ${length}.`,
    });
    recommendations.push("Avoid repeating characters; generate uniformly random passwords instead.");
  }

  if (REPEATED_RUN.test(password)) {
    penalty += 12;
    effectiveEntropy -= 10;
    findings.push({
      category: "repetition",
      severity: "medium",
      message: "Contains 3 or more identical consecutive characters.",
    });
    recommendations.push("Eliminate repeated character runs.");
  }

  if (REPEATED_CHUNK.test(password)) {
    penalty += 10;
    effectiveEntropy -= 8;
    findings.push({
      category: "repetition",
      severity: "medium",
      message: "Contains a repeated short character pattern.",
    });
  }

  const seqCount = findAsciiSequences(password, 3);
  if (seqCount > 0) {
    penalty += 16;
    effectiveEntropy -= 12 * Math.min(seqCount, 2);
    findings.push({
      category: "sequence",
      severity: "high",
      message: "Contains sequential alphabetical or numeric characters.",
      detail: `${seqCount} sequential run(s) detected (values redacted for privacy).`,
    });
    recommendations.push(
      "Remove predictable sequences such as ascending/descending letters or digits."
    );
  }

  if (hasKeyboardWalk(password, 4)) {
    penalty += 18;
    effectiveEntropy -= 16;
    findings.push({
      category: "keyboard_walk",
      severity: "high",
      message: "Contains a predictable keyboard adjacency pattern.",
    });
    recommendations.push("Avoid keyboard row walks (e.g., adjacent horizontal keys).");
  }

  if (COMMON_PASSWORDS.has(pwLower) || COMMON_PASSWORDS.has(pwLeet)) {
    penalty += 60;
    effectiveEntropy = Math.min(effectiveEntropy, 12);
    findings.push({
      category: "common_password",
      severity: "critical",
      message: "Matches a widely known common password (or simple substitution variant).",
    });
    warnings.push(
      "Common passwords are tried first in automated credential-stuffing and cracking attacks."
    );
    recommendations.push("Replace immediately with a randomly generated password.");
  } else {
    const matched = DICTIONARY_WORDS.filter(
      (word) => word.length >= 4 && (pwLower.includes(word) || pwLeet.includes(word))
    );
    if (matched.length > 0) {
      const longestLen = Math.max(...matched.map((w) => w.length));
      const severe = longestLen >= 6 || matched.length >= 2;
      penalty += severe ? 22 : 12;
      effectiveEntropy -= severe ? Math.min(28, longestLen * 3) : 12;
      findings.push({
        category: "dictionary",
        severity: severe ? "high" : "medium",
        message: "Contains common dictionary word(s) or predictable substitution patterns.",
        detail: `${matched.length} dictionary term(s) detected (redacted for privacy).`,
      });
      recommendations.push("Avoid dictionary words and predictable character substitutions.");
    }
  }

  if (YEAR_PATTERN.test(password)) {
    penalty += 8;
    effectiveEntropy -= 6;
    findings.push({
      category: "date_pattern",
      severity: "low",
      message: "Contains a 4-digit year-like numeric pattern.",
    });
    recommendations.push("Avoid including years, birthdays, or dates.");
  }

  effectiveEntropy = Math.max(0, effectiveEntropy);

  let baseScore: number;
  if (effectiveEntropy >= 112) baseScore = 96;
  else if (effectiveEntropy >= 80) baseScore = 76 + (effectiveEntropy - 80) * 0.625;
  else if (effectiveEntropy >= 60) baseScore = 54 + (effectiveEntropy - 60) * 1.1;
  else if (effectiveEntropy >= 40) baseScore = 32 + (effectiveEntropy - 40) * 1.1;
  else baseScore = effectiveEntropy * 0.8;

  const score = Math.max(0, Math.min(100, Math.round(baseScore - penalty * 0.45)));
  const label =
    score < 25
      ? "Very Weak"
      : score < 45
      ? "Weak"
      : score < 68
      ? "Fair"
      : score < 86
      ? "Strong"
      : "Very Strong";

  warnings.push(
    "Entropy estimates alone do not prove a password is safe—reuse, phishing, malware, and breached wordlists remain critical risks."
  );
  if (recommendations.length === 0) {
    recommendations.push(
      "Use a unique password per account and store it in a reputable encrypted password manager."
    );
  }

  return {
    length,
    strength_score: score,
    strength_label: label,
    estimated_entropy_bits: Number(naiveEntropy.toFixed(2)),
    effective_entropy_bits: Number(effectiveEntropy.toFixed(2)),
    charset_size: charsetSize,
    diversity: {
      uppercase: upper,
      lowercase: lower,
      numbers: digits,
      special,
      other,
      unique_chars: uniqueChars,
      unique_ratio: Number(uniqueRatio.toFixed(4)),
    },
    findings,
    recommendations: Array.from(new Set(recommendations)),
    warnings,
    analyzed_locally_preferred: true,
    disclaimer:
      "Analyzed 100% locally inside your browser. This password never left your device and was not logged or stored.",
  };
}
