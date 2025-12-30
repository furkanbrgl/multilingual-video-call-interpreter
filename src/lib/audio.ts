// src/lib/audio.ts

let _audioCtx: AudioContext | null = null;

export function getAudioContext(): AudioContext {
  if (typeof window === "undefined") throw new Error("AudioContext is not available on the server");
  if (_audioCtx) return _audioCtx;

  const AC: typeof AudioContext = (window as any).AudioContext || (window as any).webkitAudioContext;
  _audioCtx = new AC();
  return _audioCtx;
}

export async function resumeAudioContext(ctx?: AudioContext): Promise<void> {
  if (typeof window === "undefined") return;
  const c = ctx ?? getAudioContext();
  if (c.state === "suspended") {
    try {
      await c.resume();
    } catch (e) {
      console.warn("AudioContext resume failed", e);
    }
  }
}

/**
 * Silences an HTMLMediaElement locally without breaking routing.
 * IMPORTANT: This does NOT touch srcObject tracks.
 */
export function silenceMediaElement(el: HTMLMediaElement) {
  if (!el) return;

  el.muted = false;
  el.volume = 0;

  (el as any).playsInline = true;
  el.setAttribute("playsinline", "");

  (el.style as any).position = "fixed";
  (el.style as any).opacity = "0";
  (el.style as any).pointerEvents = "none";
  (el.style as any).width = "1px";
  (el.style as any).height = "1px";
}
