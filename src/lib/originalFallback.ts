// src/lib/originalFallback.ts
import {
  Room,
  RoomEvent,
  Track,
  RemoteParticipant,
  RemoteTrackPublication,
} from "livekit-client";

/**
 * Build a fallback "originalStream" when videoEl.captureStream() is unavailable/unreliable.
 *
 * Goal:
 * - Capture ONLY remote microphone audio (original, non-translated)
 * - Avoid capturing translated tracks (e.g. "interp", "translated")
 * - Avoid capturing local mic (local isn't in remoteParticipants anyway)
 *
 * Returns:
 * - MediaStream containing remote mic audio, or null if not available
 */
export async function buildOriginalFallback(room: Room): Promise<MediaStream | null> {
  if (!room) return null;

  // Reuse a singleton per-room (so repeated calls don't create many elements/listeners)
  const KEY = "__origFallbackSingleton__";
  const existing = (room as any)[KEY] as
    | { stream: MediaStream | null; stop: () => void }
    | undefined;
  if (existing?.stream) return existing.stream;

  // Hidden audio element used as the capture source
  const audioEl = document.createElement("audio");
  audioEl.style.position = "fixed";
  audioEl.style.opacity = "0";
  audioEl.style.pointerEvents = "none";
  audioEl.style.width = "1px";
  audioEl.style.height = "1px";
  audioEl.muted = true; // Muted to prevent audio playback - captureStream works with muted elements
  (audioEl as any).playsInline = true;
  audioEl.autoplay = true;
  audioEl.controls = false;

  document.body.appendChild(audioEl);

  // Track currently attached
  let attachedPub: RemoteTrackPublication | null = null;

  // Helper: exclude translated tracks by name (your published translation track names)
  const isInterpreterTrackName = (name?: string | null) => {
    const n = (name || "").toLowerCase();
    return (
      n.includes("interp") ||
      n.includes("translated") ||
      n.includes("translation") ||
      n.includes("vapi") ||
      n.includes("tts")
    );
  };

  // Helper: choose "best" remote microphone publication
  const findBestRemoteMicPub = (): RemoteTrackPublication | null => {
    // Two-party: pick the first remote participant that has a subscribed mic track
    for (const p of room.remoteParticipants.values()) {
      const pubs = p.audioTrackPublications
        ? Array.from(p.audioTrackPublications.values())
        : [];

      // Prefer subscribed mic with an actual track
      const best =
        pubs.find(
          (pub) =>
            pub.source === Track.Source.Microphone &&
            !isInterpreterTrackName(pub.trackName) &&
            pub.isSubscribed &&
            pub.audioTrack
        ) ||
        pubs.find(
          (pub) =>
            pub.source === Track.Source.Microphone &&
            !isInterpreterTrackName(pub.trackName) &&
            pub.audioTrack
        ) ||
        null;

      if (best) return best;
    }
    return null;
  };

  const detachCurrent = () => {
    if (!attachedPub?.track) return;
    try {
      attachedPub.track.detach(audioEl);
    } catch {}
    attachedPub = null;
  };

  const attachBest = async () => {
    const pub = findBestRemoteMicPub();
    if (!pub?.audioTrack) {
      detachCurrent();
      try {
        audioEl.srcObject = null;
      } catch {}
      return;
    }

    // If same pub already attached, nothing to do
    if (attachedPub?.trackSid && attachedPub.trackSid === pub.trackSid) return;

    // Detach old track
    detachCurrent();

    // Attach new mic track
    try {
      pub.audioTrack.attach(audioEl);
      attachedPub = pub;
    } catch (e) {
      console.warn("[originalFallback] attach failed", e);
      attachedPub = null;
      return;
    }

    // Ensure it plays (Start Audio already happened, so this should succeed)
    try {
      await audioEl.play();
    } catch {}
  };

  // Set up room listeners so fallback stays correct as tracks change
  const onParticipantConnected = (_p: RemoteParticipant) => void attachBest();
  const onParticipantDisconnected = (_p: RemoteParticipant) => void attachBest();
  const onTrackSubscribed = (_track: any, _pub: RemoteTrackPublication) => void attachBest();
  const onTrackUnsubscribed = (_track: any, _pub: RemoteTrackPublication) => void attachBest();
  const onTrackPublished = (_pub: RemoteTrackPublication, _p: RemoteParticipant) => void attachBest();
  const onTrackUnpublished = (_pub: RemoteTrackPublication, _p: RemoteParticipant) => void attachBest();

  room.on(RoomEvent.ParticipantConnected, onParticipantConnected);
  room.on(RoomEvent.ParticipantDisconnected, onParticipantDisconnected);
  room.on(RoomEvent.TrackSubscribed, onTrackSubscribed);
  room.on(RoomEvent.TrackUnsubscribed, onTrackUnsubscribed);
  room.on(RoomEvent.TrackPublished, onTrackPublished);
  room.on(RoomEvent.TrackUnpublished, onTrackUnpublished);

  const stop = () => {
    try {
      room.off(RoomEvent.ParticipantConnected, onParticipantConnected);
      room.off(RoomEvent.ParticipantDisconnected, onParticipantDisconnected);
      room.off(RoomEvent.TrackSubscribed, onTrackSubscribed);
      room.off(RoomEvent.TrackUnsubscribed, onTrackUnsubscribed);
      room.off(RoomEvent.TrackPublished, onTrackPublished);
      room.off(RoomEvent.TrackUnpublished, onTrackUnpublished);
    } catch {}

    detachCurrent();

    try {
      audioEl.pause();
    } catch {}
    try {
      audioEl.srcObject = null;
    } catch {}
    try {
      audioEl.remove();
    } catch {}

    (room as any)[KEY] = undefined;
  };

  // Cleanup when room disconnects
  const onDisconnected = () => stop();
  room.once(RoomEvent.Disconnected, onDisconnected);

  // Initial attach attempt
  await attachBest();

  // Capture stream from audio element
  const canCapture = typeof (audioEl as any).captureStream === "function";
  if (!canCapture) {
    // No captureStream available -> cleanup
    stop();
    return null;
  }

  let stream: MediaStream | null = null;
  try {
    stream = (audioEl as any).captureStream() as MediaStream;
  } catch (e) {
    console.warn("[originalFallback] captureStream failed", e);
    stream = null;
  }

  // If we got a stream but no audio track yet, we still return it; it will “come alive”
  // once the remote mic attaches/plays.
  if (!stream) {
    stop();
    return null;
  }

  // Store singleton
  (room as any)[KEY] = { stream, stop };

  return stream;
}
