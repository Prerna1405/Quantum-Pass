"use client";

import { useCallback, useEffect, useState } from "react";
import {
  AlertTriangle,
  Atom,
  Check,
  Copy,
  EyeOff,
  History,
  Info,
  Lock,
  RefreshCw,
  Server,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import { generatePasswordApi } from "@/lib/api";
import { generatePasswordLocally } from "@/lib/crypto";
import { useQuantumStatus } from "@/hooks/useQuantumStatus";
import type {
  GenerationMode,
  PasswordGenerateRequest,
  PasswordGenerateResponse,
} from "@/types/api";
import { GlassCard } from "@/components/ui/GlassCard";
import { Badge } from "@/components/ui/Badge";
import { StrengthMeter } from "@/components/ui/StrengthMeter";
import { CharDistributionChart } from "@/components/visuals/EntropyChart";

interface HistoryEntry {
  id: number;
  password: string;
  entropy: number;
  length: number;
  source: string;
  timestamp: string;
}

const MODE_OPTIONS: Array<{
  id: GenerationMode;
  title: string;
  subtitle: string;
  badge: string;
  badgeVariant: "emerald" | "amber" | "purple";
}> = [
  {
    id: "csprng",
    title: "CSPRNG (Default)",
    subtitle: "Operating system entropy via Python secrets module.",
    badge: "Production Secure",
    badgeVariant: "emerald",
  },
  {
    id: "quantum_inspired",
    title: "Quantum-Inspired Simulation",
    subtitle: "Qiskit Hadamard superposition simulation XOR-conditioned with CSPRNG.",
    badge: "Simulated",
    badgeVariant: "amber",
  },
  {
    id: "genuine_qrng",
    title: "Genuine QRNG Provider",
    subtitle: "External quantum hardware API (only when configured in backend .env).",
    badge: "Provider Required",
    badgeVariant: "purple",
  },
];

export function PasswordGenerator() {
  const { status: quantumStatus } = useQuantumStatus();

  const [length, setLength] = useState(20);
  const [includeUpper, setIncludeUpper] = useState(true);
  const [includeLower, setIncludeLower] = useState(true);
  const [includeNumbers, setIncludeNumbers] = useState(true);
  const [includeSpecial, setIncludeSpecial] = useState(true);
  const [excludeAmbiguous, setExcludeAmbiguous] = useState(false);
  const [mode, setMode] = useState<GenerationMode>("csprng");

  // Password history is STRICTLY OFF by default and in-memory only
  const [historyEnabled, setHistoryEnabled] = useState(false);
  const [history, setHistory] = useState<HistoryEntry[]>([]);

  const [result, setResult] = useState<PasswordGenerateResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [apiConnected, setApiConnected] = useState<boolean | null>(null);

  const genuineQrngReady = Boolean(
    quantumStatus?.genuine_qrng_configured && quantumStatus?.genuine_qrng_available
  );

  const enabledCount = [includeUpper, includeLower, includeNumbers, includeSpecial].filter(
    Boolean
  ).length;

  const generate = useCallback(async () => {
    setError(null);
    setCopied(false);

    if (enabledCount === 0) {
      setError("Select at least one character category.");
      return;
    }

    const payload: PasswordGenerateRequest = {
      length,
      include_uppercase: includeUpper,
      include_lowercase: includeLower,
      include_numbers: includeNumbers,
      include_special: includeSpecial,
      exclude_ambiguous: excludeAmbiguous,
      mode,
    };

    setLoading(true);
    let generated: PasswordGenerateResponse;
    try {
      generated = await generatePasswordApi(payload);
      setApiConnected(true);
    } catch {
      // Explicit transparent fallback to local browser Web Crypto CSPRNG
      setApiConnected(false);
      generated = generatePasswordLocally(payload);
    } finally {
      setLoading(false);
    }

    setResult(generated);
    if (historyEnabled) {
      setHistory((prev) => [
        {
          id: Date.now(),
          password: generated.password,
          entropy: generated.entropy_bits,
          length: generated.length,
          source: generated.entropy_metadata.effective_source,
          timestamp: new Date().toLocaleTimeString(),
        },
        ...prev.slice(0, 9),
      ]);
    }
  }, [
    length,
    includeUpper,
    includeLower,
    includeNumbers,
    includeSpecial,
    excludeAmbiguous,
    mode,
    enabledCount,
    historyEnabled,
  ]);

  useEffect(() => {
    void generate();
    // Only run once on initial mount; explicit button/control changes regenerate cleanly
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleToggleHistory = (next: boolean) => {
    setHistoryEnabled(next);
    if (!next) {
      setHistory([]);
    }
  };

  const handleCopy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setError("Clipboard access was blocked by the browser.");
    }
  };

  return (
    <div className="space-y-6">
      {/* Main Generated Password Output */}
      <GlassCard className="p-6 sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-2 text-sm text-slate-300 font-medium">
            <Lock className="h-4 w-4 text-sky-400" />
            Generated Output
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {apiConnected === true && (
              <Badge variant="emerald">
                <Server className="h-3 w-3" /> FastAPI Connected
              </Badge>
            )}
            {apiConnected === false && (
              <Badge variant="amber">
                <AlertTriangle className="h-3 w-3" /> Local Web Crypto Fallback
              </Badge>
            )}
            {result?.entropy_metadata.is_genuine_quantum ? (
              <Badge variant="purple">
                <Atom className="h-3 w-3" /> Genuine QRNG
              </Badge>
            ) : result?.entropy_metadata.source_type === "quantum_simulation" ? (
              <Badge variant="amber">
                <Atom className="h-3 w-3" /> Qiskit Simulation + CSPRNG
              </Badge>
            ) : (
              <Badge variant="blue">
                <ShieldCheck className="h-3 w-3" /> CSPRNG
              </Badge>
            )}
          </div>
        </div>

        <div className="rounded-xl border border-slate-700/80 bg-[#050816] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center gap-4">
          <code
            data-testid="generated-password"
            className="flex-1 font-mono text-base sm:text-lg text-slate-100 break-all select-all leading-relaxed"
          >
            {result ? result.password : "Click Generate Password to begin"}
          </code>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => void generate()}
              disabled={loading}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700/80 bg-slate-900/70 px-3.5 py-2.5 text-sm font-medium text-slate-200 hover:bg-slate-800/80 disabled:opacity-50 transition-colors"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
              Regenerate
            </button>
            <button
              type="button"
              onClick={() => result && void handleCopy(result.password)}
              disabled={!result}
              className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-sky-500 to-indigo-500 px-4 py-2.5 text-sm font-medium text-white hover:from-sky-400 hover:to-indigo-400 disabled:opacity-50 transition-all"
            >
              {copied ? (
                <>
                  <Check className="h-4 w-4" /> Copied
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4" /> Copy
                </>
              )}
            </button>
          </div>
        </div>

        {result && (
          <div className="mt-5">
            <StrengthMeter
              score={result.strength_score}
              label={result.strength_label}
              entropyBits={result.entropy_bits}
            />
          </div>
        )}

        {error && (
          <div className="mt-4 rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-300">
            {error}
          </div>
        )}

        {result?.entropy_metadata.fallback_used && result.entropy_metadata.fallback_reason && (
          <div className="mt-4 rounded-xl border border-amber-500/35 bg-amber-500/10 px-4 py-3 text-xs text-amber-200 flex items-start gap-2.5">
            <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-amber-400" />
            <span>
              <strong>Fallback active:</strong> {result.entropy_metadata.fallback_reason}
            </span>
          </div>
        )}
      </GlassCard>

      {/* Controls & Metrics Grid */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Controls Column */}
        <GlassCard className="p-6 lg:col-span-7 space-y-6">
          <h2 className="text-base font-semibold text-slate-100">Configuration</h2>

          {/* Length slider */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between text-sm">
              <label htmlFor="pw-length" className="text-slate-300 font-medium">
                Password Length
              </label>
              <span className="rounded-md bg-slate-800/80 border border-slate-700/70 px-2.5 py-0.5 font-mono text-sm text-sky-300">
                {length}
              </span>
            </div>
            <input
              id="pw-length"
              type="range"
              min={12}
              max={128}
              value={length}
              onChange={(e) => setLength(Number(e.target.value))}
              className="qp-slider"
            />
            <div className="flex justify-between text-[11px] font-mono text-slate-500">
              <span>12</span>
              <span>32</span>
              <span>64</span>
              <span>96</span>
              <span>128</span>
            </div>
          </div>

          {/* Character sets */}
          <div className="space-y-3">
            <p className="text-sm text-slate-300 font-medium">Character Sets</p>
            <div className="grid sm:grid-cols-2 gap-2.5">
              {[
                {
                  id: "upper",
                  label: "Uppercase Letters",
                  sample: "A–Z",
                  checked: includeUpper,
                  set: setIncludeUpper,
                },
                {
                  id: "lower",
                  label: "Lowercase Letters",
                  sample: "a–z",
                  checked: includeLower,
                  set: setIncludeLower,
                },
                {
                  id: "numbers",
                  label: "Numbers",
                  sample: "0–9",
                  checked: includeNumbers,
                  set: setIncludeNumbers,
                },
                {
                  id: "special",
                  label: "Special Characters",
                  sample: "!@#$%…",
                  checked: includeSpecial,
                  set: setIncludeSpecial,
                },
              ].map((item) => (
                <label
                  key={item.id}
                  className={`flex items-center justify-between rounded-xl border p-3 cursor-pointer transition-colors ${
                    item.checked
                      ? "border-indigo-500/40 bg-indigo-500/10"
                      : "border-slate-800 bg-slate-900/40 hover:border-slate-700"
                  }`}
                >
                  <div>
                    <p className="text-sm text-slate-200 font-medium">{item.label}</p>
                    <p className="text-xs font-mono text-slate-400">{item.sample}</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={item.checked}
                    onChange={(e) => item.set(e.target.checked)}
                    className="h-4 w-4 rounded accent-sky-400"
                  />
                </label>
              ))}
            </div>

            <label className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-900/40 p-3 cursor-pointer hover:border-slate-700 transition-colors">
              <div>
                <p className="text-sm text-slate-200 font-medium">Exclude Ambiguous Characters</p>
                <p className="text-xs font-mono text-slate-400">
                  Omits visually similar glyphs: O, 0, l, 1, I, |
                </p>
              </div>
              <input
                type="checkbox"
                checked={excludeAmbiguous}
                onChange={(e) => setExcludeAmbiguous(e.target.checked)}
                className="h-4 w-4 rounded accent-sky-400"
              />
            </label>
          </div>

          {/* Generation mode selector */}
          <div className="space-y-3">
            <p className="text-sm text-slate-300 font-medium">Entropy Generation Mode</p>
            <div className="space-y-2.5">
              {MODE_OPTIONS.map((opt) => {
                const disabled = opt.id === "genuine_qrng" && !genuineQrngReady;
                const selected = mode === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    disabled={disabled}
                    onClick={() => setMode(opt.id)}
                    className={`w-full text-left rounded-xl border p-3.5 transition-all ${
                      disabled
                        ? "border-slate-800/70 bg-slate-950/50 opacity-60 cursor-not-allowed"
                        : selected
                        ? "border-sky-400/50 bg-sky-500/10"
                        : "border-slate-800 bg-slate-900/40 hover:border-slate-700"
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-sm font-medium text-slate-100">{opt.title}</span>
                      <Badge variant={opt.badgeVariant}>
                        {opt.id === "genuine_qrng"
                          ? genuineQrngReady
                            ? "Configured"
                            : "Unconfigured"
                          : opt.badge}
                      </Badge>
                    </div>
                    <p className="text-xs text-slate-400 mt-1">{opt.subtitle}</p>
                  </button>
                );
              })}
            </div>
          </div>

          <button
            type="button"
            onClick={() => void generate()}
            disabled={loading || enabledCount === 0}
            className="w-full rounded-xl bg-gradient-to-r from-sky-500 via-indigo-500 to-purple-500 px-5 py-3 text-sm font-semibold text-white hover:brightness-110 disabled:opacity-50 transition-all"
          >
            {loading ? "Generating…" : "Generate Password"}
          </button>
        </GlassCard>

        {/* Telemetry Column */}
        <div className="lg:col-span-5 space-y-6">
          <GlassCard className="p-6 space-y-4">
            <h2 className="text-base font-semibold text-slate-100">Entropy & Sampling Telemetry</h2>
            {result ? (
              <>
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-3">
                    <p className="text-slate-400">Exact Entropy</p>
                    <p className="text-xl font-mono font-semibold text-sky-300 mt-1">
                      {result.entropy_bits.toFixed(2)}{" "}
                      <span className="text-xs text-slate-400">bits</span>
                    </p>
                  </div>
                  <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-3">
                    <p className="text-slate-400">Alphabet Size (N)</p>
                    <p className="text-xl font-mono font-semibold text-indigo-300 mt-1">
                      {result.alphabet_size}
                    </p>
                  </div>
                  <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-3">
                    <p className="text-slate-400">Unconstrained L·log₂(N)</p>
                    <p className="text-sm font-mono text-slate-200 mt-1">
                      {result.unconstrained_entropy_bits.toFixed(2)} bits
                    </p>
                  </div>
                  <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-3">
                    <p className="text-slate-400">Constraint Penalty</p>
                    <p className="text-sm font-mono text-slate-200 mt-1">
                      -{result.constraint_penalty_bits.toFixed(4)} bits
                    </p>
                  </div>
                </div>

                <div className="rounded-xl border border-slate-800/80 bg-slate-950/60 p-3.5 text-xs space-y-1.5 font-mono">
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-500">Provider</span>
                    <span className="text-slate-200 text-right">{result.entropy_metadata.provider_name}</span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-500">Sampling</span>
                    <span className="text-slate-200 text-right">Unbiased rejection</span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-500">Bits consumed</span>
                    <span className="text-slate-200">{result.entropy_metadata.bits_consumed}</span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-500">Rejections avoided bias</span>
                    <span className="text-slate-200">{result.entropy_metadata.rejection_count}</span>
                  </div>
                  {result.entropy_metadata.quantum_circuit_qubits && (
                    <div className="flex justify-between gap-2">
                      <span className="text-slate-500">Circuit qubits</span>
                      <span className="text-amber-300">
                        {result.entropy_metadata.quantum_circuit_qubits} qubits (simulated)
                      </span>
                    </div>
                  )}
                </div>

                <p className="text-xs text-slate-400 flex items-start gap-2 leading-relaxed">
                  <Info className="h-3.5 w-3.5 shrink-0 mt-0.5 text-sky-400" />
                  {result.entropy_metadata.disclaimer}
                </p>
              </>
            ) : (
              <p className="text-sm text-slate-400">Generate a password to view exact entropy telemetry.</p>
            )}
          </GlassCard>

          <GlassCard className="p-6">
            <h2 className="text-base font-semibold text-slate-100 mb-3">Character Distribution</h2>
            {result ? (
              <CharDistributionChart distribution={result.character_distribution} />
            ) : (
              <p className="text-sm text-slate-400">No distribution data yet.</p>
            )}
          </GlassCard>
        </div>
      </div>

      {/* Ephemeral Session History (OFF by default) */}
      <GlassCard className="p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            {historyEnabled ? (
              <History className="h-4 w-4 text-amber-400" />
            ) : (
              <EyeOff className="h-4 w-4 text-slate-400" />
            )}
            <div>
              <h3 className="text-sm font-semibold text-slate-100">
                Session History (Off by Default)
              </h3>
              <p className="text-xs text-slate-400">
                Kept strictly in temporary browser memory only—never persisted or sent to any server.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {history.length > 0 && (
              <button
                type="button"
                onClick={() => setHistory([])}
                className="inline-flex items-center gap-1 text-xs text-rose-300 hover:text-rose-200"
              >
                <Trash2 className="h-3.5 w-3.5" /> Clear
              </button>
            )}
            <label className="inline-flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={historyEnabled}
                onChange={(e) => handleToggleHistory(e.target.checked)}
                className="h-4 w-4 rounded accent-amber-400"
              />
              {historyEnabled ? "Enabled (memory only)" : "Disabled"}
            </label>
          </div>
        </div>

        {historyEnabled && history.length > 0 && (
          <div className="mt-4 divide-y divide-slate-800/80 border border-slate-800/80 rounded-xl overflow-hidden">
            {history.map((item) => (
              <div
                key={item.id}
                className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 bg-slate-950/50 text-xs"
              >
                <code className="font-mono text-slate-200 break-all flex-1">{item.password}</code>
                <span className="text-slate-400 font-mono shrink-0">
                  {item.length}c · {item.entropy.toFixed(1)}b · {item.timestamp}
                </span>
              </div>
            ))}
          </div>
        )}
      </GlassCard>
    </div>
  );
}
