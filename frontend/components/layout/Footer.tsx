import Link from "next/link";
import { ShieldCheck } from "lucide-react";

export function Footer() {
  return (
    <footer className="border-t border-slate-800/70 bg-[#040610]/90 mt-20">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="grid gap-8 md:grid-cols-3">
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-slate-100 font-semibold">
              <ShieldCheck className="h-4 w-4 text-sky-400" />
              QuantumPass
            </div>
            <p className="text-xs leading-relaxed text-slate-400 max-w-sm">
              A security research and password engineering platform built on unbiased sampling,
              OS CSPRNG defaults, transparent Qiskit simulations, and a modular QRNG provider interface.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-6 text-xs">
            <div className="space-y-2.5">
              <p className="font-semibold text-slate-200 uppercase tracking-wider">Platform</p>
              <ul className="space-y-2 text-slate-400">
                <li><Link href="/generator" className="hover:text-sky-300 transition-colors">Password Generator</Link></li>
                <li><Link href="/entropy" className="hover:text-sky-300 transition-colors">Quantum Entropy Engine</Link></li>
                <li><Link href="/analyzer" className="hover:text-sky-300 transition-colors">Security Analyzer</Link></li>
              </ul>
            </div>
            <div className="space-y-2.5">
              <p className="font-semibold text-slate-200 uppercase tracking-wider">Resources</p>
              <ul className="space-y-2 text-slate-400">
                <li><Link href="/how-it-works" className="hover:text-sky-300 transition-colors">Documentation</Link></li>
                <li><Link href="/about#privacy" className="hover:text-sky-300 transition-colors">Privacy Policy</Link></li>
                <li><Link href="/about" className="hover:text-sky-300 transition-colors">About QuantumPass</Link></li>
              </ul>
            </div>
          </div>

          <div className="space-y-2 text-xs text-slate-400">
            <p className="font-semibold text-slate-200 uppercase tracking-wider">Security Commitment</p>
            <p className="leading-relaxed">
              Generated and analyzed passwords are never stored in a database, sent to analytics,
              or written to server logs. Qiskit simulations are clearly labeled and never
              presented as genuine quantum randomness.
            </p>
          </div>
        </div>

        <div className="mt-8 pt-6 border-t border-slate-800/70 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
          <span>© {new Date().getFullYear()} QuantumPass. Open-architecture security platform.</span>
          <span className="font-mono">No tracking · Zero password storage · Unbiased CSPRNG</span>
        </div>
      </div>
    </footer>
  );
}
