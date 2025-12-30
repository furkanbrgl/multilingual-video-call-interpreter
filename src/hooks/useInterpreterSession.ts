// src/hooks/useInterpreterSession.ts
"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ConnectionState,
  createLocalTracks,
  DisconnectReason,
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
import { useLatencyStats } from "@/hooks/useLatencyStats";
import { silenceMediaElement } from "@/lib/audio";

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
  const name = (pub?.trackName || "").toLowerCase();
  return name === "translated" || name.includes("translated") || name.includes("interp");
}

function isMicrophonePub(pub?: RemoteTrackPublication) {
  if (!pub) return false;
  if (isTranslatedPub(pub)) return false;

  if ((pub as any)?.source === Track.Source.Microphone) return true;
  const name = (pub.trackName || "").toLowerCase();
  return name === "microphone" || name.includes("mic");
}

/** Treat ANY presence of data-preview as preview (value may be "", "true", "1", etc.) */
function isPreviewAudio(a: HTMLAudioElement) {
  return a.dataset.preview !== undefined || a.hasAttribute("data-preview");
}

/**
 * Find likely Vapi <audio>. We avoid preview <audio controls>.
 * We also prefer controls=false, autoplay, and having src/srcObject.
 */
function findVapiAudioElement(): HTMLAudioElement | null {
  const els = Array.from(document.querySelectorAll("audio")) as HTMLAudioElement[];

  // Prefer already marked
  const marked = els.find((a) => a.dataset.vapiAudio === "1");
  if (marked) return marked;

  const candidates = els.filter((a) => !isPreviewAudio(a));
  const candidate =
    candidates
      .sort((a, b) => Number(!!a.controls) - Number(!!b.controls)) // prefer controls=false
      .find((a) => !!a.srcObject || !!a.src || a.autoplay) ?? null;

  if (candidate) candidate.dataset.vapiAudio = "1";
  return candidate;
}

