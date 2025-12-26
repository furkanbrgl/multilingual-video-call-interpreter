// src/components/MixGraph.tsx
import React, { useEffect, useMemo, useRef, useState } from "react";

type MixGraphProps = {
  originalStream: MediaStream | null;      // remote mic (optional monitor)
  translatedStream: MediaStream | null;    // remote translated (primary)
  audioCtxRef: React.MutableRefObject<AudioContext | null>;
  audioReady: boolean;                     // TRUE after Start Audio
  onCombinedStream?: (stream: MediaStream) => void;
};

function gainToDb(gain: number): string {
  if (gain <= 0) return "-∞ dB";
  const db = 20 * Math.log10(gain);
  return `${db.toFixed(1)} dB`;
}

function computeRms(an: AnalyserNode | null, buf: Uint8Array): number {
  if (!an) return 0;
  an.getByteTimeDomainData(buf);
  let sum = 0;
  for (let i = 0; i < buf.length; i++) {
    const v = (buf[i] - 128) / 128;
    sum += v * v;
  }
  return Math.sqrt(sum / buf.length);
}

export function MixGraph({
  originalStream,
  translatedStream,
  audioCtxRef,
  audioReady,
  onCombinedStream,
}: MixGraphProps) {
  // default: translated ON, original OFF
  const [playOriginal, setPlayOriginal] = useState(false);

  const [origGain, setOrigGain] = useState(0.25);
  const [trGain, setTrGain] = useState(0.9);

  const [origRms, setOrigRms] = useState(0);
  const [trRms, setTrRms] = useState(0);

  const destinationRef = useRef<MediaStreamAudioDestinationNode | null>(null);

  const origSrcRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const trSrcRef = useRef<MediaStreamAudioSourceNode | null>(null);

  const origGainRef = useRef<GainNode | null>(null);
  const trGainRef = useRef<GainNode | null>(null);

  const origAnalyserRef = useRef<AnalyserNode | null>(null);
  const trAnalyserRef = useRef<AnalyserNode | null>(null);

  const rafRef = useRef<number>(0);
  const meterBuf = useMemo(() => new Uint8Array(512), []);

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

    if (!destinationRef.current) {
      destinationRef.current = ctx.createMediaStreamDestination();
      onCombinedStream?.(destinationRef.current.stream);
    }

    const chain = (stream: MediaStream | null | undefined, which: "orig" | "tr") => {
      if (!stream?.getAudioTracks?.().length) return;

      const src = ctx.createMediaStreamSource(stream);
      const gain = ctx.createGain();
      const an = ctx.createAnalyser();
      an.fftSize = 1024;

      src.connect(gain);
      gain.connect(an);
      an.connect(destinationRef.current!);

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
      setOrigRms(computeRms(origAnalyserRef.current, meterBuf));
      setTrRms(computeRms(trAnalyserRef.current, meterBuf));
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafRef.current);
      tearDown();
    };
  }, [audioReady, originalStream, translatedStream, onCombinedStream, playOriginal, origGain, trGain, meterBuf, audioCtxRef]);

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
          <input
            type="checkbox"
            checked={playOriginal}
            onChange={(e) => setPlayOriginal(e.target.checked)}
          />
          Monitor original (optional)
        </label>
      </div>

      <Row
        title="Translated (remote)"
        gain={trGain}
        onGain={setTrGain}
        db={gainToDb(trGain)}
        rms={trRms}
        hint={translatedStream ? "present" : "missing"}
      />

      <Row
        title="Original (remote)"
        gain={origGain}
        onGain={setOrigGain}
        db={gainToDb(playOriginal ? origGain : 0)}
        rms={origRms}
        hint={originalStream ? (playOriginal ? "present" : "muted") : "missing"}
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
  const pct = Math.min(100, Math.max(0, Math.round(rms * 100)));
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
          <div style={{ width: `${pct}%`, height: "100%", background: "#4ade80" }} />
        </div>
        <div style={{ width: 20, textAlign: "right", fontSize: 11 }}>{pct}%</div>
      </div>
    </div>
  );
}

export default MixGraph;
