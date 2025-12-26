// src/components/ParticipantsBar.tsx
import React from "react";
import type { RemoteParticipant } from "livekit-client";

export default function ParticipantsBar({
  remoteParticipants,
}: {
  remoteParticipants: Map<string, RemoteParticipant>;
}) {
  const remotes = Array.from(remoteParticipants.values());
  return (
    <div
      style={{
        marginTop: 8,
        padding: "6px 10px",
        borderRadius: 6,
        background: "#0b1220",
        color: "#e2e8f0",
        display: "flex",
        gap: 12,
        flexWrap: "wrap",
      }}
    >
      <strong>Remotes:</strong>
      {remotes.length === 0 ? (
        <span style={{ opacity: 0.7 }}>none</span>
      ) : (
        remotes.map((p) => (
          <span
            key={p.sid}
            style={{
              background: "#1f2937",
              padding: "2px 6px",
              borderRadius: 4,
            }}
          >
            {p.identity || p.name || p.sid}
          </span>
        ))
      )}
    </div>
  );
}
