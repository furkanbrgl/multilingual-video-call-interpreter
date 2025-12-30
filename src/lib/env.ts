
// src/lib/env.ts
// Typed environment loader with clear separation:
// - envClient: safe for browser (NEXT_PUBLIC_* only)
// - envServer: server-only secrets (API keys)
// - env: merged (primarily for server usage; avoid importing on the client)

const isServer = typeof window === 'undefined';


/** Client-safe values (browser) */
export const envClient = {
  LIVEKIT_URL: process.env.NEXT_PUBLIC_LIVEKIT_URL ?? '',
  VAPI_PUBLIC_KEY: process.env.NEXT_PUBLIC_VAPI_PUBLIC_KEY ?? '',
  // Origin used for token origin restrictions
  APP_URL: process.env.NEXT_PUBLIC_APP_URL ?? '',
} as const;

/** Server-only values (API routes, server actions, etc.) */
export const envServer = {
  LIVEKIT_API_KEY: process.env.LIVEKIT_API_KEY ?? '',
  LIVEKIT_API_SECRET: process.env.LIVEKIT_API_SECRET ?? '',
  // Legacy/optional
  VAPI_SECRET_KEY: process.env.VAPI_API_KEY ?? '',
  // JWT minting for Web SDK
  VAPI_ORG_ID: process.env.VAPI_ORG_ID ?? '',
  VAPI_PRIVATE_KEY: process.env.VAPI_PRIVATE_KEY ?? '',
  // Restrictions
  VAPI_ALLOWED_ASSISTANT_IDS: process.env.VAPI_ALLOWED_ASSISTANT_IDS ?? '',
  // Optional preconfigured assistants
  VAPI_AGENT_ID_LEG_A: process.env.VAPI_AGENT_ID_LEG_A ?? '',
  VAPI_AGENT_ID_LEG_B: process.env.VAPI_AGENT_ID_LEG_B ?? '',
  // Defaults
  CARTESIA_DEFAULT_EMOTION: process.env.CARTESIA_DEFAULT_EMOTION ?? 'neutral',
} as const;

/** Backward-compatible merged export. Avoid importing `env` in client components. */
export const env = { ...envClient, ...envServer } as const;

/** Validate server-side env */
export function validateServerEnv() {
  const required = [
    'LIVEKIT_API_KEY',
    'LIVEKIT_API_SECRET',
    'VAPI_ORG_ID',
    'VAPI_PRIVATE_KEY',
  ] as const;
  const missing = required.filter((k) => !envServer[k]);
  if (missing.length) {
    throw new Error(`Missing required server env: ${missing.join(', ')}`);
  }
}

/** Validate client-side env (non-fatal; logs in dev) */
export function validateClientEnv() {
  if (!envClient.LIVEKIT_URL) {
    // eslint-disable-next-line no-console
    console.error('Missing required client env: NEXT_PUBLIC_LIVEKIT_URL');
  }
  if (!envClient.VAPI_PUBLIC_KEY) {
    // eslint-disable-next-line no-console
    console.error('Missing required client env: NEXT_PUBLIC_VAPI_PUBLIC_KEY');
  }
  if (!envClient.APP_URL) {
    // eslint-disable-next-line no-console
    console.warn('NEXT_PUBLIC_APP_URL is missing; token origin restriction will be broad.');
  }
}

/** Deprecated combined validator */
export function validateEnv() {
  if (isServer) validateServerEnv();
  else validateClientEnv();
}

/** Typed, fail-fast getter for server env */
export function requireServerEnv() {
  validateServerEnv();
  const {
    LIVEKIT_API_KEY,
    LIVEKIT_API_SECRET,
    VAPI_SECRET_KEY,
    VAPI_ORG_ID,
    VAPI_PRIVATE_KEY,
    VAPI_ALLOWED_ASSISTANT_IDS,
    VAPI_AGENT_ID_LEG_A,
    VAPI_AGENT_ID_LEG_B,
    CARTESIA_DEFAULT_EMOTION,
  } = envServer;

  return {
    LIVEKIT_API_KEY,
    LIVEKIT_API_SECRET,
    VAPI_SECRET_KEY,
    VAPI_ORG_ID,
    VAPI_PRIVATE_KEY,
    VAPI_ALLOWED_ASSISTANT_IDS,
    VAPI_AGENT_ID_LEG_A,
    VAPI_AGENT_ID_LEG_B,
    CARTESIA_DEFAULT_EMOTION,
  } as const;
}

/** Typed, fail-fast getter for client env */
export function requireClientEnv() {
  validateClientEnv();
  const { LIVEKIT_URL, APP_URL, VAPI_PUBLIC_KEY } = envClient;
  if (!LIVEKIT_URL) throw new Error('NEXT_PUBLIC_LIVEKIT_URL is missing');
  if (!VAPI_PUBLIC_KEY) throw new Error('NEXT_PUBLIC_VAPI_PUBLIC_KEY is missing');
  // APP_URL optional; only warn via validateClientEnv()
  return { LIVEKIT_URL, APP_URL, VAPI_PUBLIC_KEY } as const;
}

/** Server-safe APP_URL getter (no client var enforcement in server routes) */
export function requireAppUrlForServer() {
  return envClient.APP_URL || '';
}
