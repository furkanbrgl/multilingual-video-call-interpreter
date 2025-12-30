// src/pages/room/[room].tsx
import React, { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/router";
import { RoomContext } from "@livekit/components-react";

import { useInterpreterSession } from "@/hooks/useInterpreterSession";
import { MixGraph } from "@/components/MixGraph";
import VideoTiles from "@/components/VideoTiles";
import LatencyBadge from "@/components/LatencyBadge";
import ParticipantsBar from "@/components/ParticipantsBar";

export default function RoomPage() {
  const router = useRouter();
  const roomName = typeof router.query.room === "string" ? router.query.room : "";

  const languages = useMemo(
    () => ({
      original: typeof router.query.o === "string" ? router.query.o : "en",
      legA: typeof router.query.a === "string" ? router.query.a : "en",
      legB: typeof router.query.b === "string" ? router.query.b : "tr",
    }),
    [router.query.o, router.query.a, router.query.b]
  );

  const {
    room,
    originalStream,
    translatedStream,
    localVideoTrack,
    remoteParticipants,
    unlockAudio,
    startInterpreter,
    stopInterpreter,
    audioCtxRef,
    audioReady,
    latencyA,
    latencyB,
    captions,
  } = useInterpreterSession({ roomName, languages });

  const a = latencyA.stats;
  const b = latencyB.stats;

  const [combinedPreview, setCombinedPreview] = useState<MediaStream | null>(null);
  const previewAudioRef = useRef<HTMLAudioElement | null>(null);
  const [showCaptions, setShowCaptions] = useState<boolean>(true);

  useEffect(() => {
    if (!combinedPreview || !previewAudioRef.current) return;
    previewAudioRef.current.srcObject = combinedPreview;
    // Do NOT autoplay preview; it will double-play and can create echo/loops.
  }, [combinedPreview]);

  if (!router.isReady || !roomName) return <div style={{ padding: 16 }}>Loading room…</div>;

  return (
    <div style={{ padding: 16 }}>
      <header style={{ display: "grid", gridTemplateColumns: "1fr auto", gap: 12, alignItems: "center" }}>
        <div style={{ display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
          <h2 style={{ margin: 0 }}>Multilingual Interpreter — {roomName}</h2>

          <button onClick={unlockAudio}>Start Audio</button>

          <button onClick={startInterpreter} disabled={!audioReady}>
            Start Interpreter
          </button>

          <button onClick={stopInterpreter}>Stop Interpreter</button>

          <LatencyBadge label="Leg A" p50={a.p50} p90={a.p90} sampleSize={a.n} />
          <LatencyBadge label="Leg B" p50={b.p50} p90={b.p90} sampleSize={b.n} />
        </div>

        <label style={{ display: "flex", alignItems: "center", gap: 6 }}>
          <input type="checkbox" checked={showCaptions} onChange={(e) => setShowCaptions(e.target.checked)} />
          Show captions
        </label>
      </header>

      <div style={{ marginTop: 8, background: "#111", color: "#fff", padding: "6px 10px", borderRadius: 6, display: "flex", gap: 16, fontSize: 13, flexWrap: "wrap" }}>
        <div><strong>You speak:</strong> {languages.original}</div>
        <div><strong>Other hears:</strong> {languages.legA}</div>
        <div><strong>You hear:</strong> {languages.legB}</div>
      </div>

      <div style={{ marginTop: 4, padding: "4px 8px", background: "#1a1a1a", borderRadius: 4, fontSize: 11, color: "#888" }}>
        💡 <strong>URL Parameters:</strong> o={languages.original} (you speak), a={languages.legA} (other hears), b={languages.legB} (you hear)
        <br />
        <strong>Correct setup:</strong> PC: o=tr&a=en&b=tr | Phone: o=en&a=tr&b=en
      </div>

      <section style={{ marginTop: 16 }}>
        {room ? (
          <RoomContext.Provider value={room}>
            <ParticipantsBar remoteParticipants={remoteParticipants} />
            <VideoTiles localVideoTrack={localVideoTrack as any} remoteParticipants={remoteParticipants} />
          </RoomContext.Provider>
        ) : (
          <div>Connecting to room…</div>
        )}
      </section>

      {showCaptions && (
        <section style={{ marginTop: 8 }}>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, alignItems: "start" }}>
            <div style={{ background: "#111", color: "#fff", padding: "8px 12px", borderRadius: 6, minHeight: 40 }}>
              <strong style={{ opacity: 0.8 }}>Leg A ({languages.legA})</strong>
              <div style={{ marginTop: 4 }}>{captions?.A || ""}</div>
            </div>
            <div style={{ background: "#111", color: "#fff", padding: "8px 12px", borderRadius: 6, minHeight: 40 }}>
              <strong style={{ opacity: 0.8 }}>Leg B ({languages.legB})</strong>
              <div style={{ marginTop: 4 }}>{captions?.B || ""}</div>
            </div>
          </div>
        </section>
      )}

      <section style={{ marginTop: 24 }}>
        <MixGraph
          originalStream={originalStream}
          translatedStream={translatedStream}
          audioCtxRef={audioCtxRef}
          audioReady={audioReady}
          onCombinedStream={(stream) => setCombinedPreview(stream)}
        />
  <div style={{ marginTop: 8, padding: 8, border: "1px solid #333", borderRadius: 6, fontSize: 12 }}>
  <div><strong>Audio ready:</strong> {audioReady ? "yes" : "no"}</div>
  <div><strong>AudioContext:</strong> {audioCtxRef.current?.state ?? "none"}</div>
  <div><strong>Translated stream:</strong> {translatedStream ? "present" : "missing"}</div>
  <div><strong>Original stream:</strong> {originalStream ? "present" : "missing"}</div>
  <div><strong>Remote participants:</strong> {remoteParticipants.size}</div>
  </div>

        <div style={{ marginTop: 8 }}>
          <label>Combined Mix Preview</label>
          <audio ref={previewAudioRef as any} controls muted data-preview />
        </div>
      </section>
    </div>
  );
}
