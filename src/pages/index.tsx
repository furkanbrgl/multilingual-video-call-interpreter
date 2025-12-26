// src/pages/index.tsx
import React, { useEffect, useMemo, useRef, useState } from "react";
import Head from "next/head";
import { useRouter } from "next/router";
import { resumeAudioContext } from "@/lib/audio";

// ✅ TR<->EN only for now
const allowedLang = ["en", "tr"] as const;
type Lang = (typeof allowedLang)[number];

function sanitizeId(input: unknown, maxLen = 64) {
  const s = String(input ?? "").trim();
  return s.replace(/[^A-Za-z0-9_\-]/g, "").slice(0, maxLen);
}

export default function Join() {
  const router = useRouter();

  const [roomName, setRoomName] = useState("");
  const [participantName, setParticipantName] = useState("");

  const [originalLang, setOriginalLang] = useState<Lang>("en");
  const [legALang, setLegALang] = useState<Lang>("tr");
  const [legBLang, setLegBLang] = useState<Lang>("en");

  const [aidA, setAidA] = useState("");
  const [aidB, setAidB] = useState("");

  const roomRef = useRef<HTMLInputElement>(null);
  const nameRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!router.isReady) return;
    const q = router.query as { room?: string; name?: string; o?: string; a?: string; b?: string; aidA?: string; aidB?: string };

    const parseLang = (value: string | undefined, fallback: Lang) => {
      const raw = (value || "").toString().toLowerCase();
      return (allowedLang as readonly string[]).includes(raw) ? (raw as Lang) : fallback;
    };

    const initialRoom = sanitizeId(q.room || "");
    const initialName = sanitizeId(q.name || "");

    setRoomName(initialRoom);
    setParticipantName(initialName);

    setOriginalLang(parseLang(q.o, "en"));
    setLegALang(parseLang(q.a, "tr"));
    setLegBLang(parseLang(q.b, "en"));

    setAidA(sanitizeId(q.aidA || ""));
    setAidB(sanitizeId(q.aidB || ""));

    if (!initialRoom) roomRef.current?.focus();
    else if (!initialName) nameRef.current?.focus();
  }, [router.isReady, router.query]);

  const magicLink = useMemo(() => {
    const origin = typeof window !== "undefined" ? window.location.origin : "";
    const r = sanitizeId(roomName);
    const n = sanitizeId(participantName);
    if (!origin || !r || !n) return "";

    const params = new URLSearchParams();
    params.set("name", n);
    params.set("o", originalLang);
    params.set("a", legALang);
    params.set("b", legBLang);

    const aA = sanitizeId(aidA);
    const aB = sanitizeId(aidB);
    if (aA) params.set("aidA", aA);
    if (aB) params.set("aidB", aB);

    return `${origin}/room/${encodeURIComponent(r)}?${params.toString()}`;
  }, [roomName, participantName, originalLang, legALang, legBLang, aidA, aidB]);

  const canJoin = roomName.trim().length > 0 && participantName.trim().length > 0;

  const join = async () => {
    if (!canJoin) return alert("Room & name required");
    try { await resumeAudioContext(); } catch {}

    const r = sanitizeId(roomName);
    const n = sanitizeId(participantName);

    const params = new URLSearchParams();
    params.set("name", n);
    params.set("o", originalLang);
    params.set("a", legALang);
    params.set("b", legBLang);

    const aA = sanitizeId(aidA);
    const aB = sanitizeId(aidB);
    if (aA) params.set("aidA", aA);
    if (aB) params.set("aidB", aB);

    router.push(`/room/${encodeURIComponent(r)}?${params.toString()}`);
  };

  const copyMagicLink = async () => {
    if (!magicLink) return;
    try {
      await navigator.clipboard.writeText(magicLink);
      alert("Magic Link copied to clipboard!");
    } catch {
      window.prompt("Copy this link:", magicLink);
    }
  };

  return (
    <div className="container">
      <Head>
        <title>Join Interpreter Call</title>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      </Head>

      <h1>Join</h1>

      <form
        className="controls"
        style={{ display: "grid", gap: 10, maxWidth: 560 }}
        onSubmit={(e) => { e.preventDefault(); void join(); }}
      >
        <label style={{ display: "grid", gap: 4 }}>
          <span>Room</span>
          <input ref={roomRef} placeholder="room" value={roomName} onChange={(e) => setRoomName(sanitizeId(e.target.value))} maxLength={64} required />
        </label>

        <label style={{ display: "grid", gap: 4 }}>
          <span>Name</span>
          <input ref={nameRef} placeholder="name" value={participantName} onChange={(e) => setParticipantName(sanitizeId(e.target.value))} maxLength={64} required />
        </label>

        <label style={{ display: "grid", gap: 4 }}>
          <span>Your language (o)</span>
          <select value={originalLang} onChange={(e) => setOriginalLang(e.target.value as Lang)}>
            <option value="en">English</option>
            <option value="tr">Türkçe</option>
          </select>
        </label>

        <label style={{ display: "grid", gap: 4 }}>
          <span>Leg A target (remote hears) (a)</span>
          <select value={legALang} onChange={(e) => setLegALang(e.target.value as Lang)}>
            <option value="en">English</option>
            <option value="tr">Türkçe</option>
          </select>
        </label>

        <label style={{ display: "grid", gap: 4 }}>
          <span>Leg B target (you hear) (b)</span>
          <select value={legBLang} onChange={(e) => setLegBLang(e.target.value as Lang)}>
            <option value="en">English</option>
            <option value="tr">Türkçe</option>
          </select>
        </label>

        <label style={{ display: "grid", gap: 4 }}>
          <span>Leg A assistant UUID (aidA, optional)</span>
          <input value={aidA} onChange={(e) => setAidA(sanitizeId(e.target.value))} />
        </label>

        <label style={{ display: "grid", gap: 4 }}>
          <span>Leg B assistant UUID (aidB, optional)</span>
          <input value={aidB} onChange={(e) => setAidB(sanitizeId(e.target.value))} />
        </label>

        <div style={{ display: "flex", gap: 8 }}>
          <button type="submit" disabled={!canJoin}>Join</button>
          <button type="button" onClick={copyMagicLink} disabled={!magicLink}>Copy Magic Link</button>
        </div>

        {magicLink && (
          <div style={{ fontSize: 12, color: "#555", wordBreak: "break-all" }}>
            Magic Link: <a href={magicLink}>{magicLink}</a>
          </div>
        )}
      </form>
    </div>
  );
}
