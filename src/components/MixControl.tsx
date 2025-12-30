// src/components/MixControl.tsx
import React from "react";
import { resumeAudioContext } from "@/lib/audio";

type MixControlProps = {
  originalGain: number;
  interpretedGain: number;
  onOriginalChange: (v: number) => void;
  onInterpretedChange: (v: number) => void;
  className?: string;
};

export function gainToDb(gain: number, floorDb = -60): string {
  if (gain <= 0) return "mute";
  const db = 20 * Math.log10(gain);
  return db < floorDb ? `${floorDb} dB` : `${db.toFixed(1)} dB`;
}

const SLIDER_MIN = 0;
const SLIDER_MAX = 1;
const SLIDER_STEP = 0.05;

export default function MixControl({
  originalGain,
  interpretedGain,
  onOriginalChange,
  onInterpretedChange,
  className,
}: MixControlProps) {
  const ensureAudioReady = () => {
    // Best-effort: unlock AudioContext on any user gesture
    void resumeAudioContext();
  };

  const gestureHandlers = {
    onPointerDown: ensureAudioReady,
    onTouchStart: ensureAudioReady,
    onMouseDown: ensureAudioReady,
  } as const;

  return (
    <div className={`mix-control ${className ?? ""}`}>
      <label>Audio Mix</label>

      <div className="slider-group" aria-label="Original volume">
        <span>Original</span>
        <input
          type="range"
          min={SLIDER_MIN}
          max={SLIDER_MAX}
          step={SLIDER_STEP}
          value={originalGain}
          aria-valuetext={gainToDb(originalGain)}
          {...gestureHandlers}
          onChange={(e) => onOriginalChange(+e.target.value)}
        />
        <span className="db-readout" title="Original volume (dB)">
          {gainToDb(originalGain)}
        </span>
      </div>

      <div className="slider-group" aria-label="Interpreted volume">
        <span>Interpreted</span>
        <input
          type="range"
          min={SLIDER_MIN}
          max={SLIDER_MAX}
          step={SLIDER_STEP}
          value={interpretedGain}
          aria-valuetext={gainToDb(interpretedGain)}
          {...gestureHandlers}
          onChange={(e) => onInterpretedChange(+e.target.value)}
        />
        <span className="db-readout" title="Interpreted volume (dB)">
          {gainToDb(interpretedGain)}
        </span>
      </div>
    </div>
  );
}
