"use client";

import { useState } from "react";
import {
  Activity,
  AlertTriangle,
  Atom,
  CheckCircle2,
  Cpu,
  RefreshCw,
  Server,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import { sampleEntropyApi, simulateQuantumApi } from "@/lib/api";
import { useQuantumStatus } from "@/hooks/useQuantumStatus";
import type {
  EntropySampleResponse,
  ProviderHealth,
  QuantumSimulateResponse,
  RandomnessDiagnostics,
} from "@/types/api";
import { GlassCard } from "@/components/ui/GlassCard";
import { Badge } from "@/components/ui/Badge";
import { NibbleHistogramChart } from "@/components/visuals/EntropyChart";

function providerStatusBadge(p: ProviderHealth) {
  if (p.status === "healthy") return <Badge variant="emerald">Healthy</Badge>;
  if (p.status === "simulated") return <Badge variant="amber">Simulated</Badge>;
  if (p.status === "unconfigured") return <Badge variant="neutral">Unconfigured</Badge>;
  return <Badge variant="rose">Unavailable</Badge>;
}

function DiagnosticsGrid({ diag }: { diag: RandomnessDiagnostics }) {
  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
        <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-3.5">
          <p className="text-slate-400">Ones Ratio (Ideal 0.50)</p>
          <p className="text-lg font-mono font-semibold text-sky-300 mt-1">
            {diag.ones_ratio.toFixed(4)}
          </p>
          <p className="text-[11px] text-slate-500 mt-0.5">
            Bias |p − 0.5|: {diag.bias_magnitude.toFixed(4)}
          </p>
        </div>
        <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-3.5">
          <p className="text-slate-400">Shannon Entropy / Bit</p>
          <p className="text-lg font-mono font-semibold text-indigo-300 mt-1">
            {diag.shannon_entropy_per_bit.toFixed(4)}
          </p>
          <p className="text-[11px] text-slate-500 mt-0.5">Ideal max: 1.0000</p>
        </div>
        <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-3.5">
          <p className="text-slate-400">Monobit Test (p ≥ 0.01)</p>
          <p className="text-sm font-mono font-semibold mt-1 flex items-center gap-1.5">
            {diag.monobit_passed ? (
              <CheckCircle2 className="h-4 w-4 text-emerald-400" />
            ) : (
              <XCircle className="h-4 w-4 text-rose-400" />
            )}
            <span className={diag.monobit_passed ? "text-emerald-300" : "text-rose-300"}>
              p = {diag.monobit_p_value.toFixed(4)}
            </span>
          </p>
          <p className="text-[11px] text-slate-500 mt-0.5">z = {diag.monobit_z_score.toFixed(3)}</p>
        </div>
        <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-3.5">
          <p className="text-slate-400">Runs Test (p ≥ 0.01)</p>
          <p className="text-sm font-mono font-semibold mt-1 flex items-center gap-1.5">
            {diag.runs_passed ? (
              <CheckCircle2 className="h-4 w-4 text-emerald-400" />
            ) : (
              <XCircle className="h-4 w-4 text-rose-400" />
            )}
            <span className={diag.runs_passed ? "text-emerald-300" : "text-rose-300"}>
              p = {diag.runs_p_value.toFixed(4)}
            </span>
          </p>
          <p className="text-[11px] text-slate-500 mt-0.5">
            Runs: {diag.runs_count} · Longest: {diag.longest_run_of_same_bit}
          </p>
        </div>
      </div>

      <div>
        <div className="flex flex-wrap items-center justify-between gap-2 mb-2 text-xs">
          <span className="text-slate-300 font-medium">
            Hex Nibble Uniformity Histogram (0x0 – 0xF)
          </span>
          <span className="text-slate-400 font-mono">
            {diag.chi_squared_bytes !== null
              ? `χ² = ${diag.chi_squared_bytes} · ${diag.chi_squared_note}`
              : diag.chi_squared_note}
          </span>
        </div>
        <NibbleHistogramChart histogram={diag.byte_histogram} />
      </div>
    </div>
  );
}

