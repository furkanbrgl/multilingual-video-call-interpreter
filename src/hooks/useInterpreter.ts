
import { useEffect, useRef, useState } from 'react';
import {
  Room,
  RemoteParticipant,
  Track,
  TrackPublication,
  LocalTrackPublication,
  ParticipantEvent,
  RoomEvent,
} from 'livekit-client';
import { resumeAudioContext, createAudioElement, destroyAudioElement, streamFromTrack } from '@/lib/audio';
import Vapi from '@vapi-ai/web';

export interface UseInterpreterOptions {
  room: Room | null;
  localLanguage: string;
  remoteLanguage: string;
  remoteParticipantId?: string;
  assistantIdLegA: string; // Local -> Remote
  assistantIdLegB: string; // Remote -> Local
  /** Latency sample callback: we call this for each leg with measured ms */
  onLatency?: (direction: 'localToRemote' | 'remoteToLocal', ms: number) => void;
}

export interface VapiCall {
  id: string;
  audioEl: HTMLAudioElement;
  end: () => void;
}

/** Find first local mic track */
function getLocalAudioTrack(room: Room): MediaStreamTrack | null {
  for (const pub of room.localParticipant.audioTracks.values() as Iterable<LocalTrackPublication>) {
    if (pub.audioTrack?.mediaStreamTrack) return pub.audioTrack.mediaStreamTrack;
  }
  return null;
}

/** Get a remote participant by identity (or first available) */
function getRemote(room: Room, remoteIdentity?: string): RemoteParticipant | undefined {
  if (remoteIdentity) {
    return Array.from(room.remoteParticipants.values()).find((p) => p.identity === remoteIdentity);
  }
  return Array.from(room.remoteParticipants.values())[0];
}

/** Find first remote mic track (if already subscribed) */
function getRemoteAudioTrackIfPresent(remote?: RemoteParticipant): MediaStreamTrack | null {
  if (!remote) return null;
  for (const pub of remote.audioTrackPublications.values() as Iterable<TrackPublication>) {
    if (pub.audioTrack?.mediaStreamTrack) return pub.audioTrack.mediaStreamTrack;
  }
  return null;
}

function waitForRemoteAudioTrack(
  room: Room,
  remoteIdentity?: string,
  timeoutMs = 5000,
): Promise<MediaStreamTrack | null> {
  return new Promise((resolve) => {
    const remote = getRemote(room, remoteIdentity);
    const existing = getRemoteAudioTrackIfPresent(remote);
    if (existing) return resolve(existing);
    if (!remote) return resolve(null);

    let finished = false;
    let timer: ReturnType<typeof setTimeout> | null = null;

    const onTrackSubscribed = (track: Track) => {
      if (finished) return;
      if (track.kind === 'audio' && track.mediaStreamTrack) {
        finished = true;
        remote.off(ParticipantEvent.TrackSubscribed, onTrackSubscribed);
        if (timer) clearTimeout(timer);
        room.off(RoomEvent.ParticipantDisconnected, onRemoteDisconnected);
        resolve(track.mediaStreamTrack);
      }
    };

    const onRemoteDisconnected = (p: RemoteParticipant) => {
      if (finished) return;
      if (remote && p.sid === remote.sid) {
        finished = true;
        remote.off(ParticipantEvent.TrackSubscribed, onTrackSubscribed);
        if (timer) clearTimeout(timer);
        room.off(RoomEvent.ParticipantDisconnected, onRemoteDisconnected);
        resolve(null);
      }
    };

    remote?.on(ParticipantEvent.TrackSubscribed, onTrackSubscribed);
    room.on(RoomEvent.ParticipantDisconnected, onRemoteDisconnected);

    timer = setTimeout(() => {
      if (finished) return;
      finished = true;
      remote?.off(ParticipantEvent.TrackSubscribed, onTrackSubscribed);
      room.off(RoomEvent.ParticipantDisconnected, onRemoteDisconnected);
      resolve(null);
    }, timeoutMs);
  });
}

/** MixGraph types */
type MixGraph = {
  ctx: AudioContext;
  originalGain: GainNode; // "original" = remote mic stream
  legAGain: GainNode; // Local->Remote interpreted audio
  legBGain: GainNode; // Remote->Local interpreted audio
  destination: MediaStreamAudioDestinationNode;
  mixOutEl: HTMLAudioElement | null;
  originalNode?: MediaStreamAudioSourceNode;
  legANode?: MediaStreamAudioSourceNode;
  legBNode?: MediaStreamAudioSourceNode;
};

