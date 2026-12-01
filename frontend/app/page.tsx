import Link from "next/link";
import {
  ArrowRight,
  Atom,
  Binary,
  Cpu,
  Lock,
  Scale,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { QuantumCanvas } from "@/components/visuals/QuantumCanvas";
import { GeneratorPreview } from "@/components/generator/GeneratorPreview";
import { GlassCard } from "@/components/ui/GlassCard";
import { Badge } from "@/components/ui/Badge";

const COMPARISON_ROWS = [
  {
    property: "Source of Randomness",
    prng: "Deterministic math formula + seed",
    csprng: "OS entropy pool + hardened cipher",
    qrng: "Physical quantum measurement (e.g., photons)",
  },
  {
    property: "Predictability",
    prng: "Predictable if state or seed is known",
    csprng: "Computationally infeasible to predict",
    qrng: "Intrinsically non-deterministic (physics)",
  },
  {
    property: "Password Security Suitability",
    prng: "Unsafe — never use for passwords",
    csprng: "Industry standard & production-safe",
    qrng: "Optional enhancement; hardware required",
  },
  {
    property: "Bias & Post-Processing",
    prng: "Often suffers poor uniformity",
    csprng: "Uniform; rejection sampling removes modulo bias",
    qrng: "Needs health checks & whitening/conditioning",
  },
  {
    property: "Availability in QuantumPass",
    prng: "Intentionally excluded",
    csprng: "Active default (secrets / Web Crypto)",
    qrng: "Modular adapter (unconfigured until keyed)",
  },
];

const PIPELINE_STEPS = [
  {
    step: "01",
    title: "Entropy Acquisition",
    desc: "Requests raw bytes from OS CSPRNG by default, Qiskit-simulated Hadamard circuits conditioned with CSPRNG, or an external genuine QRNG provider when configured.",
    icon: Atom,
  },
  {
    step: "02",
    title: "Quality & Bias Diagnostics",
    desc: "Evaluates monobit frequency, runs count, Shannon entropy per bit, and nibble distribution uniformity to surface anomalies and fallback status transparently.",
    icon: Scale,
  },
  {
    step: "03",
    title: "Unbiased Rejection Sampling",
    desc: "Converts random bits into character indices using bit-level rejection sampling—mathematically eliminating modulo bias regardless of alphabet size.",
    icon: Binary,
  },
  {
    step: "04",
    title: "Exact Entropy & Shuffle",
    desc: "Guarantees enabled categories, applies Fisher-Yates shuffling, and computes exact constrained entropy log₂(|S|) via inclusion-exclusion.",
    icon: Lock,
  },
];

export default function HomePage() {
  return (
    <div className="relative">
      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-slate-800/60">
        <QuantumCanvas />
        <div className="grid-backdrop absolute inset-0 pointer-events-none opacity-45" />

        <div className="relative mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
          <div className="grid gap-12 lg:grid-cols-12 items-center">
            <div className="lg:col-span-6 space-y-6">
              <Badge variant="blue">
                <Sparkles className="h-3 w-3" />
                Quantum-Inspired Cryptographic Engineering
              </Badge>

              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight leading-[1.08]">
                <span className="gradient-text">Create Beyond Random.</span>
              </h1>

              <p className="text-base sm:text-lg text-slate-300 leading-relaxed max-w-xl">
                QuantumPass pairs hardened OS cryptography with unbiased rejection sampling,
                Qiskit quantum-circuit experimentation, and a modular QRNG provider architecture—with
                zero password storage and transparent scientific honesty.
              </p>

              <div className="flex flex-wrap items-center gap-3.5 pt-2">
                <Link
                  href="/generator"
                  className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-sky-500 via-indigo-500 to-purple-500 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-indigo-950/50 hover:brightness-110 transition-all"
                >
                  Generate Password
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/entropy"
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-700/80 bg-slate-900/60 px-5 py-3 text-sm font-medium text-slate-200 hover:bg-slate-800/80 hover:border-indigo-400/40 transition-all"
                >
                  Explore Quantum Security
                </Link>
              </div>

              <div className="grid grid-cols-3 gap-4 pt-6 border-t border-slate-800/70 max-w-lg text-xs">
                <div>
                  <p className="font-mono text-sm font-semibold text-sky-300">Zero Bias</p>
                  <p className="text-slate-400 mt-0.5">Rejection sampling</p>
                </div>
                <div>
                  <p className="font-mono text-sm font-semibold text-indigo-300">Zero Storage</p>
                  <p className="text-slate-400 mt-0.5">No DB, no logs</p>
                </div>
                <div>
                  <p className="font-mono text-sm font-semibold text-purple-300">Honest QRNG</p>
                  <p className="text-slate-400 mt-0.5">Sim vs hardware</p>
                </div>
              </div>
            </div>

            <div className="lg:col-span-6">
              <GeneratorPreview />
            </div>
          </div>
        </div>
      </section>

      {/* Security Technology Overview */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="max-w-2xl space-y-2 mb-10">
          <p className="text-xs font-semibold uppercase tracking-widest text-sky-400">
            Architecture
          </p>
          <h2 className="text-2xl sm:text-3xl font-semibold text-slate-100 tracking-tight">
            Built like a security tool, not a gimmick
          </h2>
          <p className="text-sm text-slate-400 leading-relaxed">
            Every layer separates security-critical logic from presentation, validates all inputs,
            and avoids misleading claims about simulated quantum randomness.
          </p>
        </div>

        <div className="grid gap-5 md:grid-cols-3">
          <GlassCard hover className="p-6 space-y-3">
            <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-sky-500/10 border border-sky-500/25 text-sky-300">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <h3 className="text-base font-semibold text-slate-100">Hardened CSPRNG Core</h3>
            <p className="text-sm text-slate-400 leading-relaxed">
              Python&apos;s <code className="text-sky-300 font-mono text-xs">secrets</code> module
              and browser <code className="text-sky-300 font-mono text-xs">crypto.getRandomValues</code>{" "}
              anchor every generation mode—never <code className="text-rose-300 font-mono text-xs">Math.random</code>.
            </p>
          </GlassCard>

          <GlassCard hover className="p-6 space-y-3">
            <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-purple-500/10 border border-purple-500/25 text-purple-300">
              <Cpu className="h-5 w-5" />
            </div>
            <h3 className="text-base font-semibold text-slate-100">Modular QRNG Engine</h3>
            <p className="text-sm text-slate-400 leading-relaxed">
              Clean provider abstraction supports Qiskit circuit simulations and external genuine
              QRNG APIs (such as ANU QRNG), with explicit fallback indicators whenever unconfigured.
            </p>
          </GlassCard>

          <GlassCard hover className="p-6 space-y-3">
            <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/10 border border-emerald-500/25 text-emerald-300">
              <Lock className="h-5 w-5" />
            </div>
            <h3 className="text-base font-semibold text-slate-100">Local-First Privacy</h3>
            <p className="text-sm text-slate-400 leading-relaxed">
              The Password Analyzer runs entirely in your browser by default, redacts inputs in API
              errors, disables caching on sensitive routes, and keeps history off by default.
            </p>
          </GlassCard>
        </div>
      </section>

      {/* How the Generation Engine Works */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4 mb-10">
          <div className="max-w-2xl space-y-2">
            <p className="text-xs font-semibold uppercase tracking-widest text-indigo-400">
              Generation Pipeline
            </p>
            <h2 className="text-2xl sm:text-3xl font-semibold text-slate-100 tracking-tight">
              From raw entropy to exact password space
            </h2>
          </div>
          <Link
            href="/how-it-works"
            className="text-sm font-medium text-sky-300 hover:text-sky-200 inline-flex items-center gap-1"
          >
            Read the technical guide <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {PIPELINE_STEPS.map((item) => {
            const Icon = item.icon;
            return (
              <GlassCard key={item.step} className="p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs text-indigo-300 font-semibold">
                    {item.step}
                  </span>
                  <Icon className="h-4 w-4 text-sky-400" />
                </div>
                <h3 className="text-sm font-semibold text-slate-100">{item.title}</h3>
                <p className="text-xs text-slate-400 leading-relaxed">{item.desc}</p>
              </GlassCard>
            );
          })}
        </div>
      </section>

      {/* Comparison Table: PRNG vs CSPRNG vs Genuine QRNG */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="max-w-2xl space-y-2 mb-8">
          <p className="text-xs font-semibold uppercase tracking-widest text-purple-400">
            Randomness Comparison
          </p>
          <h2 className="text-2xl sm:text-3xl font-semibold text-slate-100 tracking-tight">
            Conventional PRNG vs CSPRNG vs Genuine QRNG
          </h2>
          <p className="text-sm text-slate-400">
            Understanding the source of randomness is essential. Quantum randomness does not
            automatically make short or reused passwords safe.
          </p>
        </div>

        <GlassCard className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-800/80 bg-slate-900/60 text-xs uppercase tracking-wider text-slate-400">
                <tr>
                  <th className="px-5 py-3.5 font-medium">Characteristic</th>
                  <th className="px-5 py-3.5 font-medium text-rose-300">Standard PRNG</th>
                  <th className="px-5 py-3.5 font-medium text-emerald-300">CSPRNG (Default)</th>
                  <th className="px-5 py-3.5 font-medium text-purple-300">Genuine QRNG</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70 text-xs sm:text-sm">
                {COMPARISON_ROWS.map((row) => (
                  <tr key={row.property} className="hover:bg-slate-900/35 transition-colors">
                    <td className="px-5 py-3.5 font-medium text-slate-200 whitespace-nowrap">
                      {row.property}
                    </td>
                    <td className="px-5 py-3.5 text-slate-400">{row.prng}</td>
                    <td className="px-5 py-3.5 text-slate-200">{row.csprng}</td>
                    <td className="px-5 py-3.5 text-slate-300">{row.qrng}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </GlassCard>
      </section>
    </div>
  );
}
