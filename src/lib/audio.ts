
// src/lib/audio.ts
// Audio helpers for LiveKit + interpreter mix (WebRTC + WebAudio)

/** Singleton AudioContext (lazily created). */
let _audioCtx: AudioContext | null = null;

export function getAudioContext(): AudioContext {
  if (typeof window === 'undefined') {
    // SSR guard: AudioContext is browser-only
    throw new Error('AudioContext is not available on the server');
  }
  if (_audioCtx) return _audioCtx;
  const AC: typeof AudioContext = (window as any).AudioContext || (window as any).webkitAudioContext;
  _audioCtx = new AC();
  return _audioCtx!;
}

/**
 * Some browsers (iOS Safari, Chrome with autoplay restrictions) require a user gesture
 * before audio can play. Call this once on user interaction (e.g., first button click).
 */
export async function resumeAudioContext(): Promise<void> {
  if (typeof window === 'undefined') return;
  const ctx = getAudioContext();
  if (ctx.state === 'suspended') {
    try {
      await ctx.resume();
    } catch (e) {
      console.warn('AudioContext resume failed', e);
    }
  }
}

/** Create a playable <audio> element with sane defaults. */
export function createAudioElement(src?: string): HTMLAudioElement {
  const el = new Audio(src);
  el.autoplay = true;
  // playsInline is not typed on HTMLAudioElement in TS; safe cast or attribute:
  (el as any).playsInline = true; // important on iOS
  el.setAttribute('playsinline', ''); // attribute alternative
  el.crossOrigin = 'anonymous'; // safe default if you later stream from a URL
  el.controls = false;
  return el;
}

/** Safe connect/disconnect helpers for WebAudio nodes. */
export function connectAudioNodes(
  source: AudioNode,
  destination: AudioNode | AudioDestinationNode
): void {
  try { source.connect(destination); } catch { /* no-op */ }
}
export function disconnectAudioNode(node: AudioNode): void {
  try { node.disconnect(); } catch { /* no-op */ }
}

/** Clamp and assign element volume (0..1). Prefer this over WebAudio for simple gain. */
export function setElementVolume(el: HTMLMediaElement | null, gain: number) {
  if (!el) return;
  const g = Math.max(0, Math.min(1, gain));
  el.volume = g;
}

/** Build a MediaStream from a MediaStreamTrack (useful for routing mic tracks to external SDKs). */
export function streamFromTrack(track: MediaStreamTrack): MediaStream {
  return new MediaStream([track]);
}

/**
 * WebRTC audio constraints (AEC/NS/AGC).
 * NOTE: Some UAs ignore `sampleRate` / `channelCount` on getUserMedia; they are optional here.
 * If you want to force them, pass overrides (e.g., { sampleRate: 48000, channelCount: 1 }).
 */
export function getWebRTCAudioConstraints(
  overrides?: Partial<MediaTrackConstraints>
): MediaTrackConstraints {
  const base: MediaTrackConstraints = {
    echoCancellation: true,
    noiseSuppression: true,
    autoGainControl: true,
    // latency: { ideal: 0 }, // uncomment if you experiment with capture latency hints
  };
  return { ...base, ...(overrides || {}) };
}

/* =========================
   Optional: WebAudio helpers
   ========================= */

/** Create a GainNode for advanced mixing (if you ever route PCM through WebAudio). */
export function createGainNode(initialGain = 1.0): GainNode {
  const ctx = getAudioContext();
  const gainNode = ctx.createGain();
  gainNode.gain.value = initialGain;
  return gainNode;
}

/**
 * Connect a MediaStream (e.g., microphone or PCM) to destination via a GainNode.
 * Returns { sourceNode, gainNode } so you can adjust gain in real time.
 */
export function connectStreamWithGain(
  stream: MediaStream,
  destination: AudioNode | AudioDestinationNode = getAudioContext().destination,
  initialGain = 1.0
): { sourceNode: MediaStreamAudioSourceNode; gainNode: GainNode } {
  const ctx = getAudioContext();
  const src = ctx.createMediaStreamSource(stream);
  const gain = createGainNode(initialGain);
  connectAudioNodes(src, gain);
  connectAudioNodes(gain, destination);
  return { sourceNode: src, gainNode: gain };
}

/** Detach and remove an audio element safely. */
export function destroyAudioElement(el: HTMLAudioElement | null) {
  if (!el) return;
  try {
    el.pause();
    el.src = '';
    el.removeAttribute('src');
    el.load();
  } catch { /* no-op */ }
  try { el.remove(); } catch { /* no-op */ }
}
