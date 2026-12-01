"use client";

import { useMemo, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  Server,
  ShieldAlert,
  Trash2,
} from "lucide-react";
import { analyzePasswordLocally } from "@/lib/analyzer";
import { analyzePasswordApi } from "@/lib/api";
import type { PasswordAnalyzeResponse, PatternFinding } from "@/types/api";
import { GlassCard } from "@/components/ui/GlassCard";
import { Badge } from "@/components/ui/Badge";
import { StrengthMeter } from "@/components/ui/StrengthMeter";
import { CharDistributionChart } from "@/components/visuals/EntropyChart";

function severityBadge(severity: PatternFinding["severity"]) {
  if (severity === "critical") return <Badge variant="rose">Critical</Badge>;
  if (severity === "high") return <Badge variant="rose">High</Badge>;
  if (severity === "medium") return <Badge variant="amber">Medium</Badge>;
  return <Badge variant="blue">Low</Badge>;
}

export function PasswordAnalyzer() {
  const [password, setPassword] = useState("");
  const [visible, setVisible] = useState(false);
  const [apiResult, setApiResult] = useState<PasswordAnalyzeResponse | null>(null);
  const [apiError, setApiError] = useState<string | null>(null);
  const [apiLoading, setApiLoading] = useState(false);

  // Instant, privacy-first local analysis inside the browser
  const localResult = useMemo(() => {
    if (!password) return null;
    return analyzePasswordLocally(password);
  }, [password]);

  const activeResult = apiResult ?? localResult;

  const handleClear = () => {
    setPassword("");
    setVisible(false);
    setApiResult(null);
    setApiError(null);
  };

  const handleVerifyWithApi = async () => {
    if (!password) return;
    setApiLoading(true);
    setApiError(null);
    try {
      const res = await analyzePasswordApi(password);
      setApiResult(res);
    } catch (err) {
      setApiError(
        err instanceof Error
          ? err.message
          : "Backend API unreachable. Local browser analysis remains active."
      );
      setApiResult(null);
    } finally {
      setApiLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Input Card */}
      <GlassCard className="p-6 sm:p-7 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm font-medium text-slate-200">
            <Lock className="h-4 w-4 text-emerald-400" />
            Enter Password to Inspect
          </div>
          <Badge variant={apiResult ? "blue" : "emerald"}>
            {apiResult ? "Verified via Local API (No Logs)" : "100% Browser-Local Analysis"}
          </Badge>
        </div>

        <div className="relative flex items-center">
          <input
            type={visible ? "text" : "password"}
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
              if (apiResult) setApiResult(null);
              if (apiError) setApiError(null);
            }}
            placeholder="Type or paste a password to analyze locally…"
            autoComplete="new-password"
            spellCheck={false}
            className="w-full rounded-xl border border-slate-700/80 bg-[#050816] pl-4 pr-24 py-3.5 font-mono text-sm sm:text-base text-slate-100 placeholder:text-slate-500 focus:border-sky-400/60 focus:outline-none focus:ring-2 focus:ring-sky-500/20"
            aria-label="Password to analyze"
          />
          <div className="absolute right-2 flex items-center gap-1">
            <button
              type="button"
              onClick={() => setVisible((v) => !v)}
              className="rounded-lg p-2 text-slate-400 hover:text-slate-100 hover:bg-slate-800/70"
              aria-label={visible ? "Hide password" : "Show password"}
            >
              {visible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={handleClear}
              disabled={!password}
              className="rounded-lg p-2 text-slate-400 hover:text-rose-300 hover:bg-slate-800/70 disabled:opacity-40"
              aria-label="Clear password and analysis state"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-slate-400">
          <span>
            Never stored, logged, or transmitted automatically. Clear state anytime with the trash icon.
          </span>
          <button
            type="button"
            disabled={!password || apiLoading}
            onClick={() => void handleVerifyWithApi()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-500/35 bg-indigo-500/10 px-3 py-1.5 text-xs font-medium text-indigo-200 hover:bg-indigo-500/20 disabled:opacity-40 transition-colors"
          >
            <Server className="h-3.5 w-3.5" />
            {apiLoading ? "Checking…" : "Cross-Check via Backend API"}
          </button>
        </div>

        {apiError && (
          <p className="text-xs text-amber-300 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2">
            {apiError}
          </p>
        )}
      </GlassCard>

      {/* Results */}
      {activeResult ? (
        <div className="space-y-6">
          <GlassCard className="p-6 space-y-5">
            <StrengthMeter
              score={activeResult.strength_score}
              label={activeResult.strength_label}
              entropyBits={activeResult.effective_entropy_bits}
            />

            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs">
              <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-3">
                <p className="text-slate-400">Naive Entropy</p>
                <p className="text-lg font-mono font-semibold text-slate-200 mt-1">
                  {activeResult.estimated_entropy_bits.toFixed(1)} b
                </p>
              </div>
              <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-3">
                <p className="text-slate-400">Effective Entropy</p>
                <p className="text-lg font-mono font-semibold text-sky-300 mt-1">
                  {activeResult.effective_entropy_bits.toFixed(1)} b
                </p>
              </div>
              <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-3">
                <p className="text-slate-400">Length / Pool</p>
                <p className="text-lg font-mono font-semibold text-indigo-300 mt-1">
                  {activeResult.length} / {activeResult.charset_size}
                </p>
              </div>
              <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-3">
                <p className="text-slate-400">Unique Characters</p>
                <p className="text-lg font-mono font-semibold text-purple-300 mt-1">
                  {activeResult.diversity.unique_chars} ({Math.round(activeResult.diversity.unique_ratio * 100)}%)
                </p>
              </div>
            </div>
          </GlassCard>

          <div className="grid gap-6 lg:grid-cols-12">
            {/* Findings */}
            <GlassCard className="p-6 lg:col-span-7 space-y-4">
              <h2 className="text-base font-semibold text-slate-100">Pattern & Weakness Findings</h2>
              {activeResult.findings.length === 0 ? (
                <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 flex items-center gap-3 text-sm text-emerald-200">
                  <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-400" />
                  <span>
                    No common passwords, keyboard walks, sequences, or repetition patterns detected.
                  </span>
                </div>
              ) : (
                <ul className="space-y-3">
                  {activeResult.findings.map((finding, idx) => (
                    <li
                      key={`${finding.category}-${idx}`}
                      className="rounded-xl border border-slate-800 bg-slate-900/50 p-3.5 space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-medium text-slate-100">
                          {finding.message}
                        </span>
                        {severityBadge(finding.severity)}
                      </div>
                      {finding.detail && (
                        <p className="text-xs text-slate-400">{finding.detail}</p>
                      )}
                    </li>
                  ))}
                </ul>
              )}

              <div className="pt-3 border-t border-slate-800/80 space-y-2">
                <h3 className="text-sm font-semibold text-slate-200">Actionable Recommendations</h3>
                <ul className="space-y-1.5 text-xs text-slate-300 list-disc pl-5">
                  {activeResult.recommendations.map((rec, i) => (
                    <li key={i}>{rec}</li>
                  ))}
                </ul>
              </div>
            </GlassCard>

            {/* Diversity chart & disclaimers */}
            <div className="lg:col-span-5 space-y-6">
              <GlassCard className="p-6">
                <h2 className="text-base font-semibold text-slate-100 mb-3">Character Diversity</h2>
                <CharDistributionChart
                  distribution={{
                    uppercase: activeResult.diversity.uppercase,
                    lowercase: activeResult.diversity.lowercase,
                    numbers: activeResult.diversity.numbers,
                    special: activeResult.diversity.special,
                  }}
                />
              </GlassCard>

              <GlassCard className="p-5 space-y-3 border-amber-500/25">
                <div className="flex items-center gap-2 text-sm font-semibold text-amber-300">
                  <ShieldAlert className="h-4 w-4" />
                  Important Security Context
                </div>
                {activeResult.warnings.map((w, idx) => (
                  <p key={idx} className="text-xs text-slate-300 leading-relaxed flex gap-2">
                    <AlertTriangle className="h-3.5 w-3.5 shrink-0 mt-0.5 text-amber-400" />
                    <span>{w}</span>
                  </p>
                ))}
                <p className="text-[11px] text-slate-500 pt-2 border-t border-slate-800">
                  {activeResult.disclaimer}
                </p>
              </GlassCard>
            </div>
          </div>
        </div>
      ) : (
        <GlassCard className="p-10 text-center space-y-2">
          <p className="text-sm font-medium text-slate-300">
            Start typing above to inspect password entropy, patterns, and dictionary weaknesses.
          </p>
          <p className="text-xs text-slate-500">
            Analysis executes instantly in your browser memory using a local wordlist—zero network requests by default.
          </p>
        </GlassCard>
      )}
    </div>
  );
}
