import { describe, expect, it } from "vitest";
import {
  AMBIGUOUS_CHARS,
  exactConstrainedCountBigInt,
  generatePasswordLocally,
  secureRandBelow,
} from "@/lib/crypto";

describe("crypto / unbiased password generation", () => {
  it("generates passwords meeting requested length and all categories", () => {
    const res = generatePasswordLocally({
      length: 24,
      include_uppercase: true,
      include_lowercase: true,
      include_numbers: true,
      include_special: true,
      exclude_ambiguous: false,
      mode: "csprng",
    });

    expect(res.password).toHaveLength(24);
    expect(res.character_distribution.uppercase).toBeGreaterThan(0);
    expect(res.character_distribution.lowercase).toBeGreaterThan(0);
    expect(res.character_distribution.numbers).toBeGreaterThan(0);
    expect(res.character_distribution.special).toBeGreaterThan(0);
    expect(res.entropy_bits).toBeLessThanOrEqual(res.unconstrained_entropy_bits);
    expect(res.entropy_metadata.is_genuine_quantum).toBe(false);
  });

  it("excludes ambiguous characters when toggled", () => {
    const res = generatePasswordLocally({
      length: 64,
      include_uppercase: true,
      include_lowercase: true,
      include_numbers: true,
      include_special: true,
      exclude_ambiguous: true,
      mode: "csprng",
    });

    for (const ch of res.password) {
      expect(AMBIGUOUS_CHARS.has(ch)).toBe(false);
    }
  });

  it("rejects impossible configuration with zero categories", () => {
    expect(() =>
      generatePasswordLocally({
        length: 16,
        include_uppercase: false,
        include_lowercase: false,
        include_numbers: false,
        include_special: false,
        exclude_ambiguous: false,
        mode: "csprng",
      })
    ).toThrow(/At least one character category/);
  });

  it("computes exact constrained count via inclusion-exclusion", () => {
    expect(exactConstrainedCountBigInt(4, [2, 3])).toBe(BigInt(528));
  });

  it("secureRandBelow always returns integers inside [0, n)", () => {
    for (let i = 0; i < 50; i++) {
      const { value } = secureRandBelow(13);
      expect(Number.isInteger(value)).toBe(true);
      expect(value).toBeGreaterThanOrEqual(0);
      expect(value).toBeLessThan(13);
    }
  });
});
