import { Atom, Binary, Cpu, KeyRound, Lock, ShieldCheck, Waves } from "lucide-react";
import { QubitVisualizer } from "@/components/visuals/QubitVisualizer";
import { GlassCard } from "@/components/ui/GlassCard";
import { Badge } from "@/components/ui/Badge";

const SECTIONS = [
  {
    id: "superposition",
    number: "01",
    title: "What is quantum superposition?",
    icon: Waves,
    body: "A classical bit holds a definite 0 or 1. A qubit can exist in a linear combination (superposition) of both basis states: |ψ⟩ = α|0⟩ + β|1⟩, where α and β are complex probability amplitudes satisfying |α|² + |β|² = 1. Applying a Hadamard gate (H) to |0⟩ places it into an equal superposition |+⟩ = (|0⟩ + |1⟩)/√2.",
  },
  {
    id: "measurement",
    number: "02",
    title: "What is quantum measurement?",
    icon: Atom,
    body: "Measuring a qubit in the computational basis projects its superposition onto either |0⟩ or |1⟩. According to the Born rule, outcome |0⟩ occurs with probability |α|² and |1⟩ with probability |β|². For the |+⟩ state, each outcome has exactly 50% probability—and the state collapses upon observation.",
  },
  {
    id: "qrng",
    number: "03",
    title: "How quantum randomness can be generated",
    icon: Cpu,
    body: "Physical Quantum Random Number Generators (QRNGs) harness inherently probabilistic quantum phenomena—such as photons encountering a 50:50 beam splitter, vacuum-state fluctuations, or quantum tunneling. Because hardware imperfections can introduce slight bias, real QRNGs pair physical entropy sources with statistical health tests and cryptographic conditioning (extractors).",
  },
  {
    id: "csprng",
    number: "04",
    title: "How cryptographic random generation works",
    icon: ShieldCheck,
    body: "Cryptographically Secure Pseudorandom Number Generators (CSPRNGs) like Python's secrets module and the browser's Web Crypto API seed hardened mathematical constructions from unpredictable operating system entropy (hardware timings, interrupts, RDRAND). Even though their internal state transition is deterministic, predicting outputs without the secret state is computationally infeasible.",
  },
  {
    id: "difference",
    number: "05",
    title: "Quantum-inspired vs. genuine quantum randomness",
    icon: Lock,
    body: "Quantum-inspired simulations—including Qiskit circuits executed on CPUs or GPUs—compute quantum state amplitudes mathematically on classical hardware. They are ideal for learning, research, and experimentation, NOT a source of physical quantum randomness. In QuantumPass, simulation bits used in password generation are XOR-conditioned with OS CSPRNG bytes to guarantee strong cryptographic baselines.",
  },
  {
    id: "sampling",
    number: "06",
    title: "How random bits become secure passwords",
    icon: Binary,
    body: "Naively mapping random bytes to a character alphabet using modulo (byte % alphabet_size) introduces subtle modulo bias whenever 256 is not divisible by the alphabet size. QuantumPass eliminates modulo bias with bit-level rejection sampling: draw k = ⌈log₂(N)⌉ bits, accept if value < N, else discard and retry. Every character in the pool has strictly equal probability.",
  },
  {
    id: "entropy",
    number: "07",
    title: "How entropy affects password security",
    icon: KeyRound,
    body: "For uniform independent selection of length L from an alphabet of size N, entropy is H = L × log₂(N) bits. When mandatory category rules are enforced (e.g., at least one uppercase, lowercase, digit, and symbol), the valid space |S| shrinks slightly—QuantumPass computes exact H = log₂(|S|) via inclusion-exclusion. Remember: entropy measures search-space size for random generation, NOT protection against reuse, phishing, or human patterns.",
  },
];

export default function HowItWorksPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8 space-y-10">
      <div className="space-y-2.5 max-w-3xl">
        <Badge variant="blue">Technical Guide</Badge>
        <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-100">
          How QuantumPass Works
        </h1>
        <p className="text-sm sm:text-base text-slate-400 leading-relaxed">
          Scientifically grounded explanations of quantum superposition, projective measurement,
          CSPRNG vs. QRNG randomness, unbiased sampling, and exact password entropy.
        </p>
      </div>

      {/* Interactive Bloch/probability visualizer */}
      <QubitVisualizer />

      {/* Simple visual flow diagram */}
      <GlassCard className="p-6">
        <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-300 mb-4">
          End-to-End Unbiased Generation Flow
        </h2>
        <div className="flex flex-col md:flex-row items-stretch md:items-center gap-3 text-xs font-mono">
          {[
            { label: "Entropy Source", sub: "CSPRNG / Sim+CSPRNG / QRNG", tone: "border-sky-500/35 bg-sky-500/10 text-sky-200" },
            { label: "Bit Stream", sub: "Uniform raw bytes", tone: "border-indigo-500/35 bg-indigo-500/10 text-indigo-200" },
            { label: "Rejection Sampler", sub: "Discard candidate ≥ N", tone: "border-purple-500/35 bg-purple-500/10 text-purple-200" },
            { label: "Fisher-Yates Shuffle", sub: "Uniform permutation", tone: "border-teal-500/35 bg-teal-500/10 text-teal-200" },
            { label: "Output + log₂(|S|)", sub: "Zero storage", tone: "border-emerald-500/35 bg-emerald-500/10 text-emerald-200" },
          ].map((node, i, arr) => (
            <div key={node.label} className="flex items-center gap-3 flex-1">
              <div className={`w-full rounded-xl border p-3 text-center ${node.tone}`}>
                <p className="font-semibold">{node.label}</p>
                <p className="text-[11px] opacity-80 mt-0.5">{node.sub}</p>
              </div>
              {i < arr.length - 1 && (
                <span className="hidden md:inline text-slate-500 shrink-0">→</span>
              )}
            </div>
          ))}
        </div>
      </GlassCard>

      {/* 7 Educational Sections */}
      <div className="grid gap-5 md:grid-cols-2">
        {SECTIONS.map((sec) => {
          const Icon = sec.icon;
          return (
            <GlassCard key={sec.id} id={sec.id} className="p-6 space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs font-semibold text-indigo-300">
                  SECTION {sec.number}
                </span>
                <Icon className="h-4 w-4 text-sky-400" />
              </div>
              <h2 className="text-lg font-semibold text-slate-100">{sec.title}</h2>
              <p className="text-sm text-slate-300 leading-relaxed">{sec.body}</p>
            </GlassCard>
          );
        })}
      </div>
    </div>
  );
}
