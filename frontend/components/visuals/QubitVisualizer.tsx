"use client";

import { useState } from "react";
import { RotateCcw, Sparkles } from "lucide-react";
import { secureRandBelow } from "@/lib/crypto";
import { GlassCard } from "@/components/ui/GlassCard";
import { Badge } from "@/components/ui/Badge";

/**
 * Interactive single-qubit superposition & measurement probability visualizer.
 * Uses browser Web Crypto CSPRNG for simulated Born-rule measurement collapses.
 */
export function QubitVisualizer() {
  const [thetaDeg, setThetaDeg] = useState(90); // 90 deg = Hadamard equal superposition
  const [counts, setCounts] = useState({ zero: 0, one: 0 });
  const [lastOutcome, setLastOutcome] = useState<0 | 1 | null>(null);

  const thetaRad = (thetaDeg * Math.PI) / 180;
  const alpha = Math.cos(thetaRad / 2);
  const beta = Math.sin(thetaRad / 2);
  const probZero = alpha * alpha;
  const probOne = beta * beta;

  const measureShots = (shots: number) => {
    let z = 0;
    let o = 0;
    let last: 0 | 1 = 0;
    const scale = 1_000_000;
    const threshold = Math.round(probZero * scale);

    for (let i = 0; i < shots; i++) {
      const r = secureRandBelow(scale).value;
      if (r < threshold) {
        z++;
        last = 0;
      } else {
        o++;
        last = 1;
      }
    }
    setCounts((prev) => ({ zero: prev.zero + z, one: prev.one + o }));
    setLastOutcome(last);
  };

  const reset = () => {
    setCounts({ zero: 0, one: 0 });
    setLastOutcome(null);
  };

  const totalShots = counts.zero + counts.one;
  const obsZeroPct = totalShots ? (counts.zero / totalShots) * 100 : 0;
  const obsOnePct = totalShots ? (counts.one / totalShots) * 100 : 0;

  // State vector tip coordinates on 2D Bloch cross-section (XZ plane)
  const cx = 100;
  const cy = 100;
  const r = 72;
  const vecX = cx + r * Math.sin(thetaRad);
  const vecY = cy - r * Math.cos(thetaRad);

  return (
    <GlassCard className="p-6">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <div>
          <h3 className="text-lg font-semibold text-slate-100">
            Interactive Qubit Probability Explorer
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">
            Adjust rotation angle θ (Ry(θ)|0⟩) to observe Born-rule measurement probabilities.
          </p>
        </div>
        <Badge variant="amber">Classical Visualization</Badge>
      </div>

      <div className="grid gap-8 md:grid-cols-2 items-center">
        {/* Bloch XZ cross-section SVG */}
        <div className="flex flex-col items-center">
          <svg
            viewBox="0 0 200 200"
            className="w-52 h-52"
            role="img"
            aria-label={`Qubit state vector at ${thetaDeg} degrees`}
          >
            <defs>
              <radialGradient id="bloch-bg" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="rgba(99, 102, 241, 0.16)" />
                <stop offset="100%" stopColor="rgba(15, 23, 42, 0.05)" />
              </radialGradient>
            </defs>
            <circle cx={cx} cy={cy} r={r} fill="url(#bloch-bg)" stroke="rgba(148,163,255,0.3)" strokeWidth="1.5" />
            <ellipse cx={cx} cy={cy} rx={r} ry={20} fill="none" stroke="rgba(148,163,255,0.18)" strokeDasharray="4 4" />
            <line x1={cx} y1={cy - r - 10} x2={cx} y2={cy + r + 10} stroke="rgba(148,163,255,0.25)" />
            <line x1={cx - r - 10} y1={cy} x2={cx + r + 10} y2={cy} stroke="rgba(148,163,255,0.25)" />

            <text x={cx} y={cy - r - 14} textAnchor="middle" fill="#7dd3fc" fontSize="11" fontFamily="monospace">|0⟩</text>
            <text x={cx} y={cy + r + 20} textAnchor="middle" fill="#c084fc" fontSize="11" fontFamily="monospace">|1⟩</text>
            <text x={cx + r + 15} y={cy + 4} textAnchor="start" fill="#94a3b8" fontSize="10" fontFamily="monospace">|+⟩</text>
            <text x={cx - r - 15} y={cy + 4} textAnchor="end" fill="#94a3b8" fontSize="10" fontFamily="monospace">|-⟩</text>

            <line x1={cx} y1={cy} x2={vecX} y2={vecY} stroke="#38bdf8" strokeWidth="3" strokeLinecap="round" />
            <circle cx={vecX} cy={vecY} r="5.5" fill="#a855f7" stroke="#f8fafc" strokeWidth="1.5" />
            <circle cx={cx} cy={cy} r="2.5" fill="#94a3b8" />
          </svg>
          <p className="mt-2 font-mono text-xs text-slate-300">
            |ψ⟩ = {alpha.toFixed(3)}|0⟩ + {beta.toFixed(3)}|1⟩
          </p>
        </div>

        {/* Controls & probabilities */}
        <div className="space-y-5">
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <label htmlFor="theta-slider" className="text-slate-300 font-medium">
                Rotation Angle θ
              </label>
              <span className="font-mono text-sky-300">
                {thetaDeg}° {thetaDeg === 90 ? "(Hadamard |+⟩)" : thetaDeg === 0 ? "(|0⟩)" : thetaDeg === 180 ? "(|1⟩)" : ""}
              </span>
            </div>
            <input
              id="theta-slider"
              type="range"
              min={0}
              max={180}
              step={1}
              value={thetaDeg}
              onChange={(e) => setThetaDeg(Number(e.target.value))}
              className="qp-slider"
            />
            <div className="flex gap-2 pt-1">
              <button
                type="button"
                onClick={() => setThetaDeg(0)}
                className="rounded-md border border-slate-700/80 px-2 py-1 text-xs text-slate-300 hover:bg-slate-800/70"
              >
                |0⟩ (0°)
              </button>
              <button
                type="button"
                onClick={() => setThetaDeg(90)}
                className="rounded-md border border-indigo-500/40 bg-indigo-500/10 px-2 py-1 text-xs text-sky-300 hover:bg-indigo-500/20"
              >
                Hadamard (90°)
              </button>
              <button
                type="button"
                onClick={() => setThetaDeg(180)}
                className="rounded-md border border-slate-700/80 px-2 py-1 text-xs text-slate-300 hover:bg-slate-800/70"
              >
                |1⟩ (180°)
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs">
            <div className="rounded-xl border border-slate-800/90 bg-slate-900/60 p-3">
              <p className="text-slate-400">P(|0⟩) = cos²(θ/2)</p>
              <p className="text-lg font-mono font-semibold text-sky-300 mt-1">
                {(probZero * 100).toFixed(1)}%
              </p>
              {totalShots > 0 && (
                <p className="text-[11px] text-slate-400 mt-1">
                  Observed: {counts.zero} ({obsZeroPct.toFixed(1)}%)
                </p>
              )}
            </div>
            <div className="rounded-xl border border-slate-800/90 bg-slate-900/60 p-3">
              <p className="text-slate-400">P(|1⟩) = sin²(θ/2)</p>
              <p className="text-lg font-mono font-semibold text-purple-300 mt-1">
                {(probOne * 100).toFixed(1)}%
              </p>
              {totalShots > 0 && (
                <p className="text-[11px] text-slate-400 mt-1">
                  Observed: {counts.one} ({obsOnePct.toFixed(1)}%)
                </p>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => measureShots(1)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-sky-500/20 border border-sky-400/40 px-3 py-2 text-xs font-medium text-sky-200 hover:bg-sky-500/30 transition-colors"
            >
              <Sparkles className="h-3.5 w-3.5" /> Measure 1×
            </button>
            <button
              type="button"
              onClick={() => measureShots(100)}
              className="rounded-lg bg-indigo-500/20 border border-indigo-400/40 px-3 py-2 text-xs font-medium text-indigo-200 hover:bg-indigo-500/30 transition-colors"
            >
              Sample 100×
            </button>
            <button
              type="button"
              onClick={reset}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-700/80 px-3 py-2 text-xs text-slate-300 hover:bg-slate-800/70 transition-colors"
            >
              <RotateCcw className="h-3.5 w-3.5" /> Reset
            </button>
          </div>

          {lastOutcome !== null && (
            <p className="text-xs text-slate-400">
              Latest simulated collapse: <span className="font-mono text-slate-100">|{lastOutcome}⟩</span> · Total shots:{" "}
              <span className="font-mono text-slate-200">{totalShots}</span>
            </p>
          )}
        </div>
      </div>
    </GlassCard>
  );
}
