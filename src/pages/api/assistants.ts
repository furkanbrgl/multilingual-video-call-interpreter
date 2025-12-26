
// src/pages/api/assistants.ts
import type { NextApiRequest, NextApiResponse } from 'next';
import { envServer } from '@/lib/env';

/** UUID v1–v5 matcher */
function isUuid(id?: string): boolean {
  if (!id) return false;
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id);
}

type AssistantsResponse = {
  assistantIdLegA: string;  // Local -> Remote
  assistantIdLegB: string;  // Remote -> Local
};

export default function handler(
  req: NextApiRequest,
  res: NextApiResponse<AssistantsResponse | { error: string }>
) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'method_not_allowed' });
  }

  try {
    const {
      VAPI_AGENT_ID_LEG_A,
      VAPI_AGENT_ID_LEG_B,
      VAPI_ALLOWED_ASSISTANT_IDS,
    } = envServer;

    if (!VAPI_AGENT_ID_LEG_A || !VAPI_AGENT_ID_LEG_B) {
      return res.status(500).json({ error: 'assistant_ids_not_configured' });
    }
    if (!isUuid(VAPI_AGENT_ID_LEG_A) || !isUuid(VAPI_AGENT_ID_LEG_B)) {
      return res.status(400).json({ error: 'assistant_ids_invalid_uuid' });
    }

    // MVP: env-configured IDs
    const assistantIdLegA = VAPI_AGENT_ID_LEG_A;
    const assistantIdLegB = VAPI_AGENT_ID_LEG_B;

    // Optional sanity: ensure restrictions include returned IDs
    const allowed = (VAPI_ALLOWED_ASSISTANT_IDS || '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    if (allowed.length > 0) {
      const allAllowed =
        allowed.includes(assistantIdLegA) && allowed.includes(assistantIdLegB);
      if (!allAllowed) {
        console.warn(
          '[api/assistants] Returned IDs are not fully covered by VAPI_ALLOWED_ASSISTANT_IDS. ' +
          'Update .env.local to include both IDs for token restrictions.'
        );
      }
    }

    return res.status(200).json({ assistantIdLegA, assistantIdLegB });
  } catch (err) {
    console.error('[api/assistants] error', err);
    return res.status(500).json({ error: 'internal_error' });
  }
}
