# Configuration & Environment Setup

## Client-Side (NEXT_PUBLIC_*)

**Required**:
- `NEXT_PUBLIC_LIVEKIT_URL`: LiveKit WebSocket URL
- `NEXT_PUBLIC_VAPI_PUBLIC_KEY`: Vapi public key

**Optional**:
- `NEXT_PUBLIC_APP_URL`: Application origin (for token restrictions)

## Server-Side

**Required**:
- `LIVEKIT_API_KEY`, `LIVEKIT_API_SECRET`: LiveKit credentials
- `VAPI_ORG_ID`: Vapi organization ID
- `VAPI_PRIVATE_KEY`: Vapi private key (PEM or secret)

**Optional**:
- `VAPI_ALLOWED_ASSISTANT_IDS`: Comma-separated assistant UUID whitelist
- `VAPI_AGENT_ID_LEG_A`, `VAPI_AGENT_ID_LEG_B`: Assistant IDs (fallback when not in URL)

## Environment Management

File: `src/lib/env.ts`

**Exports**: `envClient`, `envServer`, `env`

**Validation**: `validateServerEnv()`, `validateClientEnv()`, `requireServerEnv()`, `requireClientEnv()`

## Setup

1. Create `.env.local` in project root
2. Configure client variables (NEXT_PUBLIC_*)
3. Configure server variables
4. Get credentials from LiveKit and Vapi dashboards
5. Create two Vapi assistants and note UUIDs
6. Run `npm run dev`

## Security Best Practices

- Never commit `.env.local` (already in .gitignore)
- Use different keys for dev/prod
- Rotate keys regularly
- Restrict origins with `NEXT_PUBLIC_APP_URL`
- Whitelist assistants with `VAPI_ALLOWED_ASSISTANT_IDS`
- Use PEM keys for Vapi (more secure)

---

**Next**: See `06-workflow.md` for complete workflows.
