"use client";

import { useEffect, useRef } from "react";

/**
 * Restrained orbital & quantum particle backdrop using HTML5 Canvas.
 * Respects prefers-reduced-motion and renders at subtle opacity so typography stays crisp.
 */
export function QuantumCanvas() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let rafId = 0;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.floor(rect.width * dpr));
      canvas.height = Math.max(1, Math.floor(rect.height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener("resize", resize);

    // Deterministic decorative layout for ambient orbital particles (visual only — NEVER used for crypto!)
    const particles = Array.from({ length: 28 }, (_, i) => {
      const angle = (i / 28) * Math.PI * 2;
      const orbit = 0.22 + ((i * 37) % 100) / 360;
      const speed = (i % 2 === 0 ? 1 : -1) * (0.00018 + (i % 5) * 0.00004);
      const size = 1.1 + (i % 3) * 0.55;
      const hue = i % 3 === 0 ? "56, 189, 248" : i % 3 === 1 ? "129, 140, 248" : "192, 132, 252";
      return { angle, orbit, speed, size, hue, alpha: 0.22 + (i % 4) * 0.08 };
    });

    const draw = (time: number) => {
      const w = canvas.getBoundingClientRect().width;
      const h = canvas.getBoundingClientRect().height;
      const cx = w * 0.72;
      const cy = h * 0.48;
      const radiusBase = Math.min(w, h) * 0.85;

      ctx.clearRect(0, 0, w, h);

      // Subtle concentric orbital ellipses
      const rings = [0.24, 0.36, 0.49];
      rings.forEach((factor, idx) => {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate((idx - 1) * 0.38 + (prefersReduced ? 0 : time * 0.00003 * (idx % 2 === 0 ? 1 : -1)));
        ctx.beginPath();
        ctx.ellipse(0, 0, radiusBase * factor, radiusBase * factor * 0.42, 0, 0, Math.PI * 2);
        ctx.strokeStyle =
          idx === 1 ? "rgba(99, 102, 241, 0.16)" : "rgba(56, 189, 248, 0.10)";
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.restore();
      });

      // Ambient particles
      for (const p of particles) {
        const a = p.angle + (prefersReduced ? 0 : time * p.speed);
        const rx = radiusBase * p.orbit;
        const ry = rx * 0.55;
        const x = cx + Math.cos(a) * rx;
        const y = cy + Math.sin(a) * ry;

        ctx.beginPath();
        ctx.arc(x, y, p.size, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${p.hue}, ${p.alpha})`;
        ctx.fill();
      }

      if (!prefersReduced) {
        rafId = window.requestAnimationFrame(draw);
      }
    };

    rafId = window.requestAnimationFrame(draw);

    return () => {
      window.removeEventListener("resize", resize);
      window.cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full opacity-90"
    />
  );
}
