import type {
  CharacterDistribution,
  PasswordGenerateRequest,
  PasswordGenerateResponse,
} from "@/types/api";

export const UPPERCASE = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
export const LOWERCASE = "abcdefghijklmnopqrstuvwxyz";
export const NUMBERS = "0123456789";
export const SPECIAL = "!@#$%^&*()-_=+[]{}|;:,.<>?/~";
export const AMBIGUOUS_CHARS = new Set(["O", "0", "l", "1", "I", "|"]);

/**
 * Unbiased integer in [0, n) using the Web Crypto API (`crypto.getRandomValues`)
 * and rejection sampling to eliminate modulo bias. NEVER uses Math.random().
 */
export function secureRandBelow(n: number): { value: number; rejections: number; bits: number } {
  if (!Number.isInteger(n) || n <= 0) {
    throw new Error("Upper bound n must be a positive integer.");
  }
  if (n === 1) return { value: 0, rejections: 0, bits: 0 };

  const cryptoObj = globalThis.crypto;
  if (!cryptoObj || typeof cryptoObj.getRandomValues !== "function") {
    throw new Error("Web Crypto API is unavailable in this environment.");
  }

  const bitsNeeded = Math.ceil(Math.log2(n));
  const maxVal = 2 ** bitsNeeded;
  const buf = new Uint32Array(1);
  let rejections = 0;
  let bits = 0;

  // For n <= 2^32, draw masked values and reject >= n
  const mask = bitsNeeded >= 32 ? 0xffffffff : (1 << bitsNeeded) - 1;
  while (true) {
    cryptoObj.getRandomValues(buf);
    const candidate = (buf[0] & mask) >>> 0;
    bits += bitsNeeded;
    if (candidate < n && candidate < maxVal) {
      return { value: candidate, rejections, bits };
    }
    rejections += 1;
  }
}

export function fisherYatesSecureShuffle(chars: string[]): {
  result: string[];
  rejections: number;
  bits: number;
} {
  const arr = [...chars];
  let rejections = 0;
  let bits = 0;
  for (let i = arr.length - 1; i > 0; i--) {
    const draw = secureRandBelow(i + 1);
    rejections += draw.rejections;
    bits += draw.bits;
    const tmp = arr[i];
    arr[i] = arr[draw.value];
    arr[draw.value] = tmp;
  }
  return { result: arr, rejections, bits };
}

export function exactConstrainedCountBigInt(length: number, sizes: number[]): bigint {
  const k = sizes.length;
  const totalN = sizes.reduce((acc, s) => acc + s, 0);
  const L = BigInt(length);
  let valid = BigInt(0);

  for (let mask = 0; mask < 1 << k; mask++) {
    let excluded = 0;
    let bitsSet = 0;
    for (let i = 0; i < k; i++) {
      if (mask & (1 << i)) {
        excluded += sizes[i];
        bitsSet += 1;
      }
    }
    const remaining = BigInt(totalN - excluded);
    const term = remaining > BigInt(0) ? remaining ** L : BigInt(0);
    if (bitsSet % 2 === 1) {
      valid -= term;
    } else {
      valid += term;
    }
  }
  return valid;
}

function log2BigInt(n: bigint): number {
  if (n <= BigInt(0)) return 0;
  const str = n.toString(2);
  if (str.length <= 52) return Math.log2(Number(n));
  const top = parseInt(str.slice(0, 52), 2);
  return Math.log2(top) + (str.length - 52);
}

export function classifyEntropy(entropyBits: number): { score: number; label: string } {
  if (entropyBits < 40) {
    return { score: Math.max(10, Math.floor(entropyBits * 0.7)), label: "Very Weak" };
  }
  if (entropyBits < 60) {
    return { score: Math.floor(30 + (entropyBits - 40)), label: "Weak" };
  }
  if (entropyBits < 80) {
    return { score: Math.floor(50 + (entropyBits - 60)), label: "Fair" };
  }
  if (entropyBits < 112) {
    return { score: Math.floor(70 + (entropyBits - 80) * 0.625), label: "Strong" };
  }
  return {
    score: Math.min(100, Math.floor(90 + (entropyBits - 112) * 0.2)),
    label: "Very Strong",
  };
}

/**
 * Local fallback password generator using Web Crypto CSPRNG with unbiased rejection
 * sampling and exact constrained entropy calculation. Clearly reports fallback status.
 */
