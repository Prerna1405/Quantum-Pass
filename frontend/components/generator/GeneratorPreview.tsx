"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Check, Copy, RefreshCw, Shield } from "lucide-react";
import { generatePasswordLocally } from "@/lib/crypto";
import type { PasswordGenerateResponse } from "@/types/api";
import { GlassCard } from "@/components/ui/GlassCard";
import { Badge } from "@/components/ui/Badge";
import { StrengthMeter } from "@/components/ui/StrengthMeter";

export function GeneratorPreview() {
  const [length, setLength] = useState(20);
  const [result, setResult] = useState<PasswordGenerateResponse | null>(null);
  const [copied, setCopied] = useState(false);

  const regenerate = useCallback((len: number) => {
    const res = generatePasswordLocally(
      {
        length: len,
        include_uppercase: true,
        include_lowercase: true,
        include_numbers: true,
        include_special: true,
        exclude_ambiguous: false,
        mode: "csprng",
      },
      "Live preview generated locally via browser Web Crypto CSPRNG."
    );
    setResult(res);
    setCopied(false);
  }, []);

  useEffect(() => {
    regenerate(length);
  }, [length, regenerate]);

  const handleCopy = async () => {
    if (!result) return;
    try {
      await navigator.clipboard.writeText(result.password);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <GlassCard className="p-6 sm:p-7 relative overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
        <div className="flex items-center gap-2">
          <Shield className="h-4 w-4 text-sky-400" />
          <span className="text-sm font-medium text-slate-200">Interactive Preview</span>
        </div>
        <Badge variant="emerald">Web Crypto CSPRNG</Badge>
      </div>

      <div className="rounded-xl border border-slate-700/70 bg-[#050816]/90 p-4 flex items-center gap-3">
        <code className="flex-1 font-mono text-sm sm:text-base text-slate-100 break-all select-all">
          {result ? result.password : "Initializing CSPRNG..."}
        </code>
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => regenerate(length)}
            className="rounded-lg border border-slate-700/80 p-2 text-slate-300 hover:text-white hover:bg-slate-800/80 transition-colors"
            aria-label="Regenerate preview password"
          >
            <RefreshCw className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={handleCopy}
            className="rounded-lg border border-sky-500/40 bg-sky-500/15 p-2 text-sky-300 hover:bg-sky-500/25 transition-colors"
            aria-label="Copy preview password"
          >
            {copied ? <Check className="h-4 w-4 text-emerald-400" /> : <Copy className="h-4 w-4" />}
          </button>
        </div>
      </div>

      <div className="mt-5 space-y-4">
        <div className="space-y-1.5">
          <div className="flex justify-between text-xs">
            <label htmlFor="preview-length" className="text-slate-400">
              Length
            </label>
            <span className="font-mono text-slate-200">{length} characters</span>
          </div>
          <input
            id="preview-length"
            type="range"
            min={12}
            max={64}
            value={length}
            onChange={(e) => setLength(Number(e.target.value))}
            className="qp-slider"
          />
        </div>

        {result && (
          <StrengthMeter
            score={result.strength_score}
            label={result.strength_label}
            entropyBits={result.entropy_bits}
          />
        )}

        <div className="flex items-center justify-between pt-2 border-t border-slate-800/80 text-xs">
          <span className="text-slate-500">Zero storage · Unbiased rejection sampling</span>
          <Link
            href="/generator"
            className="inline-flex items-center gap-1 text-sky-300 hover:text-sky-200 font-medium"
          >
            Full Generator <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    </GlassCard>
  );
}
