# API Endpoints Documentation

## 1. LiveKit Token API (`/api/token`)

**Method**: POST

**Request**: `{ roomName, participantName?, languages? }`

**Process**: Validates method/content-type, sanitizes inputs, creates AccessToken with identity/room/metadata, signs JWT, returns token with WebSocket URL.

**Response**: `{ token, wsUrl, room, identity, languages }`

**Security**: Server-side only, input sanitization, 1-hour TTL

## 2. Vapi Session API (`/api/vapi/session`)

**Method**: POST

**Request**: `{ aidA?, aidB?, languages? }`

**Process**: Validates UUIDs, checks against `VAPI_ALLOWED_ASSISTANT_IDS` if set, determines JWT algorithm (RS256 for PEM, HS256 for secret), creates ephemeral JWT with restrictions, signs JWT, returns token + assistants array.

**Response**: `{ token, assistants: [{ id, leg }] }`

**Security**: Ephemeral tokens (5min TTL), origin restrictions, assistant whitelist, no transient assistants

## 3. Assistants API (`/api/assistants`)

**Method**: POST

**Purpose**: Returns assistant UUIDs for Leg A and Leg B (fallback when not in URL params).

**Response**: `{ assistantIdLegA, assistantIdLegB }`

**Implementation**: Reads from `VAPI_AGENT_ID_LEG_A` and `VAPI_AGENT_ID_LEG_B` environment variables, validates UUIDs.

---

**Next**: See `05-configuration.md` for environment setup.
