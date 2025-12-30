// src/pages/api/assistants.ts
import type { NextApiRequest, NextApiResponse } from "next";
import { envServer } from "@/lib/env";

/** UUID v1–v5 matcher */
function isUuid(id?: string): boolean {
  if (!id) return false;
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id);
}

type Body = {
  languages?: { original?: string; legA?: string; legB?: string };
};

type AssistantsResponse = {
  // Keep old fields for compatibility with your current client code
  assistantIdLegA: string; // (your env’s Leg A id)
  assistantIdLegB: string; // (your env’s Leg B id)

  // New: device-specific “start this one”
  outboundAssistantId: string;
  outboundLeg: "A" | "B";

  // Helpful debug
  mapping: {
    legA: string;
    legB: string;
    original?: string;
    legA_lang?: string;
  };
};

export default function handler(
  req: NextApiRequest,
  res: NextApiResponse<AssistantsResponse | { error: string }>
) {
  if (req.method !== "POST") return res.status(405).json({ error: "method_not_allowed" });

  try {
    const { VAPI_AGENT_ID_LEG_A, VAPI_AGENT_ID_LEG_B, VAPI_ALLOWED_ASSISTANT_IDS } = envServer;

    if (!VAPI_AGENT_ID_LEG_A || !VAPI_AGENT_ID_LEG_B) {
      return res.status(500).json({ error: "assistant_ids_not_configured" });
    }
    if (!isUuid(VAPI_AGENT_ID_LEG_A) || !isUuid(VAPI_AGENT_ID_LEG_B)) {
      return res.status(400).json({ error: "assistant_ids_invalid_uuid" });
    }

    const body = (req.body ?? {}) as Body;
    const original = body.languages?.original;
    const legA_lang = body.languages?.legA;

    // IMPORTANT:
    // Treat your env as “global mapping”, not “local/remote”.
    // In your Vapi dashboard:
    // - VAPI_AGENT_ID_LEG_A = tr -> en
    // - VAPI_AGENT_ID_LEG_B = en -> tr
    const assistantIdLegA = VAPI_AGENT_ID_LEG_A;
    const assistantIdLegB = VAPI_AGENT_ID_LEG_B;

    // Decide outbound assistant for THIS device based on (original -> legA)
    let outboundLeg: "A" | "B" = "A";
    let outboundAssistantId = assistantIdLegA;

    if (original && legA_lang) {
      if (original === "tr" && legA_lang === "en") {
        outboundLeg = "A";
        outboundAssistantId = assistantIdLegA; // tr->en
      } else if (original === "en" && legA_lang === "tr") {
        outboundLeg = "B";
        outboundAssistantId = assistantIdLegB; // en->tr
      } else {
        // Fallback: keep A, but you’ll see it in logs
        outboundLeg = "A";
        outboundAssistantId = assistantIdLegA;
        console.warn("[api/assistants] Unknown language pair; defaulting outbound to Leg A", { original, legA_lang });
      }
    } else {
      console.warn("[api/assistants] Missing languages; defaulting outbound to Leg A");
    }

    // Optional sanity: ensure restrictions include returned IDs
    const allowed = (VAPI_ALLOWED_ASSISTANT_IDS || "")
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    if (allowed.length > 0) {
      const ok = allowed.includes(assistantIdLegA) && allowed.includes(assistantIdLegB);
      if (!ok) {
        console.warn(
          "[api/assistants] Returned IDs are not fully covered by VAPI_ALLOWED_ASSISTANT_IDS. " +
            "Update .env.local to include both IDs."
        );
      }
    }

    return res.status(200).json({
      assistantIdLegA,
      assistantIdLegB,
      outboundAssistantId,
      outboundLeg,
      mapping: { legA: assistantIdLegA, legB: assistantIdLegB, original, legA_lang },
    });
  } catch (err) {
    console.error("[api/assistants] error", err);
    return res.status(500).json({ error: "internal_error" });
  }
}
