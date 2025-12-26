// src/pages/api/token.ts
import type { NextApiRequest, NextApiResponse } from "next";
import { AccessToken } from "livekit-server-sdk";
import { requireServerEnv, validateServerEnv, envClient } from "@/lib/env";

function sanitizeId(input: unknown, maxLen = 64) {
  const s = String(input ?? "").trim();
  return s.replace(/[^A-Za-z0-9_\-]/g, "").slice(0, maxLen);
}

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });
  if (!req.headers["content-type"]?.includes("application/json")) {
    return res.status(415).json({ error: "Unsupported Media Type: use application/json" });
  }

  try {
    validateServerEnv();
  } catch (error: any) {
    return res.status(500).json({ error: error.message ?? "Server misconfiguration" });
  }

  const { roomName, participantName, languages } = (req.body ?? {}) as {
    roomName?: string;
    participantName?: string;
    languages?: { original: string; legA: string; legB: string };
  };

  const room = sanitizeId(roomName);
  const identity = sanitizeId(participantName) || `user_${Date.now()}`;

  if (!room || !identity) return res.status(400).json({ error: "Missing roomName or participantName" });

  try {
    const env = requireServerEnv();
    const wsUrl = envClient.LIVEKIT_URL;

    if (!wsUrl) {
      return res.status(500).json({ error: "Missing NEXT_PUBLIC_LIVEKIT_URL" });
    }

    const metadata =
      languages && typeof languages === "object"
        ? JSON.stringify({ languages })
        : undefined;

    const at = new AccessToken(env.LIVEKIT_API_KEY, env.LIVEKIT_API_SECRET, {
      identity,
      ttl: 3600,
      metadata,
    });

    at.addGrant({ room, roomJoin: true, canPublish: true, canSubscribe: true });

    const token = await at.toJwt();
    return res.status(200).json({ token, wsUrl, room, identity, languages: languages ?? null });
  } catch (error: any) {
    console.error("Error generating token:", error);
    return res.status(500).json({ error: "Failed to generate token" });
  }
}
