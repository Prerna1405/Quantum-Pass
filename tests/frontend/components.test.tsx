import React from "react";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { StrengthMeter } from "@/components/ui/StrengthMeter";
import { PasswordAnalyzer } from "@/components/analyzer/PasswordAnalyzer";

describe("UI components", () => {
  it("renders StrengthMeter progressbar with accurate aria attributes", () => {
    render(<StrengthMeter score={84} label="Strong" entropyBits={102.4} />);
    const bar = screen.getByRole("progressbar");
    expect(bar).toHaveAttribute("aria-valuenow", "84");
    expect(screen.getByText("102.4 bits")).toBeInTheDocument();
  });

  it("renders PasswordAnalyzer with privacy-first local badge by default", () => {
    render(<PasswordAnalyzer />);
    expect(screen.getByText(/100% Browser-Local Analysis/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Password to analyze/i)).toBeInTheDocument();
  });
});
