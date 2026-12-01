import { CheckCircle2, Code2, Lock, ShieldCheck, XCircle } from "lucide-react";
import { GlassCard } from "@/components/ui/GlassCard";
import { Badge } from "@/components/ui/Badge";

const STACK = [
  { layer: "Frontend", tech: "Next.js (App Router), React, TypeScript, Tailwind CSS, Lucide Icons, Framer Motion, Recharts" },
  { layer: "Backend API", tech: "Python, FastAPI, Pydantic v2, Uvicorn, HTTPX, sliding-window rate limiter" },
  { layer: "Cryptography", tech: "Python secrets module (OS CSPRNG), Web Crypto API, bit-level rejection sampling, Fisher-Yates shuffle" },
  { layer: "Quantum Layer", tech: "Qiskit Statevector simulation + modular QRNGProvider interface (ANU QRNG & custom HTTP ready)" },
  { layer: "Testing", tech: "Pytest (backend security & API tests) and Vitest + Testing Library (frontend crypto & analyzer tests)" },
];

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8 space-y-8">
      <div className="space-y-2.5 max-w-2xl">
        <Badge variant="blue">About & Privacy</Badge>
        <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-100">
          Security Philosophy & Privacy Policy
        </h1>
        <p className="text-sm sm:text-base text-slate-400 leading-relaxed">
          QuantumPass is built for transparent cryptographic engineering, education, and practical
          password hygiene—without hype, dark patterns, or hidden telemetry.
        </p>
      </div>

      {/* Security Philosophy */}
      <GlassCard className="p-6 sm:p-7 space-y-4">
        <div className="flex items-center gap-2 text-slate-100 font-semibold">
          <ShieldCheck className="h-5 w-5 text-sky-400" />
          Security Philosophy
        </div>
        <div className="grid sm:grid-cols-2 gap-4 text-sm text-slate-300 leading-relaxed">
          <p>
            <strong>Honesty over marketing:</strong> Classical simulations of quantum circuits are
            never labeled as genuine quantum randomness. Real quantum randomness requires a
            configured physical QRNG provider.
          </p>
          <p>
            <strong>No homemade cryptography:</strong> Password generation relies exclusively on
            vetted OS CSPRNG primitives, exact unbiased rejection sampling, and standard shuffling
            algorithms—never custom ciphers or <code className="text-rose-300">Math.random()</code>.
          </p>
          <p>
            <strong>Defense in depth:</strong> Security headers, strict input validation, input
            redaction in error responses, rate limiting, and explicit <code className="text-sky-300">no-store</code>{" "}
            caching protect sensitive endpoints.
          </p>
          <p>
            <strong>Practical realism:</strong> High entropy helps resist offline brute force, but
            no randomness source protects against password reuse, phishing, malware, or weak
            service-side storage.
          </p>
        </div>
      </GlassCard>

      {/* Technology Stack */}
      <GlassCard className="p-6 sm:p-7 space-y-4">
        <div className="flex items-center gap-2 text-slate-100 font-semibold">
          <Code2 className="h-5 w-5 text-indigo-400" />
          Technology Stack
        </div>
        <dl className="divide-y divide-slate-800/80 text-sm">
          {STACK.map((row) => (
            <div key={row.layer} className="py-3 grid sm:grid-cols-4 gap-1 sm:gap-4">
              <dt className="font-medium text-slate-200">{row.layer}</dt>
              <dd className="sm:col-span-3 text-slate-400">{row.tech}</dd>
            </div>
          ))}
        </dl>
      </GlassCard>

      {/* Privacy Policy */}
      <section id="privacy">
        <GlassCard className="p-6 sm:p-7 space-y-5">
          <div className="flex items-center gap-2 text-slate-100 font-semibold">
            <Lock className="h-5 w-5 text-emerald-400" />
            Privacy Policy — Exact Data Statement
          </div>

          <div className="grid md:grid-cols-2 gap-6 text-sm">
            <div className="space-y-3">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-rose-300">
                What Is Never Collected or Stored
              </h3>
              <ul className="space-y-2 text-slate-300 text-xs sm:text-sm">
                {[
                  "Generated passwords are never saved to a database or disk.",
                  "Analyzed passwords stay in browser memory by default and are never transmitted automatically.",
                  "Passwords are never written to server logs or echoed inside API error messages.",
                  "No third-party analytics, advertising trackers, or fingerprinting scripts.",
                  "Session generation history is OFF by default and never persisted across reloads.",
                ].map((item) => (
                  <li key={item} className="flex items-start gap-2">
                    <XCircle className="h-4 w-4 text-rose-400 shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="space-y-3">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-emerald-300">
                What Minimal Runtime Data Is Processed
              </h3>
              <ul className="space-y-2 text-slate-300 text-xs sm:text-sm">
                {[
                  "In-memory client IP timestamps solely for sliding-window API rate limiting.",
                  "Non-sensitive aggregate generation metadata in backend logs (length, mode, source, entropy bits).",
                  "Optional local API calls only when you click Cross-Check in the Password Analyzer.",
                  "External QRNG API requests only when you explicitly configure provider credentials in backend .env.",
                ].map((item) => (
                  <li key={item} className="flex items-start gap-2">
                    <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </GlassCard>
      </section>
    </div>
  );
}
