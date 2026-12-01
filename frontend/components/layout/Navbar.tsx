"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Menu, X } from "lucide-react";

const NAV_ITEMS = [
  { href: "/", label: "Overview" },
  { href: "/generator", label: "Generator" },
  { href: "/entropy", label: "Entropy Engine" },
  { href: "/analyzer", label: "Analyzer" },
  { href: "/how-it-works", label: "How It Works" },
  { href: "/about", label: "About & Privacy" },
];

export function QuantumLogo() {
  return (
    <svg width="28" height="28" viewBox="0 0 64 64" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="qp-nav-grad" x1="8" y1="8" x2="56" y2="56" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#38bdf8" />
          <stop offset="55%" stopColor="#6366f1" />
          <stop offset="100%" stopColor="#a855f7" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="16" fill="#0d1229" stroke="rgba(148,163,255,0.22)" />
      <ellipse
        cx="32"
        cy="32"
        rx="21"
        ry="8.5"
        transform="rotate(-30 32 32)"
        stroke="url(#qp-nav-grad)"
        strokeWidth="2.8"
      />
      <ellipse
        cx="32"
        cy="32"
        rx="21"
        ry="8.5"
        transform="rotate(30 32 32)"
        stroke="url(#qp-nav-grad)"
        strokeWidth="2.4"
        strokeOpacity="0.55"
      />
      <circle cx="32" cy="32" r="5.5" fill="url(#qp-nav-grad)" />
      <circle cx="48" cy="23" r="2.8" fill="#38bdf8" />
    </svg>
  );
}

export function Navbar() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 border-b border-slate-800/70 bg-[#050712]/80 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link href="/" className="flex items-center gap-2.5 group" onClick={() => setOpen(false)}>
          <QuantumLogo />
          <span className="text-base font-semibold tracking-tight text-slate-100">
            Quantum<span className="text-sky-400">Pass</span>
          </span>
        </Link>

        <nav className="hidden md:flex items-center gap-1" aria-label="Main navigation">
          {NAV_ITEMS.map((item) => {
            const active =
              item.href === "/" ? pathname === "/" : pathname?.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
                  active
                    ? "bg-indigo-500/15 text-sky-300 border border-indigo-400/25"
                    : "text-slate-400 hover:text-slate-100 hover:bg-slate-800/50 border border-transparent"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="hidden md:flex items-center gap-3">
          <Link
            href="/generator"
            className="rounded-lg bg-gradient-to-r from-sky-500 to-indigo-500 px-3.5 py-1.5 text-sm font-medium text-white shadow-sm hover:from-sky-400 hover:to-indigo-400 transition-all"
          >
            Generate
          </Link>
        </div>

        <button
          type="button"
          className="md:hidden inline-flex items-center justify-center rounded-lg p-2 text-slate-300 hover:bg-slate-800/60"
          onClick={() => setOpen((v) => !v)}
          aria-label="Toggle navigation menu"
          aria-expanded={open}
        >
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {open && (
        <div className="md:hidden border-t border-slate-800/80 bg-[#070a18]/95 backdrop-blur-xl px-4 pb-4 pt-2">
          <nav className="flex flex-col gap-1" aria-label="Mobile navigation">
            {NAV_ITEMS.map((item) => {
              const active =
                item.href === "/" ? pathname === "/" : pathname?.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setOpen(false)}
                  className={`rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                    active
                      ? "bg-indigo-500/15 text-sky-300 border border-indigo-400/25"
                      : "text-slate-300 hover:bg-slate-800/60"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>
      )}
    </header>
  );
}
