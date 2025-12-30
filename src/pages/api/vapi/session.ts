// src/pages/api/vapi/session.ts
import type { NextApiRequest, NextApiResponse } from "next";
import { requireServerEnv, requireAppUrlForServer } from "@/lib/env";
import { SignJWT, importPKCS8 } from "jose";

/** UUID v1–v5 matcher */
function isUuid(id?: string): boolean {
  if (!id) return false;
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id);
}

/** Choose RS256 if you have a PEM; otherwise HS256 with a shared secret */
async function getKeyAndAlg(privateKey: string) {
  const isPem =
    privateKey.includes("BEGIN PRIVATE KEY") ||
    privateKey.includes("BEGIN RSA PRIVATE KEY") ||
    privateKey.includes("BEGIN EC PRIVATE KEY");

  if (isPem) {
    const key = await importPKCS8(privateKey, "RS256");
    return { key, alg: "RS256" as const };
  }
  const key = new TextEncoder().encode(privateKey);
  return { key, alg: "HS256" as const };
}

type Body = {
  aidA?: string;
  aidB?: string;
  // informational only
  languages?: { original?: string; legA?: string; legB?: string };
};

function uniq(arr: string[]) {
  return Array.from(new Set(arr.filter(Boolean)));
}

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "POST") return res.status(405).json({ error: "method_not_allowed" });

  try {
    const { VAPI_ORG_ID, VAPI_PRIVATE_KEY, VAPI_ALLOWED_ASSISTANT_IDS } = requireServerEnv();
    const APP_URL = requireAppUrlForServer(); // optional

    const body = (req.body ?? {}) as Body;

    const requestedA = isUuid(body.aidA) ? body.aidA! : undefined;
    const requestedB = isUuid(body.aidB) ? body.aidB! : undefined;

    const envAllowed = (VAPI_ALLOWED_ASSISTANT_IDS || "")
      .split(",")
      .map((s) => s.trim())
      .filter(isUuid);

    // Only allow IDs that are in env allowlist (if provided)
    const isAllowed = (id?: string) => {
      if (!id) return false;
      if (envAllowed.length === 0) return true; // allow all only if env allowlist not set
      return envAllowed.includes(id);
    };

    const aidA = isAllowed(requestedA) ? requestedA : undefined;
    const aidB = isAllowed(requestedB) ? requestedB : undefined;

    const allowedAssistantIds = [aidA, aidB].filter(Boolean) as string[];

    const { key, alg } = await getKeyAndAlg(VAPI_PRIVATE_KEY);
    const iat = Math.floor(Date.now() / 1000);
    const exp = iat + 60 * 5;

    // ✅ Allow the browser origin you’re *actually* using (important for Cloudflare tunnels)
    const reqOrigin = typeof req.headers.origin === "string" ? req.headers.origin : "";
    const allowedOrigins = uniq([
      ...(APP_URL ? [APP_URL] : []),
      ...(reqOrigin ? [reqOrigin] : []),
    ]);

    const payload = {
      orgId: VAPI_ORG_ID,
      token: {
        tag: "public",
        restrictions: {
          enabled: true,
          allowedOrigins,
          allowedAssistantIds,
          allowTransientAssistant: false,
        },
      },
      metadata: { lang: body.languages?.original ?? "en" },
      iat,
      exp,
    };

    const jwt = await new SignJWT(payload as any)
      .setProtectedHeader({ alg })
      .setIssuedAt(iat)
      .setExpirationTime(exp)
      .sign(key);

    const assistants: Array<{ id: string; leg: "A" | "B" }> = [];
    if (aidA) assistants.push({ id: aidA, leg: "A" });
    if (aidB) assistants.push({ id: aidB, leg: "B" });

    return res.status(200).json({
      token: jwt,
      assistants,
      allowedOrigins, // helpful for debugging; remove later if you want
      allowedAssistantIds,
    });
  } catch (err) {
    console.error("[api/vapi/session] error", err);
    return res.status(500).json({ error: "internal_error" });
  }
}
