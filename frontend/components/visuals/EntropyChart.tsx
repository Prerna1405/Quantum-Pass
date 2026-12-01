"use client";

import {
  Bar,
  BarChart,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { CharacterDistribution } from "@/types/api";

interface CharDistributionChartProps {
  distribution: CharacterDistribution;
}

const COLORS = {
  Uppercase: "#38bdf8",
  Lowercase: "#818cf8",
  Numbers: "#a855f7",
  Special: "#2dd4bf",
};

export function CharDistributionChart({ distribution }: CharDistributionChartProps) {
  const data = [
    { name: "Uppercase", count: distribution.uppercase },
    { name: "Lowercase", count: distribution.lowercase },
    { name: "Numbers", count: distribution.numbers },
    { name: "Special", count: distribution.special },
  ];

  return (
    <div className="h-52 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, left: -22, bottom: 0 }}>
          <XAxis
            dataKey="name"
            stroke="#64748b"
            fontSize={12}
            tickLine={false}
            axisLine={false}
          />
          <YAxis
            allowDecimals={false}
            stroke="#64748b"
            fontSize={11}
            tickLine={false}
            axisLine={false}
          />
          <Tooltip
            cursor={{ fill: "rgba(99, 102, 241, 0.08)" }}
            contentStyle={{
              backgroundColor: "#0b1026",
              borderColor: "rgba(148, 163, 255, 0.2)",
              borderRadius: "10px",
              fontSize: "12px",
              color: "#f1f5f9",
            }}
          />
          <Bar dataKey="count" radius={[6, 6, 0, 0]} maxBarSize={56}>
            {data.map((entry) => (
              <Cell
                key={entry.name}
                fill={COLORS[entry.name as keyof typeof COLORS] || "#38bdf8"}
              />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

interface NibbleHistogramChartProps {
  histogram: number[];
}

export function NibbleHistogramChart({ histogram }: NibbleHistogramChartProps) {
  const data = histogram.map((count, idx) => ({
    bin: idx.toString(16).toUpperCase(),
    count,
  }));

  return (
    <div className="h-56 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, left: -22, bottom: 0 }}>
          <XAxis
            dataKey="bin"
            stroke="#64748b"
            fontSize={11}
            tickLine={false}
            axisLine={false}
          />
          <YAxis
            allowDecimals={false}
            stroke="#64748b"
            fontSize={11}
            tickLine={false}
            axisLine={false}
          />
          <Tooltip
            cursor={{ fill: "rgba(56, 189, 248, 0.08)" }}
            contentStyle={{
              backgroundColor: "#0b1026",
              borderColor: "rgba(148, 163, 255, 0.2)",
              borderRadius: "10px",
              fontSize: "12px",
              color: "#f1f5f9",
            }}
            formatter={(value: number) => [`${value} nibbles`, "Count"]}
            labelFormatter={(label) => `Hex nibble 0x${label}`}
          />
          <Bar dataKey="count" fill="#6366f1" radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