export default function EntropyEnginePage() {
  const { status, loading: statusLoading, error: statusError, refresh } = useQuantumStatus();

  const [sampleSource, setSampleSource] = useState<
    "csprng" | "quantum_simulation" | "genuine_qrng"
  >("quantum_simulation");
  const [sampleBits, setSampleBits] = useState(512);
  const [sampleResult, setSampleResult] = useState<EntropySampleResponse | null>(null);
  const [sampleLoading, setSampleLoading] = useState(false);
  const [sampleError, setSampleError] = useState<string | null>(null);

  const [qubits, setQubits] = useState(4);
  const [simResult, setSimResult] = useState<QuantumSimulateResponse | null>(null);
  const [simLoading, setSimLoading] = useState(false);
  const [simError, setSimError] = useState<string | null>(null);

  const runSample = async () => {
    setSampleLoading(true);
    setSampleError(null);
    try {
      const res = await sampleEntropyApi(sampleSource, sampleBits);
      setSampleResult(res);
    } catch (err) {
      setSampleError(
        err instanceof Error
          ? err.message
          : "Unable to contact backend API for entropy sampling."
      );
    } finally {
      setSampleLoading(false);
    }
  };

  const runSimulation = async () => {
    setSimLoading(true);
    setSimError(null);
    try {
      const res = await simulateQuantumApi({ qubits, bit_count: 512 });
      setSimResult(res);
    } catch (err) {
      setSimError(
        err instanceof Error
          ? err.message
          : "Unable to contact backend API for Qiskit simulation."
      );
    } finally {
      setSimLoading(false);
    }
  };

  const activeDiag = sampleResult?.diagnostics ?? simResult?.diagnostics ?? status?.latest_diagnostics;

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-2.5 max-w-2xl">
          <Badge variant="purple">
            <Atom className="h-3 w-3" /> Entropy & Provider Diagnostics
          </Badge>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-100">
            Quantum Entropy Engine
          </h1>
          <p className="text-sm sm:text-base text-slate-400 leading-relaxed">
            Inspect provider health, acquire raw random-bit samples, run Qiskit Hadamard
            simulations, and audit statistical uniformity and bias metrics in real time.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void refresh()}
          disabled={statusLoading}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-700/80 bg-slate-900/60 px-4 py-2 text-sm text-slate-200 hover:bg-slate-800/80 transition-colors"
        >
          <RefreshCw className={`h-4 w-4 ${statusLoading ? "animate-spin" : ""}`} />
          Refresh Status
        </button>
      </div>

      {/* Scientific Honesty Banner */}
      <GlassCard className="p-4 border-amber-500/30 bg-amber-500/5 flex items-start gap-3">
        <AlertTriangle className="h-5 w-5 text-amber-400 shrink-0 mt-0.5" />
        <p className="text-xs sm:text-sm text-amber-100/90 leading-relaxed">
          <strong>Scientific distinction:</strong> Classical Qiskit simulations model quantum
          superposition mathematically on conventional CPUs—they are{" "}
          <strong>not</strong> genuine quantum randomness. Genuine quantum randomness requires
          external physical quantum hardware (QRNG provider). Neither source alone guarantees a
          password is unbreakable if it is short, predictable, or reused.
        </p>
      </GlassCard>

      {statusError && (
        <GlassCard className="p-5 border-rose-500/35 bg-rose-500/10 text-sm text-rose-200 flex items-center gap-3">
          <Server className="h-5 w-5 text-rose-400 shrink-0" />
          <span>
            Backend API unreachable ({statusError}). Start FastAPI on port 8000 to inspect live
            providers, run Qiskit circuits, and sample entropy diagnostics.
          </span>
        </GlassCard>
      )}

      {/* Provider Health Cards */}
      <section className="space-y-4">
        <h2 className="text-lg font-semibold text-slate-100 flex items-center gap-2">
          <Activity className="h-5 w-5 text-sky-400" />
          Entropy Provider Registry
        </h2>

        <div className="grid gap-4 md:grid-cols-2">
          {(status?.providers ?? []).map((provider) => (
            <GlassCard key={provider.provider_id} className="p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-semibold text-slate-100">{provider.name}</h3>
                  <p className="text-xs font-mono text-slate-500">{provider.provider_id}</p>
                </div>
                {providerStatusBadge(provider)}
              </div>

              <p className="text-xs text-slate-300 leading-relaxed">{provider.message}</p>

              <div className="flex flex-wrap items-center gap-3 text-[11px] font-mono text-slate-400 pt-2 border-t border-slate-800/80">
                <span>
                  Genuine quantum:{" "}
                  <strong className={provider.is_genuine_quantum ? "text-purple-300" : "text-slate-300"}>
                    {provider.is_genuine_quantum ? "Yes" : "No"}
                  </strong>
                </span>
                {provider.latency_ms !== null && <span>Latency: {provider.latency_ms} ms</span>}
                {provider.required_env_vars.length > 0 && !provider.configured && (
                  <span className="text-slate-500">
                    Env: {provider.required_env_vars.join(", ")}
                  </span>
                )}
              </div>
            </GlassCard>
          ))}
        </div>
      </section>

      {/* Acquisition & Qiskit Simulation Controls */}
      <div className="grid gap-6 lg:grid-cols-2">
        <GlassCard className="p-6 space-y-4">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-sky-400" />
            <h2 className="text-base font-semibold text-slate-100">
              Random-Bit Acquisition & Diagnostics
            </h2>
          </div>

          <div className="grid sm:grid-cols-2 gap-3 text-xs">
            <label className="space-y-1.5">
              <span className="text-slate-400 font-medium">Entropy Source</span>
              <select
                value={sampleSource}
                onChange={(e) =>
                  setSampleSource(
                    e.target.value as "csprng" | "quantum_simulation" | "genuine_qrng"
                  )
                }
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-slate-100"
              >
                <option value="csprng">OS CSPRNG (secrets)</option>
                <option value="quantum_simulation">Qiskit Simulation (raw)</option>
                <option value="genuine_qrng">Genuine QRNG (fallback if unconfigured)</option>
              </select>
            </label>

            <label className="space-y-1.5">
              <span className="text-slate-400 font-medium">Bit Count</span>
              <select
                value={sampleBits}
                onChange={(e) => setSampleBits(Number(e.target.value))}
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-slate-100"
              >
                <option value={256}>256 bits</option>
                <option value={512}>512 bits</option>
                <option value={1024}>1024 bits</option>
                <option value={2048}>2048 bits</option>
              </select>
            </label>
          </div>

          <button
            type="button"
            onClick={() => void runSample()}
            disabled={sampleLoading}
            className="w-full rounded-xl bg-gradient-to-r from-sky-500 to-indigo-500 px-4 py-2.5 text-sm font-semibold text-white hover:brightness-110 disabled:opacity-50"
          >
            {sampleLoading ? "Acquiring & Testing…" : "Acquire Sample & Run Diagnostics"}
          </button>

          {sampleError && (
            <p className="text-xs text-rose-300 bg-rose-500/10 border border-rose-500/30 rounded-lg px-3 py-2">
              {sampleError}
            </p>
          )}

          {sampleResult && (
            <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3.5 text-xs space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-mono text-slate-300">
                  Effective: <strong className="text-sky-300">{sampleResult.effective_source}</strong>
                </span>
                <Badge variant={sampleResult.is_genuine_quantum ? "purple" : sampleResult.fallback_used ? "amber" : "blue"}>
                  {sampleResult.fallback_used
                    ? "CSPRNG Fallback"
                    : sampleResult.is_genuine_quantum
                    ? "Genuine QRNG"
                    : "Non-Hardware Source"}
                </Badge>
              </div>
              <p className="font-mono text-[11px] text-slate-400 break-all">
                Hex preview: {sampleResult.hex_preview}
              </p>
              <p className="text-[11px] text-slate-400">{sampleResult.disclaimer}</p>
            </div>
          )}
        </GlassCard>

        <GlassCard className="p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Cpu className="h-5 w-5 text-purple-400" />
              <h2 className="text-base font-semibold text-slate-100">
                Qiskit Hadamard Circuit Simulator
              </h2>
            </div>
            <Badge variant={status?.qiskit_available ? "emerald" : "amber"}>
              {status?.qiskit_available ? `Qiskit ${status.qiskit_version ?? ""}` : "Checking"}
            </Badge>
          </div>

          <div className="space-y-2 text-xs">
            <div className="flex justify-between">
              <label htmlFor="sim-qubits" className="text-slate-400 font-medium">
                Register Size (Qubits in |+⟩ superposition)
              </label>
              <span className="font-mono text-purple-300">{qubits} qubits</span>
            </div>
            <input
              id="sim-qubits"
              type="range"
              min={1}
              max={6}
              value={qubits}
              onChange={(e) => setQubits(Number(e.target.value))}
              className="qp-slider"
            />
          </div>

          <button
            type="button"
            onClick={() => void runSimulation()}
            disabled={simLoading}
            className="w-full rounded-xl bg-gradient-to-r from-indigo-500 to-purple-500 px-4 py-2.5 text-sm font-semibold text-white hover:brightness-110 disabled:opacity-50"
          >
            {simLoading ? "Simulating Circuit…" : "Run 512-bit Hadamard Simulation"}
          </button>

          {simError && (
            <p className="text-xs text-rose-300 bg-rose-500/10 border border-rose-500/30 rounded-lg px-3 py-2">
              {simError}
            </p>
          )}

          {simResult && (
            <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3.5 text-xs space-y-2">
              <div className="flex justify-between font-mono text-slate-300">
                <span>{simResult.qubits} qubits × {simResult.shots} shots</span>
                <span className="text-amber-300">Simulated</span>
              </div>
              <p className="font-mono text-[11px] text-slate-400 break-all">
                Bit preview: {simResult.bit_sample_preview}
              </p>
              <p className="text-[11px] text-slate-400">{simResult.disclaimer}</p>
            </div>
          )}
        </GlassCard>
      </div>

      {/* Live Diagnostics Visualization */}
      {activeDiag && (
        <GlassCard className="p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-semibold text-slate-100">
                Randomness Quality Diagnostics ({activeDiag.bit_count} bits)
              </h2>
              <p className="text-xs text-slate-400">
                Basic statistical sanity checks only—passing tests does not prove cryptographic unpredictability.
              </p>
            </div>
            <Badge
              variant={
                activeDiag.quality_verdict === "pass"
                  ? "emerald"
                  : activeDiag.quality_verdict === "warning"
                  ? "amber"
                  : "neutral"
              }
            >
              Verdict: {activeDiag.quality_verdict.toUpperCase()}
            </Badge>
          </div>
          <DiagnosticsGrid diag={activeDiag} />
        </GlassCard>
      )}
    </div>
  );
}
