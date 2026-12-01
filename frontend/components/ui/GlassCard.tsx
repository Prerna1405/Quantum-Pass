import type { ReactNode } from "react";

interface GlassCardProps {
  children: ReactNode;
  className?: string;
  hover?: boolean;
  id?: string;
}

export function GlassCard({ children, className = "", hover = false, id }: GlassCardProps) {
  return (
    <div
      id={id}
      className={`glass-panel rounded-2xl ${hover ? "glass-panel-hover" : ""} ${className}`}
    >
      {children}
    </div>
  );
}
