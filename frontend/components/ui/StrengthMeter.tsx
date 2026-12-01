"use client";

interface StrengthMeterProps {
  score: number;
  label: string;
  entropyBits?: number;
}

function getTone(score: number) {
  if (score < 25) return { bar: "bg-rose-500", text: "text-rose-400" };
  if (score < 45) return { bar: "bg-orange-500", text: "text-orange-400" };
  if (score < 68) return { bar: "bg-amber-400", text: "text-amber-300" };
  if (score < 86) return { bar: "bg-sky-400", text: "text-sky-300" };
  return { bar: "bg-emerald-400", text: "text-emerald-300" };
}

export function StrengthMeter({ score, label, entropyBits }: StrengthMeterProps) {
  const clamped = Math.max(0, Math.min(100, score));
  const tone = getTone(clamped);

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between text-xs">
        <span className="text-slate-400 font-medium">Strength Assessment</span>
        <div className="flex items-center gap-3">
          {typeof entropyBits === "number" && (
            <span className="font-mono text-slate-300">{entropyBits.toFixed(1)} bits</span>
          )}
          <span className={`font-semibold ${tone.text}`}>
            {label} ({clamped}/100)
          </span>
        </div>
      </div>
      <div className="h-2 w-full rounded-full bg-slate-800/80 overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-300 ${tone.bar}`}
          style={{ width: `${clamped}%` }}
          role="progressbar"
          aria-valuenow={clamped}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Password strength score"
        />
      </div>
    </div>
  );
}
