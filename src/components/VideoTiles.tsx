// src/components/VideoTiles.tsx
import React, { useEffect, useMemo, useRef } from "react";
import type {
  LocalVideoTrack,
  RemoteParticipant,
  RemoteTrackPublication,
  TrackPublication,
} from "livekit-client";

type Props = {
  localVideoTrack: LocalVideoTrack | null;
  remoteParticipants: Map<string, RemoteParticipant> | null | undefined;
};

export default function VideoTiles({ localVideoTrack, remoteParticipants }: Props) {
  const remotes: RemoteParticipant[] = useMemo(() => {
    if (!remoteParticipants?.size) return [];
    return Array.from(remoteParticipants.values());
  }, [remoteParticipants]);

  return (
    <div
      className="video-tiles"
      style={{
        display: "grid",
        gap: 12,
        gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
      }}
    >
      <LocalTile localVideoTrack={localVideoTrack} />

      {remotes.map((p) => (
        <RemoteTile key={p.sid || p.identity} participant={p} />
      ))}

      {remotes.length === 0 && (
        <div
          className="tile placeholder"
          style={{ padding: 16, border: "1px dashed #cbd5e1", borderRadius: 8 }}
        >
          <div style={{ color: "#475569", fontSize: 14 }}>
            Waiting for remote participant…
          </div>
        </div>
      )}
    </div>
  );
}

function LocalTile({ localVideoTrack }: { localVideoTrack: LocalVideoTrack | null }) {
  const videoRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    const el = videoRef.current;
    if (!el) return;

    if (localVideoTrack) {
      try {
        localVideoTrack.attach(el);
      } catch (e) {
        console.warn("[LocalTile] attach failed", e);
      }
    } else {
      try {
        el.srcObject = null;
      } catch {}
    }

    return () => {
      try {
        localVideoTrack?.detach(el);
      } catch {}
    };
  }, [localVideoTrack]);

  return (
    <div
      className="tile"
      style={{
        position: "relative",
        borderRadius: 8,
        overflow: "hidden",
        background: "#0f172a",
      }}
    >
      <video
        ref={videoRef}
        autoPlay
        playsInline
        muted
        style={{ width: "100%", height: "auto", display: "block" }}
      />
      <div
        className="label"
        style={{
          position: "absolute",
          left: 8,
          bottom: 8,
          background: "#0ea5e9",
          color: "#fff",
          borderRadius: 4,
          fontSize: 12,
          padding: "2px 6px",
        }}
      >
        You
      </div>
    </div>
  );
}

const RemoteTile = React.memo(function RemoteTile({
  participant,
}: {
  participant: RemoteParticipant;
}) {
  const videoRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    const el = videoRef.current;
    if (!el) return;

    let attachedPub: TrackPublication | null = null;

    const getBestRemoteVideoPub = (): RemoteTrackPublication | undefined => {
      const pubs = participant.videoTrackPublications
        ? Array.from(participant.videoTrackPublications.values())
        : [];

      return (
        pubs.find((p) => p.isSubscribed && p.videoTrack) ||
        pubs.find((p) => p.videoTrack) ||
        pubs[0]
      );
    };

    const attach = () => {
      const pub = getBestRemoteVideoPub();
      if (!pub?.videoTrack) {
        try { el.srcObject = null; } catch {}
        return;
      }

      if (attachedPub?.track) {
        try { attachedPub.track.detach(el); } catch {}
      }

      try {
        pub.videoTrack.attach(el);
        attachedPub = pub;
      } catch (e) {
        console.warn("[RemoteTile] video attach failed", e);
      }
    };

    attach();

    const onSubscribed = () => attach();
    const onUnsubscribed = () => attach();

    participant.on("trackSubscribed", onSubscribed as any);
    participant.on("trackUnsubscribed", onUnsubscribed as any);

    return () => {
      participant.off("trackSubscribed", onSubscribed as any);
      participant.off("trackUnsubscribed", onUnsubscribed as any);
      try {
        if (attachedPub?.track) attachedPub.track.detach(el);
      } catch {}
      attachedPub = null;
    };
  }, [participant]);

  const name = participant.name || participant.identity || "Remote";

  return (
    <div
      className="tile"
      style={{
        position: "relative",
        borderRadius: 8,
        overflow: "hidden",
        background: "#111827",
      }}
    >
      <video
        ref={videoRef}
        autoPlay
        playsInline
        muted
        style={{ width: "100%", height: "auto", display: "block" }}
      />
      <div
        className="label"
        style={{
          position: "absolute",
          left: 8,
          bottom: 8,
          background: "#64748b",
          color: "#fff",
          borderRadius: 4,
          fontSize: 12,
          padding: "2px 6px",
        }}
      >
        {name}
      </div>
    </div>
  );
});
