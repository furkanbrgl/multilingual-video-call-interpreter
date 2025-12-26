
// src/components/LatencyBadge.tsx
import React from "react";

type Props = {
  p50?: number;          // ms
  p90?: number;          // ms
  sampleSize: number;    // number of samples
  label?: string;        // "Leg A"/"Leg B"
};

export default function LatencyBadge({ p50, p90, sampleSize, label }: Props) {
  const fmt = (v?: number) => (v === undefined ? "—" : `${Math.round(v)} ms`);

  return (
    <div
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 8,
        padding: "4px 8px",
        borderRadius: 6,
        background: "#f1f5f9",
        color: "#334155",
        fontSize: 12,
      }}
      aria-label="Latency stats"
    >
      {label && <strong style={{ fontWeight: 600 }}>{label}</strong>}
      <span>P50: {fmt(p50)}</span>
      <span>P90: {fmt(p90)}</span>
      <span>n={sampleSize}</span>
    </div>
  );
}
