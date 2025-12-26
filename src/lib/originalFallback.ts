import type { Room, RemoteParticipant, RemoteTrackPublication } from "livekit-client";
import { RemoteAudioTrack, RoomEvent, Track } from "livekit-client";

/**
 * Builds a hidden <audio> rendering only remote MIC audio and returns captureStream() MediaStream if supported.
 * Keeps attachments updated as participants join/leave.
 */
export async function buildOriginalFallback(room: Room): Promise<MediaStream | null> {
  if (!room) return null;

  const audioEl = document.createElement("audio");
  audioEl.muted = false;
  audioEl.playsInline = true;
  audioEl.style.position = "fixed";
  audioEl.style.opacity = "0";
  audioEl.style.pointerEvents = "none";
  audioEl.dataset.fallback = "original";
  document.body.appendChild(audioEl);

  const isMicPub = (pub?: RemoteTrackPublication | null) =>
    !!pub &&
    pub.kind === "audio" &&
    pub.source === Track.Source.Microphone &&
    !/interpreter|agent/i.test(pub.trackName ?? "");

  const attachPub = (pub?: RemoteTrackPublication | null) => {
    if (!isMicPub(pub)) return;
    const track = (pub!.audioTrack ?? null) as RemoteAudioTrack | null;
    if (!track) return;
    try { track.attach(audioEl); } catch (e) { console.warn("[originalFallback] attach failed", e); }
  };

  const detachPub = (pub?: RemoteTrackPublication | null) => {
    if (!isMicPub(pub)) return;
    const track = (pub!.audioTrack ?? null) as RemoteAudioTrack | null;
    if (!track) return;
    try { track.detach(audioEl); } catch {}
  };

  // Attach existing remote MIC tracks
  try {
    for (const [, p] of room.remoteParticipants.entries()) {
      for (const [, pub] of p.audioTrackPublications.entries()) {
        attachPub(pub);
      }
    }
  } catch (e) {
    console.warn("[originalFallback] initial attach failed", e);
  }

  const onTrackSubscribed = (_track: any, pub: RemoteTrackPublication, _participant: RemoteParticipant) => attachPub(pub);
  const onTrackUnsubscribed = (_track: any, pub: RemoteTrackPublication, _participant: RemoteParticipant) => detachPub(pub);

  room.on(RoomEvent.TrackSubscribed, onTrackSubscribed);
  room.on(RoomEvent.TrackUnsubscribed, onTrackUnsubscribed);

  try {
    await audioEl.play();
  } catch {
    // will start after user gesture (Start Audio)
  }

  const canCapture = typeof (audioEl as any).captureStream === "function";
  if (canCapture) {
    return (audioEl as any).captureStream() as MediaStream;
  }

  // Cleanup if captureStream not supported (otherwise caller still uses element)
  room.off(RoomEvent.TrackSubscribed, onTrackSubscribed);
  room.off(RoomEvent.TrackUnsubscribed, onTrackUnsubscribed);
  try { audioEl.remove(); } catch {}

  return null;
}