export function generatePasswordLocally(
  req: PasswordGenerateRequest,
  fallbackReason = "Backend API unreachable; generated locally using browser Web Crypto CSPRNG."
): PasswordGenerateResponse {
  const filter = (s: string) =>
    req.exclude_ambiguous ? s.split("").filter((c) => !AMBIGUOUS_CHARS.has(c)).join("") : s;

  const categories: Array<[string, string]> = [];
  if (req.include_uppercase) categories.push(["uppercase", filter(UPPERCASE)]);
  if (req.include_lowercase) categories.push(["lowercase", filter(LOWERCASE)]);
  if (req.include_numbers) categories.push(["numbers", filter(NUMBERS)]);
  if (req.include_special) categories.push(["special", filter(SPECIAL)]);

  if (categories.length === 0) {
    throw new Error("At least one character category must be enabled.");
  }
  if (req.length < categories.length) {
    throw new Error("Password length must be at least the number of enabled categories.");
  }

  const sizes = categories.map(([, cs]) => cs.length);
  const alphabet = categories.map(([, cs]) => cs).join("");
  const alphabetSize = alphabet.length;
  const charSets = categories.map(([, cs]) => new Set(cs.split("")));

  let totalRejections = 0;
  let totalBits = 0;
  let chosen: string[] = [];

  for (let attempt = 0; attempt < 200; attempt++) {
    const candidate: string[] = [];
    for (let i = 0; i < req.length; i++) {
      const draw = secureRandBelow(alphabetSize);
      totalRejections += draw.rejections;
      totalBits += draw.bits;
      candidate.push(alphabet[draw.value]);
    }
    if (charSets.every((set) => candidate.some((ch) => set.has(ch)))) {
      chosen = candidate;
      break;
    }
  }

  if (chosen.length === 0) {
    // Safety fallback: pick one per category, fill remainder, shuffle
    chosen = categories.map(([, cs]) => {
      const d = secureRandBelow(cs.length);
      totalRejections += d.rejections;
      totalBits += d.bits;
      return cs[d.value];
    });
    while (chosen.length < req.length) {
      const d = secureRandBelow(alphabetSize);
      totalRejections += d.rejections;
      totalBits += d.bits;
      chosen.push(alphabet[d.value]);
    }
  }

  const shuffled = fisherYatesSecureShuffle(chosen);
  totalRejections += shuffled.rejections;
  totalBits += shuffled.bits;
  const password = shuffled.result.join("");

  const dist: CharacterDistribution = {
    uppercase: 0,
    lowercase: 0,
    numbers: 0,
    special: 0,
  };
  for (const ch of password) {
    if (UPPERCASE.includes(ch)) dist.uppercase++;
    else if (LOWERCASE.includes(ch)) dist.lowercase++;
    else if (NUMBERS.includes(ch)) dist.numbers++;
    else dist.special++;
  }

  const unconstrained = req.length * Math.log2(alphabetSize);
  const exactSpace = exactConstrainedCountBigInt(req.length, sizes);
  const exactEntropy = log2BigInt(exactSpace);
  const penalty = Math.max(0, unconstrained - exactEntropy);
  const { score, label } = classifyEntropy(exactEntropy);

  return {
    password,
    length: req.length,
    alphabet_size: alphabetSize,
    entropy_bits: Number(exactEntropy.toFixed(2)),
    unconstrained_entropy_bits: Number(unconstrained.toFixed(2)),
    constraint_penalty_bits: Number(penalty.toFixed(4)),
    strength_score: score,
    strength_label: label,
    character_distribution: dist,
    ambiguous_chars_excluded: req.exclude_ambiguous
      ? Array.from(AMBIGUOUS_CHARS).sort().join("")
      : "",
    entropy_metadata: {
      requested_mode: req.mode,
      effective_source: "browser_web_crypto_csprng",
      source_type: "csprng",
      is_genuine_quantum: false,
      is_csprng_conditioned: true,
      fallback_used: true,
      fallback_reason: fallbackReason,
      provider_name: "Web Crypto API (Browser CSPRNG)",
      bits_consumed: totalBits,
      bits_requested: totalBits,
      rejection_count: totalRejections,
      sampling_method: "rejection_uniform_with_fisher_yates",
      quantum_circuit_qubits: null,
      quantum_backend: null,
      disclaimer:
        "Generated locally in your browser using crypto.getRandomValues() with unbiased rejection sampling.",
    },
  };
}