export function useInterpreter(options: UseInterpreterOptions) {
  const [isInterpreting, setIsInterpreting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const callLocalToRemoteRef = useRef<VapiCall | null>(null);
  const callRemoteToLocalRef = useRef<VapiCall | null>(null);

  // Captions store
  const [transcripts, setTranscripts] = useState<{ role: 'user' | 'assistant'; text: string }[]>([]);

  // Legacy audio element refs (if you still tweak HTMLAudioElement.volume)
  const interpretedAudioEls = {
    legLocalToRemote: useRef<HTMLAudioElement | null>(null),
    legRemoteToLocal: useRef<HTMLAudioElement | null>(null),
  };

  // MixGraph
  const mixRef = useRef<MixGraph | null>(null);
  const ensureMixGraph = () => {
    if (mixRef.current) return mixRef.current;

    const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
    const originalGain = ctx.createGain();
    const legAGain = ctx.createGain();
    const legBGain = ctx.createGain();

    const destination = ctx.createMediaStreamDestination();
    originalGain.connect(destination);
    legAGain.connect(destination);
    legBGain.connect(destination);

    // Single output element for the mixed stream
    const mixOutEl = createAudioElement();
    mixOutEl.srcObject = destination.stream;
    mixOutEl.play().catch(() => {});

    mixRef.current = { ctx, originalGain, legAGain, legBGain, destination, mixOutEl };
    return mixRef.current;
  };

  // Public: attach "original" stream (remote mic) into MixGraph
  const attachOriginalStream = (stream: MediaStream) => {
    const mix = ensureMixGraph();
    if (mix.originalNode) try { mix.originalNode.disconnect(); } catch {}
    mix.originalNode = mix.ctx.createMediaStreamSource(stream);
    mix.originalNode.connect(mix.originalGain);
  };

  // Public: blend control (0=only interpreter, 1=only original)
  const setMix = (originalLevel: number) => {
    const mix = ensureMixGraph();
    const clamped = Math.max(0, Math.min(1, originalLevel));
    const interpLevel = 1 - clamped;
    mix.originalGain.gain.setTargetAtTime(clamped, mix.ctx.currentTime, 0.015);
    mix.legAGain.gain.setTargetAtTime(interpLevel, mix.ctx.currentTime, 0.015);
    mix.legBGain.gain.setTargetAtTime(interpLevel, mix.ctx.currentTime, 0.015);
  };

  /** Start one Vapi leg using ephemeral public token + latency taps */
  async function startVapiLeg(cfg: {
    assistantId: string;
    fromLanguage: string;
    toLanguage: string;
    direction: 'localToRemote' | 'remoteToLocal';
  }): Promise<VapiCall> {
    const { assistantId, fromLanguage, toLanguage, direction } = cfg;

    // 1) get ephemeral public-scoped JWT
    const res = await fetch('/api/vapi/session', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ assistantId, lang: toLanguage }),
    });
    const { token } = await res.json();
    if (!token) throw new Error('Failed to obtain Vapi token');

    // 2) init SDK + events
    const vapi = new Vapi(token);
    vapi.on('error', (e: Error) => console.error(`[vapi:${direction}]`, e));

    // --- Latency taps (per leg) ---
    let lastUserFinalAt: number | null = null;

    // Captions + latency start (final user transcript)
    vapi.on('message', (message: any) => {
      if (message.type === 'transcript' && message.transcriptType === 'final') {
        setTranscripts((prev) => [...prev, { role: message.role, text: message.transcript }]);
      }
      if (message.type === 'transcript' && message.transcriptType === 'final' && message.role === 'user') {
        lastUserFinalAt = Date.now();
      }
    });

    // Latency end (assistant starts speaking)
    vapi.on('speech-start', () => {
      if (lastUserFinalAt) {
        const ms = Date.now() - lastUserFinalAt;
        try { options.onLatency?.(direction, ms); } catch {}
        lastUserFinalAt = null;
      }
    });

    // 3) start call with overrides
    const assistantOverrides = {
      recordingEnabled: false,
      variableValues: { fromLanguage, toLanguage, direction },
    };
    await vapi.start(assistantId, assistantOverrides); // Web SDK start() (documented). 

    // 4) route assistant audio into MixGraph (if captureStream is available)
    let audioEl: HTMLAudioElement | null = (vapi as any).getAudioElement?.() ?? null;
    if (!audioEl) audioEl = createAudioElement();
    if (typeof document !== 'undefined' && !audioEl.isConnected) document.body.appendChild(audioEl);

    const mix = ensureMixGraph();
    let stream: MediaStream | null = null;
    if ((audioEl as any).captureStream) {
      stream = (audioEl as any).captureStream() as MediaStream;
    }
    if (stream) {
      const node = mix.ctx.createMediaStreamSource(stream);
      if (direction === 'localToRemote') {
        if (mix.legANode) try { mix.legANode.disconnect(); } catch {}
        mix.legANode = node;
        node.connect(mix.legAGain);
      } else {
        if (mix.legBNode) try { mix.legBNode.disconnect(); } catch {}
        mix.legBNode = node;
        node.connect(mix.legBGain);
      }
      // Mute raw element to avoid double audio; MixGraph will output via mixOutEl
      try { audioEl.muted = true; } catch {}
    } else {
      // Fallback: allow element to play if captureStream not available
      try { await audioEl.play(); } catch {}
    }

    return {
      id: `vapi-${direction}-${Date.now()}`,
      audioEl,
      end: () => {
        try { vapi.stop(); } catch {}
        try { audioEl.pause(); } catch {}
        destroyAudioElement(audioEl);
      },
    };
  }

  // Lifecycle
  useEffect(() => {
    if (!options.room) return;

    let cancelled = false;

    const start = async () => {
      try {
        await resumeAudioContext();

        // Discover local & remote tracks
        const localTrack = getLocalAudioTrack(options.room!);
        if (!localTrack) throw new Error('Local audio track not found');

        let remoteTrack = getRemoteAudioTrackIfPresent(getRemote(options.room!, options.remoteParticipantId));
        if (!remoteTrack) {
          remoteTrack = await waitForRemoteAudioTrack(options.room!, options.remoteParticipantId);
        }
        if (!remoteTrack) throw new Error('Remote audio track not found');

        if (cancelled) return;

        // Convert tracks to streams
        const localStream = streamFromTrack(localTrack);
        const remoteStream = streamFromTrack(remoteTrack);
        void localStream;

        // Attach "original" = remote mic into MixGraph
        attachOriginalStream(remoteStream);

        // Leg A: Local -> Remote
        if (!options.assistantIdLegA) throw new Error('assistantIdLegA is required');
        const callA = await startVapiLeg({
          assistantId: options.assistantIdLegA,
          fromLanguage: options.localLanguage,
          toLanguage: options.remoteLanguage,
          direction: 'localToRemote',
        });
        if (cancelled) { callA.end(); return; }
        callLocalToRemoteRef.current = callA;
        interpretedAudioEls.legLocalToRemote.current = callA.audioEl;

        // Leg B: Remote -> Local
        if (!options.assistantIdLegB) throw new Error('assistantIdLegB is required');
        const callB = await startVapiLeg({
          assistantId: options.assistantIdLegB,
          fromLanguage: options.remoteLanguage,
          toLanguage: options.localLanguage,
          direction: 'remoteToLocal',
        });
        if (cancelled) { callB.end(); return; }
        callRemoteToLocalRef.current = callB;
        interpretedAudioEls.legRemoteToLocal.current = callB.audioEl;

        // Default blend: 30% original, 70% interpreter
        setMix(0.3);

        setIsInterpreting(true);
        setError(null);
      } catch (e: any) {
        if (!cancelled) {
          setError(e?.message ?? String(e));
          setIsInterpreting(false);
        }
      }
    };

    start();

    return () => {
      cancelled = true;

      try { callLocalToRemoteRef.current?.end(); } catch {}
      try { callRemoteToLocalRef.current?.end(); } catch {}

      destroyAudioElement(interpretedAudioEls.legLocalToRemote.current);
      destroyAudioElement(interpretedAudioEls.legRemoteToLocal.current);

      // Tear down MixGraph
      const mix = mixRef.current;
      if (mix) {
        try { mix.mixOutEl?.pause(); } catch {}
        destroyAudioElement(mix.mixOutEl || null);
        try { mix.originalNode?.disconnect(); } catch {}
        try { mix.legANode?.disconnect(); } catch {}
        try { mix.legBNode?.disconnect(); } catch {}
        try { mix.originalGain.disconnect(); } catch {}
        try { mix.legAGain.disconnect(); } catch {}
        try { mix.legBGain.disconnect(); } catch {}
        try { mix.destination.disconnect(); } catch {}
        mix.ctx.close().catch(() => {});
        mixRef.current = null;
      }

      callLocalToRemoteRef.current = null;
      callRemoteToLocalRef.current = null;

      setIsInterpreting(false);
      setError(null);
      setTranscripts([]);
    };
  }, [
    options.room,
    options.localLanguage,
    options.remoteLanguage,
    options.remoteParticipantId,
    options.assistantIdLegA,
    options.assistantIdLegB,
  ]);

  return {
    isInterpreting,
    error,
    interpretedAudioEls, // legacy refs (still available)
    transcripts,         // captions list (finals)
    setMix,              // blend control
    attachOriginalStream // exported for future full-room mix if needed
  };
}
