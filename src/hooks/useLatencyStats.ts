
// src/hooks/useLatencyStats.ts
// Rolling latency stats with p50/p90/mean/min/max for recent turns.
// - Robust: ignores invalid values (negative/NaN/undefined)
// - Flexible: clear() and setWindowSize(), recomputes stats on window changes
// - Efficient for small windows (≤100): sort per update is fine

import { useCallback, useMemo, useRef, useState } from 'react';

export type LatencyStats = {
  p50?: number;
  p90?: number;
  mean?: number;
  min?: number;
  max?: number;
  n: number;
};

export function useLatencyStats(initialWindowSize = 50) {
  const windowSizeRef = useRef<number>(initialWindowSize);
  const bufferRef = useRef<number[]>([]);
  const [stats, setStats] = useState<LatencyStats>({ n: 0 });

  const recompute = useCallback(() => {
    const buf = bufferRef.current;
    const sorted = [...buf].sort((a, b) => a - b);

    const q = (p: number): number | undefined => {
      if (!sorted.length) return undefined;
      const idx = Math.max(0, Math.min(sorted.length - 1, Math.floor(p * (sorted.length - 1))));
      return sorted[idx];
    };

    let sum = 0;
    let min = Infinity;
    let max = -Infinity;
    for (const v of sorted) {
      sum += v;
      if (v < min) min = v;
      if (v > max) max = v;
    }

    setStats({
      p50: q(0.5),
      p90: q(0.9),
      mean: sorted.length ? sum / sorted.length : undefined,
      min: sorted.length ? min : undefined,
      max: sorted.length ? max : undefined,
      n: sorted.length,
    });
  }, []);

  const record = useCallback((ms?: number) => {
    // Ignore invalid latencies
    if (ms === undefined || ms === null || !isFinite(ms) || ms < 0) return;

    const ws = windowSizeRef.current;
    const buf = bufferRef.current;
    buf.push(ms);
    if (buf.length > ws) buf.shift();

    recompute();
  }, [recompute]);

  const clear = useCallback(() => {
    bufferRef.current = [];
    setStats({ n: 0 });
  }, []);

  const setWindowSize = useCallback((size: number) => {
    if (!Number.isInteger(size) || size < 1) return;
    windowSizeRef.current = size;

    // Trim buffer to newest `size` samples
    const buf = bufferRef.current;
    if (buf.length > size) {
      bufferRef.current = buf.slice(buf.length - size);
    }
    recompute();
  }, [recompute]);

  return useMemo(
    () => ({ stats, record, clear, setWindowSize }),
    [stats, record, clear, setWindowSize]
  );
}
