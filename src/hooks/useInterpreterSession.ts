// src/hooks/useInterpreterSession.ts
"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ConnectionState,
  createLocalTracks,
  DisconnectReason,
  LocalAudioTrack,
  LocalTrack,
  LocalTrackPublication,
  LocalVideoTrack,
  RemoteParticipant,
  RemoteTrackPublication,
  Room,
  RoomEvent,
  Track,
} from "livekit-client";
import Vapi from "@vapi-ai/web";

import { requireClientEnv } from "@/lib/env";
import { getWebRTCAudioConstraints } from "@/lib/audio";
import { buildOriginalFallback } from "@/lib/originalFallback";
import { useLatencyStats } from "@/hooks/useLatencyStats";

type UseInterpreterSessionOpts = {
  roomName: string;
  languages: { original: string; legA: string; legB: string };
};

type AssistantDef = { id: string; leg: "A" | "B" };

function isUuid(id?: string): boolean {
  if (!id) return false;
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id);
}

function isTranslatedPub(pub?: RemoteTrackPublication) {
  const name = (pub?.trackName || pub?.name || "").toLowerCase();
  return name === "translated" || name.includes("translated");
}

function isMicrophonePub(pub?: RemoteTrackPublication) {
  // Best signal is source === Microphone
  if ((pub as any)?.source === Track.Source.Microphone) return true;

  // Fallback: trackName heuristics
  const name = (pub?.trackName || pub?.name || "").toLowerCase();
  if (name === "microphone" || name.includes("mic")) return true;

  return false;
}

