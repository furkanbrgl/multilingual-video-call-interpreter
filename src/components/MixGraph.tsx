// src/components/MixGraph.tsx
import React, { useEffect, useMemo, useRef, useState } from "react";

type MixGraphProps = {
  originalStream: MediaStream | null;
  translatedStream: MediaStream | null;
  audioCtxRef: React.MutableRefObject<AudioContext | null>;
  audioReady: boolean;
};

function gainToDb(gain: number): string {
  if (gain <= 0) return "-∞ dB";
  const db = 20 * Math.log10(gain);
  return `${db.toFixed(1)} dB`;
}

function computeRms(an: AnalyserNode | null, buf: Float32Array): number {
  if (!an) return 0;
  an.getFloatTimeDomainData(buf);
  let sum = 0;
  for (let i = 0; i < buf.length; i++) {
    const v = buf[i];
    sum += v * v;
  }
  return Math.sqrt(sum / buf.length);
}

function trackHint(stream: MediaStream | null) {
  const t = stream?.getAudioTracks?.()?.[0];
  if (!t) return "missing";
  const ended = t.readyState !== "live";
  const muted = (t as any).muted === true;
  const enabled = t.enabled !== false;
  if (ended) return "ended";
  if (!enabled) return "disabled";
  if (muted) return "muted";
  return "present";
}

export function MixGraph({ originalStream, translatedStream, audioCtxRef, audioReady }: MixGraphProps) {
  const [playOriginal, setPlayOriginal] = useState(false);

  const [origGain, setOrigGain] = useState(0.25);
  const [trGain, setTrGain] = useState(0.9);

  const [origRms, setOrigRms] = useState(0);
  const [trRms, setTrRms] = useState(0);

  const origSrcRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const trSrcRef = useRef<MediaStreamAudioSourceNode | null>(null);

  const origGainRef = useRef<GainNode | null>(null);
  const trGainRef = useRef<GainNode | null>(null);

  const origAnalyserRef = useRef<AnalyserNode | null>(null);
  const trAnalyserRef = useRef<AnalyserNode | null>(null);

  const rafRef = useRef<number>(0);
  const meterBuf = useMemo(() => new Float32Array(1024), []);

  useEffect(() => {
    const ctx = audioCtxRef.current;
    if (!audioReady || !ctx || ctx.state !== "running") return;

    const tearDown = () => {
      [origSrcRef, trSrcRef].forEach((r) => {
        try { r.current?.disconnect(); } catch {}
        r.current = null;
      });
      [origGainRef, trGainRef].forEach((r) => {
        try { r.current?.disconnect(); } catch {}
        r.current = null;
      });
      [origAnalyserRef, trAnalyserRef].forEach((r) => {
        try { r.current?.disconnect(); } catch {}
        r.current = null;
      });
    };

    tearDown();

    const chain = (stream: MediaStream | null | undefined, which: "orig" | "tr") => {
      const track = stream?.getAudioTracks?.()?.[0];
      if (!track) return;

      try { track.enabled = true; } catch {}

      const src = ctx.createMediaStreamSource(stream!);
      const gain = ctx.createGain();
      const an = ctx.createAnalyser();
      an.fftSize = 2048;

      src.connect(gain);
      gain.connect(an);

      // Only connect to destination through analyser (keeps your current behavior)
      an.connect(ctx.destination);

      if (which === "orig") {
        origSrcRef.current = src;
        origGainRef.current = gain;
        origAnalyserRef.current = an;
        gain.gain.value = playOriginal ? origGain : 0;
      } else {
        trSrcRef.current = src;
        trGainRef.current = gain;
        trAnalyserRef.current = an;
        gain.gain.value = trGain;
      }
    };

    chain(originalStream, "orig");
    chain(translatedStream, "tr");

    const tick = () => {
      const o = computeRms(origAnalyserRef.current, meterBuf);
      const t = computeRms(trAnalyserRef.current, meterBuf);

      // Small floor to make very quiet signals visible
      setOrigRms(o);
      setTrRms(t);

      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafRef.current);
      tearDown();
    };
  }, [audioReady, originalStream, translatedStream, playOriginal, origGain, trGain, meterBuf, audioCtxRef]);

  useEffect(() => {
    if (origGainRef.current) origGainRef.current.gain.value = playOriginal ? origGain : 0;
  }, [origGain, playOriginal]);

  useEffect(() => {
    if (trGainRef.current) trGainRef.current.gain.value = trGain;
  }, [trGain]);

  const ctx = audioCtxRef.current;
  const ctxStatus =
    !ctx ? "AudioContext: not created"
      : ctx.state === "suspended" ? "AudioContext: suspended (click Start Audio)"
      : "AudioContext: running";

  return (
    <div style={{ border: "1px solid #333", borderRadius: 8, padding: 12 }}>
      <div style={{ display: "flex", justifyContent: "space-between", gap: 12, marginBottom: 8 }}>
        <div style={{ fontSize: 12, opacity: 0.8 }}>{ctxStatus}</div>
        <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 12 }}>
          <input type="checkbox" checked={playOriginal} onChange={(e) => setPlayOriginal(e.target.checked)} />
          Monitor original (optional)
        </label>
      </div>

      <Row
        title="Translated (remote)"
        gain={trGain}
        onGain={setTrGain}
        db={gainToDb(trGain)}
        rms={trRms}
        hint={trackHint(translatedStream)}
      />

      <Row
        title="Original (remote)"
        gain={origGain}
        onGain={setOrigGain}
        db={gainToDb(playOriginal ? origGain : 0)}
        rms={origRms}
        hint={playOriginal ? trackHint(originalStream) : (originalStream ? "muted" : "missing")}
        disabled={!playOriginal}
      />
    </div>
  );
}

type RowProps = {
  title: string;
  gain: number;
  onGain: (v: number) => void;
  db: string;
  rms: number;
  hint?: string;
  disabled?: boolean;
};

function Row({ title, gain, onGain, db, rms, hint, disabled }: RowProps) {
  // Convert RMS (0..~1) into a more visible % for speech
  // Speech RMS often ~0.01–0.1, so scale for UI.
  const scaled = Math.min(1, rms * 8);
  const pct = Math.min(100, Math.max(0, Math.round(scaled * 100)));

  return (
    <div style={{ display: "grid", gridTemplateColumns: "160px 1fr 90px 90px", gap: 8, alignItems: "center", marginTop: 8 }}>
      <div style={{ fontWeight: 600 }}>
        {title} <span style={{ fontSize: 11, opacity: 0.6 }}>{hint ? `(${hint})` : ""}</span>
      </div>

      <input
        type="range"
        min={0}
        max={1}
        step={0.05}
        value={gain}
        disabled={disabled}
        onChange={(e) => onGain(parseFloat(e.target.value))}
      />

      <div style={{ fontVariantNumeric: "tabular-nums" }}>{db}</div>

      <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
        <div style={{ width: 60, height: 8, background: "#222", borderRadius: 4, overflow: "hidden" }}>
          <div style={{ width: `${pct}%`, height: "100%" }} />
        </div>
        <div style={{ width: 20, textAlign: "right", fontSize: 11 }}>{pct}%</div>
      </div>
    </div>
  );
}

export default MixGraph;
