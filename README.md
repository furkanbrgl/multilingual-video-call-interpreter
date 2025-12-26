
# Multilingual Interpreter (MVP)

Two-party LiveKit room with bidirectional interpreted audio via Vapi agents.
- Magic Link join (name, room, language)
- Video tiles only (camera + mic)
- Two interpreter legs (P1→P2, P2→P1)
- Mix slider: original vs interpreted
- Basic controls: mute/unmute, end call
- Captions to be added in Milestone 3

## Quick start
1) Create a LiveKit Cloud project and note your URL, API Key, Secret.
2) Create two Vapi agents (Leg A = P1→P2, Leg B = P2→P1) and note their IDs.
3) Choose Cartesia voices (IVC) per target language; GPT-4o-mini & Deepgram Nova-3 keys ready.
4) Copy `.env.local.example` below, rename to `.env.local`, and fill values.
5) `pnpm i` (or `npm i`) then `pnpm dev`.
6) Open: http://localhost:3000/?room=test&name=Alice&lang=en  (and for the other participant)

## Env template (.env.local)
LIVEKIT_URL=https://<your-livekit-host>
LIVEKIT_API_KEY=lk_api_key
LIVEKIT_API_SECRET=lk_api_secret

VAPI_API_KEY=vapi_key
VAPI_AGENT_ID_LEG_A=agent_id_for_P1_to_P2
VAPI_AGENT_ID_LEG_B=agent_id_for_P2_to_P1

CARTESIA_DEFAULT_EMOTION=neutral