export function useInterpreterSession(opts: UseInterpreterSessionOpts) {
  const { roomName, languages } = opts;

  const [room, setRoom] = useState<Room | null>(null);

  // Remote original mic audio (for optional monitoring)
  const [originalStream, setOriginalStream] = useState<MediaStream | null>(null);

  // Remote translated audio (THIS is what you’ll play by default)
  const [translatedStream, setTranslatedStream] = useState<MediaStream | null>(null);

  // Vapi streams if you still want to visualize meters etc (outbound only here)
  const [legStreams, setLegStreams] = useState<MediaStream[]>([]); // [outboundTranslated]

  const [localVideoTrack, setLocalVideoTrack] = useState<LocalVideoTrack | null>(null);
  const [remoteParticipants, setRemoteParticipants] = useState<Map<string, RemoteParticipant>>(new Map());
  const [captions, setCaptions] = useState<{ A: string; B: string }>({ A: "", B: "" });

  const [audioReady, setAudioReady] = useState(false);

  const roomRef = useRef<Room | null>(null);
  const connectingRef = useRef(false);
  const connectedRef = useRef(false);

  const localMicRef = useRef<LocalTrack | null>(null);
  const localCamRef = useRef<LocalTrack | null>(null);

  const translatedPubRef = useRef<LocalTrackPublication | null>(null);

  const publishOnceRef = useRef(false);
  const publishRetryRef = useRef(0);

  // Hidden element for remote mic-only captureStream()
  const renderElRef = useRef<HTMLVideoElement | null>(null);

  // WebAudio context created only after Start Audio
  const audioCtxRef = useRef<AudioContext | null>(null);
  const audioUnlockedRef = useRef(false);

  // Vapi manual
  const vapiRef = useRef<Vapi | null>(null);
  const startedRef = useRef(false);
  const mediaStreamHandlerRef = useRef<((p: any) => void) | null>(null);

  const latencyA = useLatencyStats(50);
  const latencyB = useLatencyStats(50);

  const queryFlags = useMemo(() => {
    if (typeof window === "undefined") return { novapi: false };
    const sp = new URLSearchParams(window.location.search);
    return { novapi: sp.get("novapi") === "1" };
  }, []);

  // ---------- LiveKit connect ----------
  useEffect(() => {
    if (!roomName) return;

    let cancelled = false;

    (async () => {
      const { LIVEKIT_URL } = requireClientEnv();
      const sp = typeof window !== "undefined" ? new URLSearchParams(window.location.search) : null;

      if (connectedRef.current || connectingRef.current) return;

      const participantName =
        sp?.get("name") ||
        (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
          ? `user_${crypto.randomUUID().slice(0, 8)}`
          : `user_${Math.random().toString(36).slice(2, 8)}`);

      // Token
      const tkResp = await fetch("/api/token", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ roomName, participantName, languages }),
      });
      if (!tkResp.ok) {
        console.error("[lk] token api failed:", await tkResp.text());
        return;
      }
      const { token, wsUrl: wsUrlFromApi } = await tkResp.json();
      const wsUrl = wsUrlFromApi || LIVEKIT_URL;
      if (!wsUrl) {
        console.error("[lk] missing LIVEKIT url");
        return;
      }

      // Connect
      let lkRoom = roomRef.current;
      if (!lkRoom) {
        lkRoom = new Room({ adaptiveStream: true, dynacast: true });
        roomRef.current = lkRoom;
      }

      try {
        connectingRef.current = true;
        await lkRoom.connect(wsUrl, token);
        connectingRef.current = false;
        connectedRef.current = true;
      } catch (e) {
        connectingRef.current = false;
        console.error("[lk] connect failed", e);
        return;
      }

      if (cancelled) return;

      setRoom(lkRoom);
      console.log("[lk] connected", { roomName, identity: participantName });

      // Hidden renderer (for remote mic captureStream)
      if (!renderElRef.current) {
        const el = document.createElement("video");
        el.style.position = "fixed";
        el.style.opacity = "0";
        el.style.pointerEvents = "none";
        el.muted = false; // captureStream needs signal, but we never show/play this to user directly
        el.playsInline = true;
        document.body.appendChild(el);
        renderElRef.current = el;
      }

      // Attach ONLY remote MICROPHONE tracks to hidden element
      // IMPORTANT: do NOT attach the remote "translated" track here
      const onTrackSubscribed = (track: any, pub: RemoteTrackPublication) => {
        if (!track || track.kind !== "audio") return;

        // Build translatedStream from remote translated track directly
        if (isTranslatedPub(pub) && track?.mediaStreamTrack) {
          try {
            const ms = new MediaStream([track.mediaStreamTrack]);
            setTranslatedStream(ms);
            console.log("[lk] got remote translated track");
          } catch (e) {
            console.warn("[lk] translated stream build failed", e);
          }
          return;
        }

        // Attach only microphone to hidden render element (for originalStream)
        if (!isMicrophonePub(pub)) return;

        try {
          track.attach(renderElRef.current!);
        } catch (e) {
          console.warn("[lk] attach remote mic audio failed", e);
        }
      };
      lkRoom.on(RoomEvent.TrackSubscribed, onTrackSubscribed);

      // Remote participants list for UI
      const refreshRemotes = (label: string) => {
        const entries = Array.from(lkRoom!.remoteParticipants.entries());
        setRemoteParticipants(new Map(entries));
        console.log(`[lk] remotes (${label})`, entries.map(([, p]) => p.identity));
      };

      lkRoom.on(RoomEvent.ParticipantConnected, () => refreshRemotes("participantConnected"));
      lkRoom.on(RoomEvent.ParticipantDisconnected, () => refreshRemotes("participantDisconnected"));
      lkRoom.on(RoomEvent.TrackSubscribed, () => refreshRemotes("trackSubscribed"));

      refreshRemotes("initial");
      setTimeout(() => refreshRemotes("postConnect150ms"), 150);
      setTimeout(() => refreshRemotes("postConnect600ms"), 600);

      lkRoom.on(RoomEvent.Disconnected, (reason?: DisconnectReason, error?: Error) => {
        console.warn("[lk] disconnected", {
          reason,
          reasonName: DisconnectReason[reason ?? 0],
          error,
          state: lkRoom?.state,
        });
      });

      // Publish local tracks
      const publishTracks = async () => {
        if (publishOnceRef.current) return;
        publishOnceRef.current = true;

        try {
          if (!lkRoom || lkRoom.state !== ConnectionState.Connected) {
            publishOnceRef.current = false;
            return;
          }

          const [micTrack, camTrack] = await createLocalTracks({
            audio: getWebRTCAudioConstraints(),
            video: true,
          });

          await lkRoom.localParticipant.publishTrack(micTrack, { name: "microphone" });
          localMicRef.current = micTrack;

          const camPub: LocalTrackPublication = await lkRoom.localParticipant.publishTrack(camTrack, { name: "camera" });
          localCamRef.current = camTrack;
          setLocalVideoTrack((camPub.track as LocalVideoTrack) ?? null);

          publishRetryRef.current = 0;
        } catch (e) {
          const attempt = publishRetryRef.current + 1;
          publishRetryRef.current = attempt;
          console.error(`[lk] publish local tracks failed (attempt ${attempt})`, e);
          publishOnceRef.current = false;
          if (attempt <= 3) setTimeout(() => void publishTracks(), 1000);
        }
      };

      void publishTracks();
    })();

    return () => {
      cancelled = true;
      const el = renderElRef.current;
      if (el) {
        try {
          el.pause();
        } catch {}
        try {
          el.srcObject = null;
        } catch {}
      }
    };
  }, [roomName, languages.original, languages.legA, languages.legB]);

  // ---------- Start Audio (must be user gesture) ----------
  const unlockAudio = useCallback(async () => {
    if (audioUnlockedRef.current) return;
    audioUnlockedRef.current = true;

    if (!audioCtxRef.current) {
      audioCtxRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
    }
    await audioCtxRef.current.resume().catch(() => {});
    setAudioReady(true);

    // Start hidden element so captureStream has signal
    try {
      await renderElRef.current?.play();
    } catch {}

    // Capture "originalStream" (remote mic only) AFTER audio is allowed
    const el = renderElRef.current;
    if (el && typeof (el as any).captureStream === "function") {
      try {
        const s = (el as any).captureStream() as MediaStream;
        if (s?.getAudioTracks?.().length) {
          setOriginalStream(s);
          return;
        }
      } catch {}
    }

    // Fallback builder if captureStream not available
    try {
      const lkRoom = roomRef.current;
      if (lkRoom) {
        const fallback = await buildOriginalFallback(lkRoom);
        if (fallback) setOriginalStream(fallback);
      }
    } catch (e) {
      console.error("[originalFallback] failed", e);
    }
  }, []);

  // ---------- Vapi (MANUAL): Outbound only (Leg A) ----------
  const startInterpreter = useCallback(async () => {
    if (queryFlags.novapi) {
      console.warn("[vapi] novapi=1 -> not starting");
      return;
    }
    if (startedRef.current) return;

    const lkRoom = roomRef.current;
    if (!lkRoom || lkRoom.state !== ConnectionState.Connected) {
      console.warn("[vapi] LiveKit not connected yet");
      return;
    }

    const sp = new URLSearchParams(window.location.search);
    const urlAidA = sp.get("aidA") || undefined;
    const urlAidB = sp.get("aidB") || undefined;

    // We only NEED Leg A for outbound publish, but we still accept both from API
    let aidA = isUuid(urlAidA) ? urlAidA : undefined;
    let aidB = isUuid(urlAidB) ? urlAidB : undefined;

    if (!aidA) {
      const r = await fetch("/api/assistants", { method: "POST" });
      if (!r.ok) {
        console.error("[vapi] /api/assistants failed:", await r.text());
        return;
      }
      const j = await r.json();
      if (!aidA && isUuid(j.assistantIdLegA)) aidA = j.assistantIdLegA;
      if (!aidB && isUuid(j.assistantIdLegB)) aidB = j.assistantIdLegB;
    }

    if (!aidA) {
      console.error("[vapi] Missing assistant ID for Leg A (aidA). Refusing to start to avoid burning credits.");
      return;
    }

    // Mint session token + assistant mapping
    const sessionResp = await fetch("/api/vapi/session", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ languages, aidA, aidB }),
    });

    if (!sessionResp.ok) {
      console.error("[vapi] session mint failed:", await sessionResp.text());
      return;
    }

    const { token: vapiToken, assistants } = (await sessionResp.json()) as {
      token: string;
      assistants: AssistantDef[];
    };

    if (!vapiToken) {
      console.error("[vapi] missing token from /api/vapi/session");
      return;
    }
    if (!Array.isArray(assistants) || assistants.length < 1) {
      console.error("[vapi] assistants missing/empty from /api/vapi/session:", assistants);
      return;
    }

    const legAId = assistants.find((x) => x.leg === "A")?.id || aidA;
    if (!legAId) {
      console.error("[vapi] missing legA in assistants:", assistants);
      return;
    }

    const { VAPI_PUBLIC_KEY } = requireClientEnv();

    if (!vapiRef.current) vapiRef.current = new Vapi(VAPI_PUBLIC_KEY);
    const client = vapiRef.current;

    // Apply minted token to SDK (supports multiple versions)
    try {
      if (typeof (client as any).setToken === "function") (client as any).setToken(vapiToken);
      else if (typeof (client as any).setSessionToken === "function") (client as any).setSessionToken(vapiToken);
      else if (typeof (client as any).configure === "function") (client as any).configure({ token: vapiToken });
    } catch (e) {
      console.warn("[vapi] token apply failed", e);
    }

    // mediaStream -> outbound leg stream
    const onMediaStream = async (payload: any) => {
      const leg = payload?.leg;
      if (leg !== "A") return;

      const stream: MediaStream | undefined = payload?.stream;
      if (!stream?.getAudioTracks?.().length) return;

      // Store for meters/debug
      setLegStreams([stream]);

      // Publish translated audio into LiveKit as "translated"
      try {
        const t = stream.getAudioTracks()[0];
        const localTranslated = new LocalAudioTrack(t);

        // If previously published, unpublish it
        if (translatedPubRef.current) {
          try {
            await lkRoom.localParticipant.unpublishTrack(translatedPubRef.current.track as any);
          } catch {}
          translatedPubRef.current = null;
        }

        const pub = await lkRoom.localParticipant.publishTrack(localTranslated, { name: "translated" });
        translatedPubRef.current = pub;

        console.log("[lk] published translated track");
      } catch (e) {
        console.error("[lk] publish translated failed", e);
      }
    };

    // detach previous handler if any
    try {
      if (mediaStreamHandlerRef.current && typeof (client as any).off === "function") {
        (client as any).off("mediaStream", mediaStreamHandlerRef.current);
      }
    } catch {}
    mediaStreamHandlerRef.current = onMediaStream;

    try {
      client.on?.("mediaStream", onMediaStream);
    } catch (e) {
      console.warn("[vapi] mediaStream listener attach failed", e);
    }

    // Start outbound assistant (this costs credits)
    try {
      const metaA = { leg: "A", inputLang: languages.original, outputLang: languages.legA, role: "local->remote" };

      if (typeof (client as any).startAssistant === "function") {
        await (client as any).startAssistant(legAId, { metadata: metaA });
      } else if (typeof (client as any).start === "function") {
        await (client as any).start(legAId, { metadata: metaA });
      } else {
        console.error("[vapi] SDK start method not found");
        return;
      }

      startedRef.current = true;
      console.log("[vapi] started outbound", { legAId });
    } catch (e) {
      console.error("[vapi] start failed", e);
    }
  }, [languages, queryFlags.novapi]);

  const stopInterpreter = useCallback(async () => {
    const client = vapiRef.current;
    const lkRoom = roomRef.current;

    // Stop Vapi
    if (client) {
      try {
        if (typeof (client as any).stopAll === "function") await (client as any).stopAll();
        else if (typeof (client as any).stop === "function") await (client as any).stop();
      } catch (e) {
        console.warn("[vapi] stop failed", e);
      }
    }

    // Unpublish translated track
    if (lkRoom && translatedPubRef.current) {
      try {
        await lkRoom.localParticipant.unpublishTrack(translatedPubRef.current.track as any);
      } catch {}
      translatedPubRef.current = null;
    }

    startedRef.current = false;
    setLegStreams([]);
  }, []);

  const leave = useCallback(async () => {
    await stopInterpreter();

    try {
      localMicRef.current?.stop();
    } catch {}
    try {
      localCamRef.current?.stop();
    } catch {}
    localMicRef.current = null;
    localCamRef.current = null;

    try {
      roomRef.current?.disconnect();
    } catch {}
    connectedRef.current = false;
    connectingRef.current = false;

    const el = renderElRef.current;
    if (el) {
      try {
        el.pause();
      } catch {}
      try {
        el.srcObject = null;
      } catch {}
      el.remove();
      renderElRef.current = null;
    }

    setRoom(null);
    setRemoteParticipants(new Map());
    setLocalVideoTrack(null);
    setOriginalStream(null);
    setTranslatedStream(null);
    setLegStreams([]);
    setCaptions({ A: "", B: "" });
  }, [stopInterpreter]);

  return {
    room,
    renderElRef,

    // remote streams:
    originalStream,     // remote mic (optional)
    translatedStream,   // remote translated (primary)

    // vapi streams (outbound only here)
    legStreams,

    localVideoTrack,
    remoteParticipants,

    unlockAudio,
    audioCtxRef,
    audioReady,

    latencyA,
    latencyB,
    captions,

    startInterpreter,
    stopInterpreter,
    leave,
  };
}
