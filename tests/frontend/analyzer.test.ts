import { describe, expect, it } from "vitest";
import { analyzePasswordLocally } from "@/lib/analyzer";
import { generatePasswordLocally } from "@/lib/crypto";

describe("local password analyzer", () => {
  it("flags common passwords and never echoes them in findings", () => {
    const res = analyzePasswordLocally("password123");
    expect(res.strength_score).toBeLessThan(30);
    expect(res.findings.some((f) => f.category === "common_password")).toBe(true);
    expect(JSON.stringify(res).toLowerCase()).not.toContain("password123");
  });

  it("detects sequences, keyboard walks, repetition, and year patterns", () => {
    const res = analyzePasswordLocally("aaa1234qwerty2026");
    const cats = new Set(res.findings.map((f) => f.category));
    expect(cats.has("repetition")).toBe(true);
    expect(cats.has("sequence")).toBe(true);
    expect(cats.has("keyboard_walk")).toBe(true);
    expect(cats.has("date_pattern")).toBe(true);
  });

  it("rates strong random generated passwords highly with honest caveats", () => {
    const gen = generatePasswordLocally({
      length: 28,
      include_uppercase: true,
      include_lowercase: true,
      include_numbers: true,
      include_special: true,
      exclude_ambiguous: false,
      mode: "csprng",
    });
    const res = analyzePasswordLocally(gen.password);
    expect(res.strength_score).toBeGreaterThanOrEqual(85);
    expect(res.warnings.some((w) => w.includes("Entropy estimates alone"))).toBe(true);
  });
});
