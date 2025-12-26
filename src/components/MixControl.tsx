
// src/components/MixControl.tsx
// Dual gain sliders with dB readouts: Original (remote mic) and Interpreted (Vapi TTS)

import { resumeAudioContext } from '@/lib/audio';

type MixControlProps = {
  originalGain: number;                 // 0.0 — 1.0
  interpretedGain: number;              // 0.0 — 1.0
  onOriginalChange: (v: number) => void;
  onInterpretedChange: (v: number) => void;
  className?: string;                   // optional wrapper class
};

// Convert linear gain [0..1] to dB (20*log10). Clamp 0 to -∞ -> show "mute" or floor (e.g., -60 dB).
export function gainToDb(gain: number, floorDb = -60): string {
  if (gain <= 0) return 'mute';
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
  // Resume AudioContext on first user interaction to avoid autoplay restrictions
  const ensureAudioReady = () => { void resumeAudioContext(); };

  return (
    <div className={`mix-control ${className ?? ''}`}>
      <label>Audio Mix</label>

      {/* Original group */}
      <div className="slider-group" aria-label="Original volume">
        <span>Original</span>
        <input
          type="range"
          min={SLIDER_MIN}
          max={SLIDER_MAX}
          step={SLIDER_STEP}
          value={originalGain}
          aria-valuetext={gainToDb(originalGain)}
          onMouseDown={ensureAudioReady}
          onTouchStart={ensureAudioReady}
          onChange={(e) => onOriginalChange(+e.target.value)}
        />
        <span className="db-readout" title="Original volume (dB)">
          {gainToDb(originalGain)}
        </span>
      </div>

      {/* Interpreted group */}
      <div className="slider-group" aria-label="Interpreted volume">
        <span>Interpreted</span>
        <input
          type="range"
          min={SLIDER_MIN}
          max={SLIDER_MAX}
          step={SLIDER_STEP}
          value={interpretedGain}
          aria-valuetext={gainToDb(interpretedGain)}
          onMouseDown={ensureAudioReady}
          onTouchStart={ensureAudioReady}
          onChange={(e) => onInterpretedChange(+e.target.value)}
        />
        <span className="db-readout" title="Interpreted volume (dB)">
          {gainToDb(interpretedGain)}
        </span>
      </div>
    </div>
  );
}