export function useInterpreterSession(opts: UseInterpreterSessionOpts) {
  const { roomName, languages } = opts;

  const [room, setRoom] = useState<Room | null>(null);

  // Remote audio streams (fed into MixGraph)
  const [originalStream, setOriginalStream] = useState<MediaStream | null>(null);
  const [translatedStream, setTranslatedStream] = useState<MediaStream | null>(null);

  // Local video
  const [localVideoTrack, setLocalVideoTrack] = useState<LocalVideoTrack | null>(null);

  const [remoteParticipants, setRemoteParticipants] = useState<Map<string, RemoteParticipant>>(new Map());
  const [captions, setCaptions] = useState<{ A: string; B: string }>({ A: "", B: "" });

  const [audioReady, setAudioReady] = useState(false);

  const roomRef = useRef<Room | null>(null);
  const connectingRef = useRef(false);
  const connectedRef = useRef(false);

  const localCamPubRef = useRef<LocalTrackPublication | null>(null);
  const translatedPubRef = useRef<LocalTrackPublication | null>(null);

  // User-gesture audio unlock
  const audioCtxRef = useRef<AudioContext | null>(null);
  const audioUnlockedRef = useRef(false);

  // Dedup translated re-subscribes
  const lastTranslatedTrackIdRef = useRef<string | null>(null);

  // Vapi
  const vapiRef = useRef<Vapi | null>(null);
  const startedRef = useRef(false);
  const startingRef = useRef(false);

  // Track the Vapi element we found
  const vapiAudioElRef = useRef<HTMLAudioElement | null>(null);

  // ✅ Reliable publish path: WebAudio re-render => MediaStreamDestination => publish THAT
  const vapiSourceNodeRef = useRef<MediaElementAudioSourceNode | null>(null);
  const vapiDestRef = useRef<MediaStreamAudioDestinationNode | null>(null);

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

      let lkRoom = roomRef.current;
      if (!lkRoom) {
        lkRoom = new Room({ adaptiveStream: true, dynacast: true });
        roomRef.current = lkRoom;
      }

      try {
        connectingRef.current = true;
        await lkRoom.connect(wsUrl, token, { autoSubscribe: true });
        connectingRef.current = false;
        connectedRef.current = true;
      } catch (e) {
        connectingRef.current = false;
        console.error("[lk] connect failed", e);
        return;
      }

      if (cancelled) return;
      setRoom(lkRoom);

      const subscribeToTranslatedIfNeeded = () => {
        for (const [, p] of lkRoom!.remoteParticipants) {
          for (const [, pub] of p.audioTrackPublications) {
            if (isTranslatedPub(pub) && !pub.isSubscribed) {
              try {
                pub.setSubscribed(true);
              } catch {}
            }
          }
        }
      };

      const refreshRemotes = (_label: string) => {
        setRemoteParticipants(new Map(Array.from(lkRoom!.remoteParticipants.entries())));
        subscribeToTranslatedIfNeeded();
      };

      const onTrackSubscribed = (track: any, pub: RemoteTrackPublication, participant: RemoteParticipant) => {
        if (!track) return;

        if (track.kind === "audio" && track?.mediaStreamTrack) {
          if (isTranslatedPub(pub)) {
            const id = track.mediaStreamTrack?.id || null;
            if (id && lastTranslatedTrackIdRef.current === id) return;
            lastTranslatedTrackIdRef.current = id;

            console.log("[lk] 🔊 subscribed translated", {
              from: participant.identity,
              name: pub.trackName,
              source: pub.source,
              trackId: id,
            });

            setTranslatedStream(new MediaStream([track.mediaStreamTrack]));
            return;
          }

          if (isMicrophonePub(pub)) {
            console.log("[lk] 🎙️ subscribed mic (monitor)", {
              from: participant.identity,
              name: pub.trackName,
              source: pub.source,
            });
            setOriginalStream(new MediaStream([track.mediaStreamTrack]));
            return;
          }
        }
      };

      const onTrackPublished = (pub: RemoteTrackPublication, participant: RemoteParticipant) => {
        console.log("[lk] TrackPublished", {
          from: participant.identity,
          kind: pub.kind,
          name: pub.trackName,
          source: pub.source,
          subscribed: pub.isSubscribed,
        });

        if (pub.kind === "audio" && isTranslatedPub(pub) && !pub.isSubscribed) {
          try {
            pub.setSubscribed(true);
          } catch {}
        }
      };

      lkRoom.on(RoomEvent.TrackSubscribed, onTrackSubscribed);
      lkRoom.on(RoomEvent.TrackPublished, onTrackPublished);
      lkRoom.on(RoomEvent.ParticipantDisconnected, () => refreshRemotes("participantDisconnected"));
      lkRoom.on(RoomEvent.ParticipantConnected, () => refreshRemotes("participantConnected"));
      lkRoom.on(RoomEvent.TrackPublished, () => refreshRemotes("trackPublished"));

      lkRoom.on(RoomEvent.Disconnected, (reason?: DisconnectReason, error?: Error) => {
        console.warn("[lk] disconnected", { reason, error });
      });

      refreshRemotes("initial");

      // Publish ONLY camera (not mic)
      try {
        if (lkRoom.state === ConnectionState.Connected) {
          const tracks = await createLocalTracks({ audio: false, video: true });
          const camTrack = tracks.find((t) => t.kind === "video");
          if (!camTrack) throw new Error("No camera track created");

          const camPub = await lkRoom.localParticipant.publishTrack(camTrack, { name: "camera" });
          localCamPubRef.current = camPub;
          setLocalVideoTrack((camPub.track as LocalVideoTrack) ?? null);
        }
      } catch (e) {
        console.error("[lk] publish camera failed", e);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [roomName, languages.original, languages.legA, languages.legB]);

  // ---------- Start Audio ----------
  const unlockAudio = useCallback(async () => {
    if (audioUnlockedRef.current) return;
    audioUnlockedRef.current = true;

    if (!audioCtxRef.current) {
      audioCtxRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
    }

    try {
      await audioCtxRef.current.resume();
    } catch {}

    try {
      await roomRef.current?.startAudio();
    } catch {}

    setAudioReady(true);
  }, []);

  // ✅ keep any hidden (non-preview) audio elements silent locally
  useEffect(() => {
    if (!audioReady) return;

    const enforce = () => {
      const els = Array.from(document.querySelectorAll("audio")) as HTMLAudioElement[];
      for (const a of els) {
        if (isPreviewAudio(a)) continue;
        if (!a.controls) {
          // keep routing alive
          a.muted = false;
          a.volume = 0;
        }
      }
    };

    enforce();
    const obs = new MutationObserver(() => enforce());
    obs.observe(document.body, { childList: true, subtree: true });
    return () => obs.disconnect();
  }, [audioReady]);

  // ---- Publish translated audio into LiveKit from a MediaStreamTrack ----
  const publishTranslatedTrack = useCallback(async (t: MediaStreamTrack) => {
    const lkRoom = roomRef.current;
    if (!lkRoom || lkRoom.state !== ConnectionState.Connected) return;
    if (translatedPubRef.current) return;

    try {
      t.enabled = true;
    } catch {}

    // IMPORTANT:
    // - do NOT clone here
    // - publish the actual track we built from MediaStreamDestination
    const pub = await lkRoom.localParticipant.publishTrack(t as any, {
      name: "translated",
      source: Track.Source.Unknown,
    });

    translatedPubRef.current = pub;

    console.log("[lk] ✅ published translated track", {
      trackSid: pub.trackSid,
      name: pub.trackName,
      source: pub.source,
      readyState: t.readyState,
      enabled: t.enabled,
      settings: (t as any).getSettings?.(),
    });
  }, []);

  /**
   * ✅ Reliable: route Vapi <audio> into WebAudio MediaStreamDestination and publish that track.
   * This avoids the "track exists but remote receives silence" issue from audioEl.srcObject tracks.
   */
  const attachAndPublishVapiAudio = useCallback(async () => {
    const ctx = audioCtxRef.current;
    if (!ctx) return;

    try {
      if (ctx.state === "suspended") await ctx.resume();
    } catch {}

    const audioEl = findVapiAudioElement();
    if (!audioEl) {
      console.warn("[vapi] No audio element found yet");
      return;
    }
    if (isPreviewAudio(audioEl)) {
      console.warn("[vapi] candidate was preview audio; skipping");
      return;
    }

    // Make it play so it actually outputs audio frames
    try {
      (audioEl as any).playsInline = true;
      audioEl.setAttribute("playsinline", "");
      if (audioEl.paused) await audioEl.play();
    } catch {}

    // Silence locally (safe way)
    try {
      silenceMediaElement(audioEl);
    } catch {}

    // If element changed, reset the graph (MediaElementSource is 1x per element per context)
    if (vapiAudioElRef.current && vapiAudioElRef.current !== audioEl) {
      try {
        vapiSourceNodeRef.current?.disconnect();
      } catch {}
      vapiSourceNodeRef.current = null;
      vapiDestRef.current = null;
    }
    vapiAudioElRef.current = audioEl;

    if (!vapiDestRef.current) {
      vapiDestRef.current = ctx.createMediaStreamDestination();
    }

    if (!vapiSourceNodeRef.current) {
      vapiSourceNodeRef.current = ctx.createMediaElementSource(audioEl);
      vapiSourceNodeRef.current.connect(vapiDestRef.current);
      // NOTE: we DO NOT connect to ctx.destination => no local playback
    }

    const outTrack = vapiDestRef.current.stream.getAudioTracks()?.[0];
    if (!outTrack) {
      console.warn("[vapi] No output track from MediaStreamDestination");
      return;
    }

    try {
      outTrack.enabled = true;
    } catch {}

    console.log("[vapi] ✅ using WebAudio destination track for publish", {
      trackId: outTrack.id,
      readyState: outTrack.readyState,
      enabled: outTrack.enabled,
    });

    await publishTranslatedTrack(outTrack);
  }, [publishTranslatedTrack]);

  // ---------- Vapi ----------
  const startInterpreter = useCallback(async () => {
    if (queryFlags.novapi) return;
    if (startedRef.current || startingRef.current) return;
    startingRef.current = true;

    const lkRoom = roomRef.current;
    if (!lkRoom || lkRoom.state !== ConnectionState.Connected) {
      startingRef.current = false;
      return;
    }

    try {
      const sp = new URLSearchParams(window.location.search);
      const urlAidA = sp.get("aidA") || undefined;
      const urlAidB = sp.get("aidB") || undefined;

      let aidA = isUuid(urlAidA) ? urlAidA : undefined;
      let aidB = isUuid(urlAidB) ? urlAidB : undefined;

      if (!aidA || !aidB) {
        const r = await fetch("/api/assistants", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ languages }),
        });
        if (!r.ok) throw new Error(await r.text());
        const j = await r.json();
        if (!aidA && isUuid(j.assistantIdLegA)) aidA = j.assistantIdLegA;
        if (!aidB && isUuid(j.assistantIdLegB)) aidB = j.assistantIdLegB;
      }

      let selectedAssistantId: string | undefined;
      if (languages.original === "tr" && languages.legA === "en") selectedAssistantId = aidA;
      else if (languages.original === "en" && languages.legA === "tr") selectedAssistantId = aidB;
      else selectedAssistantId = aidA;

      if (!selectedAssistantId) throw new Error("Missing selected assistant ID");

      const sessionResp = await fetch("/api/vapi/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ languages, aidA, aidB }),
      });
      if (!sessionResp.ok) throw new Error(await sessionResp.text());

      const { token: vapiToken } = (await sessionResp.json()) as { token: string; assistants: AssistantDef[] };

      const { VAPI_PUBLIC_KEY } = requireClientEnv();
      if (!vapiRef.current) vapiRef.current = new Vapi(VAPI_PUBLIC_KEY);

      const client = vapiRef.current;

      // Apply token
      try {
        if (typeof (client as any).setToken === "function") (client as any).setToken(vapiToken);
        else if (typeof (client as any).setSessionToken === "function") (client as any).setSessionToken(vapiToken);
        else if (typeof (client as any).configure === "function") (client as any).configure({ token: vapiToken });
      } catch {}

      if (typeof (client as any).on === "function") {
        (client as any).on("message", (data: any) => {
          if (data?.type === "transcript" && data?.role === "assistant" && typeof data?.transcript === "string") {
            setCaptions((prev) => ({ ...prev, A: data.transcript }));
          }
        });

        // When assistant begins speaking, publish the Vapi audio into LK (once)
        ;(client as any).on("speech-start", async () => {
          if (translatedPubRef.current) return;

          await new Promise((r) => setTimeout(r, 150));

          for (let i = 0; i < 14; i++) {
            if (translatedPubRef.current) break;
            await attachAndPublishVapiAudio();
            if (translatedPubRef.current) break;
            await new Promise((r) => setTimeout(r, 150));
          }

          if (!translatedPubRef.current) {
            console.warn("[vapi] ⚠️ failed to publish translated track after retries");
          }
        });
      }

      const startOptions = {};
      if (typeof (client as any).startAssistant === "function") {
        await (client as any).startAssistant(selectedAssistantId, startOptions);
      } else if (typeof (client as any).start === "function") {
        await (client as any).start(selectedAssistantId, startOptions);
      } else {
        throw new Error("No start method on Vapi client");
      }

      startedRef.current = true;
      console.log("[vapi] ✅ started", {
        selectedAssistantId,
        pair: `${languages.original}→${languages.legA}`,
      });
    } catch (e) {
      console.error("[vapi] startInterpreter failed", e);
      startedRef.current = false;
    } finally {
      startingRef.current = false;
    }
  }, [attachAndPublishVapiAudio, languages, queryFlags.novapi]);

  const stopInterpreter = useCallback(async () => {
    const client = vapiRef.current;
    const lkRoom = roomRef.current;

    if (client) {
      try {
        if (typeof (client as any).stopAll === "function") await (client as any).stopAll();
        else if (typeof (client as any).stop === "function") await (client as any).stop();
      } catch {}
    }

    if (lkRoom && translatedPubRef.current) {
      try {
        await lkRoom.localParticipant.unpublishTrack(translatedPubRef.current.track as any);
      } catch {}
      translatedPubRef.current = null;
    }

    // cleanup WebAudio re-render path
    try {
      vapiSourceNodeRef.current?.disconnect();
    } catch {}
    vapiSourceNodeRef.current = null;
    vapiDestRef.current = null;
    vapiAudioElRef.current = null;

    setTranslatedStream(null);
    lastTranslatedTrackIdRef.current = null;

    startedRef.current = false;
    startingRef.current = false;
    setCaptions({ A: "", B: "" });
  }, []);

  const leave = useCallback(async () => {
    await stopInterpreter();

    try {
      localCamPubRef.current?.track?.stop();
    } catch {}
    localCamPubRef.current = null;

    try {
      roomRef.current?.disconnect();
    } catch {}
    connectedRef.current = false;
    connectingRef.current = false;

    setRoom(null);
    setRemoteParticipants(new Map());
    setLocalVideoTrack(null);
    setOriginalStream(null);
    setTranslatedStream(null);
    setCaptions({ A: "", B: "" });
  }, [stopInterpreter]);

  return {
    room,

    originalStream,
    translatedStream,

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
