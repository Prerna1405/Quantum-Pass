import type { ReactNode } from "react";

type BadgeVariant = "neutral" | "blue" | "purple" | "emerald" | "amber" | "rose";

const VARIANT_CLASSES: Record<BadgeVariant, string> = {
  neutral: "bg-slate-800/70 text-slate-300 border-slate-700/70",
  blue: "bg-sky-500/10 text-sky-300 border-sky-500/30",
  purple: "bg-purple-500/10 text-purple-300 border-purple-500/30",
  emerald: "bg-emerald-500/10 text-emerald-300 border-emerald-500/30",
  amber: "bg-amber-500/10 text-amber-300 border-amber-500/30",
  rose: "bg-rose-500/10 text-rose-300 border-rose-500/30",
};

interface BadgeProps {
  children: ReactNode;
  variant?: BadgeVariant;
  className?: string;
}

export function Badge({ children, variant = "neutral", className = "" }: BadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium tracking-wide ${VARIANT_CLASSES[variant]} ${className}`}
    >
      {children}
    </span>
  );
}
