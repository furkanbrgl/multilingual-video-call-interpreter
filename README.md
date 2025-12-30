# Multilingual Video Call Interpreter

A real-time video conferencing application with AI-powered simultaneous interpretation, enabling seamless multilingual communication between participants speaking different languages.

## 📑 Table of Contents

- [Overview](#-overview)
- [Features](#-features)
- [Architecture](#-architecture)
- [Prerequisites](#-prerequisites)
- [Installation](#-installation)
- [Configuration](#-configuration)
- [Usage Guide](#-usage-guide)
- [Technical Deep Dive](#-technical-deep-dive)
- [API Reference](#-api-reference)
- [Troubleshooting](#-troubleshooting)
- [Security](#-security)
- [Development](#-development)
- [Deployment](#-deployment)
- [Browser Compatibility](#-browser-compatibility)
- [Performance Considerations](#-performance-considerations)
- [Contributing](#-contributing)
- [License](#-license)

## 🎯 Overview

This application combines **LiveKit** for real-time video/audio communication and **Vapi** for AI-powered speech translation to create a bidirectional interpreter system. Participants can speak in their native language while hearing real-time translations in their preferred language.

### Use Cases

- **International Business Meetings**: Enable seamless communication between teams speaking different languages
- **Healthcare Consultations**: Facilitate doctor-patient communication across language barriers
- **Educational Sessions**: Support multilingual learning environments
- **Customer Support**: Provide real-time translation for customer service interactions
- **Legal Consultations**: Enable multilingual legal consultations

### How It Works

1. **Participant A** speaks in their native language (e.g., Turkish)
2. **Vapi Leg A** translates Turkish → English in real-time
3. **Participant B** hears the English translation
4. **Participant B** responds in English
5. **Vapi Leg B** translates English → Turkish in real-time
6. **Participant A** hears the Turkish translation

This creates a seamless bidirectional conversation where each participant speaks and hears in their preferred language.

## ✨ Features

### Core Features

- **Real-time Video Conferencing**: High-quality video calls powered by LiveKit with adaptive streaming
- **AI-Powered Translation**: Simultaneous interpretation using Vapi's AI assistants with GPT-4o
- **Bidirectional Interpretation**: Each participant hears translations in their preferred language
- **Real-time Captions**: Live transcription and translation captions for both participants
- **Audio Mixing Control**: Adjustable mix between original and translated audio
- **Latency Monitoring**: Real-time latency statistics (P50, P90) for translation quality
- **WebRTC Audio Processing**: Advanced audio routing using Web Audio API
- **Multi-language Support**: Configurable language pairs for any supported languages

### Advanced Features

- **Automatic Track Subscription**: Automatically subscribes to translated audio tracks
- **Audio Element Keep-Alive**: Maintains audio element state to prevent muted tracks
- **Fallback Audio Capture**: Multiple methods for capturing Vapi audio (WebRTC + captureStream)
- **Participant Management**: Real-time participant list and status
- **Video Tiles**: Adaptive video quality based on visibility and network conditions
- **Magic Link Generation**: Easy room sharing with pre-configured language settings

## 🏗️ Architecture

### Technology Stack

| Component | Technology | Version | Purpose |
|-----------|-----------|---------|---------|
| Frontend Framework | Next.js | 14.0.0 | React framework with SSR/SSG |
| UI Library | React | 18.2.0 | Component-based UI |
| Video/Audio | LiveKit Client SDK | 2.16.1 | Real-time communication |
| Server SDK | LiveKit Server SDK | 2.15.0 | Token generation |
| AI Translation | Vapi Web SDK | 1.4.2 | Speech translation |
| Audio Processing | Web Audio API | Native | Audio mixing and routing |
| Language | TypeScript | 5.0.0 | Type-safe development |
| Authentication | Jose | 6.1.3 | JWT token signing |
| Components | LiveKit Components | 2.9.17 | Pre-built UI components |

### System Architecture Diagram

```
┌─────────────────────────────────────────────────────────────────┐
│                         Browser Client                          │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │                    React Application                      │  │
│  │  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐  │  │
│  │  │   Room Page  │  │  MixGraph    │  │ VideoTiles   │  │  │
│  │  └──────┬───────┘  └──────┬───────┘  └──────┬───────┘  │  │
│  │         │                  │                  │           │  │
│  │  ┌──────▼──────────────────▼──────────────────▼──────┐  │  │
│  │  │         useInterpreterSession Hook                  │  │  │
│  │  │  ┌──────────────┐         ┌──────────────┐         │  │  │
│  │  │  │  LiveKit SDK │         │  Vapi SDK    │         │  │  │
│  │  │  └──────┬───────┘         └──────┬───────┘         │  │  │
│  │  └─────────┼─────────────────────────┼─────────────────┘  │  │
│  └────────────┼─────────────────────────┼─────────────────────┘  │
└───────────────┼─────────────────────────┼─────────────────────────┘
                │                         │
                │ WebRTC                  │ WebSocket
                │                         │
    ┌───────────▼──────────┐   ┌─────────▼──────────┐
    │   LiveKit Server     │   │   Vapi API         │
    │  - Room Management   │   │  - Translation     │
    │  - Media Routing     │   │  - Voice Synthesis │
    │  - Token Validation  │   │  - Transcription  │
    └──────────────────────┘   └───────────────────┘
```

### Data Flow

```
┌─────────────┐                    ┌─────────────┐
│ Participant │                    │ Participant │
│     A       │                    │     B       │
│  (Turkish)  │                    │  (English)  │
└──────┬──────┘                    └──────┬──────┘
       │                                   │
       │ 1. Speaks Turkish                 │
       ├───────────────────────────────────┤
       │                                   │
       │ 2. Vapi Leg A (tr→en)            │
       │    Translates to English          │
       │                                   │
       │                                   │ 3. Hears English
       │                                   │
       │                                   │ 4. Speaks English
       │                                   ├───────────────────┤
       │                                   │                   │
       │                                   │ 5. Vapi Leg B     │
       │                                   │    (en→tr)        │
       │                                   │                   │
       │ 6. Hears Turkish ─────────────────┘                   │
       │                                                         │
       └─────────────────────────────────────────────────────────┘
```

### Component Hierarchy

```
RoomPage
├── Header
│   ├── Room Name
│   ├── Start Audio Button
│   ├── Start/Stop Interpreter Buttons
│   └── Latency Badges
├── Language Info Bar
├── ParticipantsBar
│   └── Remote Participant List
├── VideoTiles
│   ├── Local Video Tile
│   └── Remote Video Tiles
├── Captions Section (optional)
│   ├── Leg A Captions
│   └── Leg B Captions
└── MixGraph
    ├── Translated Audio Control
    ├── Original Audio Control (optional)
    └── Combined Mix Preview
```

### File Structure

```
VIDEO-CALL/
├── src/
│   ├── components/
│   │   ├── MixGraph.tsx          # Web Audio API mixing and routing
│   │   │                          # - Creates audio graph for original/translated streams
│   │   │                          # - Provides gain control and level monitoring
│   │   │                          # - Routes audio to speakers
│   │   ├── VideoTiles.tsx        # Video display for participants
│   │   │                          # - Displays local camera feed
│   │   │                          # - Displays remote participant video feeds
│   │   │                          # - Handles track subscription
│   │   ├── ParticipantsBar.tsx   # Participant list display
│   │   │                          # - Shows remote participant names
│   │   │                          # - Displays connection status
│   │   ├── LatencyBadge.tsx      # Latency statistics display
│   │   │                          # - Shows P50 and P90 latency
│   │   │                          # - Color-coded based on latency
│   │   └── MixControl.tsx        # Audio mixing controls (legacy/unused)
│   │
│   ├── hooks/
│   │   ├── useInterpreterSession.ts  # Main interpreter session logic
│   │   │                              # - LiveKit room connection
│   │   │                              # - Vapi client management
│   │   │                              # - Audio capture and publishing
│   │   │                              # - Track subscription
│   │   │                              # - Latency tracking
│   │   │                              # - Caption management
│   │   ├── useLatencyStats.ts        # Latency tracking utility
│   │   │                              # - Sliding window statistics
│   │   │                              # - P50/P90 calculation
│   │   ├── useLiveKitRoom.ts         # LiveKit room management (legacy/unused)
│   │   └── useInterpreter.ts         # Legacy interpreter hook (unused)
│   │
│   ├── lib/
│   │   ├── env.ts                    # Environment variable management
│   │   │                              # - Client/server separation
│   │   │                              # - Validation functions
│   │   │                              # - Type-safe getters
│   │   ├── audio.ts                  # Audio utilities
│   │   │                              # - getAudioContext()
│   │   │                              # - resumeAudioContext()
│   │   │                              # - silenceMediaElement()
│   │   └── originalFallback.ts       # Fallback audio capture (unused)
│   │
│   ├── pages/
│   │   ├── index.tsx                 # Landing/join page
│   │   │                              # - Room name input
│   │   │                              # - Participant name input
│   │   │                              # - Language selection
│   │   │                              # - Magic link generation
│   │   ├── _app.tsx                  # App wrapper
│   │   │                              # - Global styles
│   │   │                              # - Error boundaries
│   │   ├── room/
│   │   │   └── [room].tsx           # Main room page
│   │   │                              # - Uses useInterpreterSession hook
│   │   │                              # - Renders video tiles
│   │   │                              # - Renders MixGraph
│   │   │                              # - Displays captions
│   │   │                              # - Shows latency badges
│   │   └── api/
│   │       ├── token.ts              # LiveKit token generation
│   │       │                          # - POST /api/token
│   │       │                          # - Generates JWT token
│   │       │                          # - Returns token + WebSocket URL
│   │       ├── assistants.ts         # Vapi assistant configuration
│   │       │                          # - POST /api/assistants
│   │       │                          # - Returns configured assistant IDs
│   │       └── vapi/
│   │           └── session.ts        # Vapi session token generation
│   │                                  # - POST /api/vapi/session
│   │                                  # - Generates Vapi JWT token
│   │                                  # - Validates assistant IDs
│   │                                  # - Returns token + assistant list
│   │
│   └── styles/
│       └── globals.css               # Global styles
│                                  # - Base styles
│                                  # - Component styles
│
├── public/                           # Static assets
├── .env.local                       # Environment variables (not in git)
├── .gitignore                       # Git ignore rules
├── next.config.js                   # Next.js configuration
├── tsconfig.json                    # TypeScript configuration
├── package.json                     # Dependencies
└── README.md                        # This file
```

### File-by-File Documentation

#### `src/hooks/useInterpreterSession.ts`

**Purpose:** Main hook that manages the entire interpreter session lifecycle.

**Key Functions:**
- `isTranslatedPub(pub)`: Checks if a track publication is a translated track
- `isMicrophonePub(pub)`: Checks if a track publication is a microphone track
- `findVapiAudioElement()`: Finds Vapi's HTMLAudioElement in the DOM
- `useInterpreterSession(opts)`: Main hook function

**Internal Refs:**
- `roomRef`: LiveKit Room instance
- `vapiRef`: Vapi client instance
- `vapiAudioElRef`: Vapi audio element reference
- `translatedPubRef`: Published translated track reference
- `startingRef`: Guard to prevent concurrent starts
- `audioCtxRef`: AudioContext reference

**Key Effects:**
1. **Room Connection**: Connects to LiveKit room on mount
2. **Track Subscription**: Subscribes to translated tracks from remote participants
3. **Track Published Listener**: Listens for new track publications
4. **Periodic Check**: Checks for missed translated tracks every 3 seconds
5. **Cleanup**: Cleans up on unmount

#### `src/components/MixGraph.tsx`

**Purpose:** Web Audio API component for mixing and routing audio streams.

**Props:**
```typescript
type MixGraphProps = {
  originalStream: MediaStream | null;      // Optional: Remote microphone
  translatedStream: MediaStream | null;   // Required: Remote translated audio
  audioCtxRef: React.MutableRefObject<AudioContext | null>;
  audioReady: boolean;
};
```

**Internal Audio Graph:**
```
MediaStream (Original)
  └─> MediaStreamAudioSourceNode
      └─> GainNode (origGain, default: 0.25)
          └─> AnalyserNode (fftSize: 2048)
              └─> AudioContext.destination

MediaStream (Translated)
  └─> MediaStreamAudioSourceNode
      └─> GainNode (trGain, default: 0.9)
          └─> AnalyserNode (fftSize: 2048)
              └─> AudioContext.destination
```

**Features:**
- Real-time RMS level monitoring (using `getFloatTimeDomainData`)
- Gain control with dB display
- Visual level meters (0-100% scaled from RMS)
- Track state hints (present/muted/disabled/ended)
- Automatic cleanup on unmount

#### `src/pages/room/[room].tsx`

**Purpose:** Main room page that renders the interpreter interface.

**Key Features:**
- Reads language configuration from URL parameters (`o`, `a`, `b`)
- Renders video tiles for local and remote participants
- Displays latency badges for both legs
- Shows real-time captions (toggleable)
- Provides audio controls (Start Audio, Start Interpreter, Stop Interpreter)
- Renders MixGraph component
- Shows debug information (audio state, stream status)

**URL Parameters:**
- `room`: Room name (path parameter)
- `o`: Original language (what you speak)
- `a`: Leg A language (what remote hears)
- `b`: Leg B language (what you hear)
- `name`: Participant name (optional)

#### `src/lib/audio.ts`

**Purpose:** Audio utility functions.

**Functions:**
- `getAudioContext()`: Gets or creates singleton AudioContext
- `resumeAudioContext(ctx?)`: Resumes suspended AudioContext
- `silenceMediaElement(el)`: Silences an audio element without breaking routing
  - Sets `muted = false`, `volume = 0`
  - Hides element with CSS (opacity: 0, position: fixed)
  - Sets `playsinline` attribute

#### `src/lib/env.ts`

**Purpose:** Environment variable management with client/server separation.

**Exports:**
- `envClient`: Client-safe variables (`NEXT_PUBLIC_*`)
- `envServer`: Server-only variables (API keys, secrets)
- `validateServerEnv()`: Validates required server variables
- `validateClientEnv()`: Validates required client variables
- `requireServerEnv()`: Gets server env (throws if missing)
- `requireClientEnv()`: Gets client env (throws if missing)

## 📋 Prerequisites

### Required Accounts

1. **LiveKit Cloud** (or self-hosted LiveKit server)
   - Sign up at https://cloud.livekit.io
   - Create a project
   - Note your WebSocket URL, API Key, and API Secret

2. **Vapi Account**
   - Sign up at https://vapi.ai
   - Create an organization
   - Generate a Private Key (PKCS8 format)
   - Note your Organization ID

3. **Cartesia Account** (for voice synthesis)
   - Sign up at https://cartesia.ai
   - Select voice IDs for your target languages
   - Note the voice IDs for configuration

4. **Deepgram Account** (for speech transcription)
   - Sign up at https://deepgram.com
   - Get API key
   - Configure in Vapi assistants

### System Requirements

- **Node.js**: 18.0.0 or higher
- **npm**: 9.0.0 or higher (or pnpm 8.0.0+)
- **Browser**: Chrome 90+, Firefox 88+, Safari 14+, Edge 90+
- **Internet**: Stable connection for WebRTC (minimum 1 Mbps upload/download)

### Browser Permissions

The application requires:
- **Microphone**: For speech input
- **Camera**: For video calls (optional but recommended)
- **Audio Playback**: For hearing translations

## 🚀 Installation

### Step 1: Clone the Repository

```bash
git clone <repository-url>
cd VIDEO-CALL
```

### Step 2: Install Dependencies

```bash
npm install
# or
pnpm install
```

### Step 3: Create Environment File

Create a `.env.local` file in the root directory:

```bash
cp .env.local.example .env.local
# Then edit .env.local with your credentials
```

### Step 4: Configure Environment Variables

Edit `.env.local` with your actual credentials:

```bash
# ============================================
# LiveKit Configuration (Required)
# ============================================
# WebSocket URL for LiveKit server (public, safe to expose)
NEXT_PUBLIC_LIVEKIT_URL=wss://your-livekit-instance.livekit.cloud

# LiveKit API credentials (secret, server-side only)
LIVEKIT_API_KEY=your_livekit_api_key
LIVEKIT_API_SECRET=your_livekit_api_secret

# ============================================
# Vapi Configuration (Required)
# ============================================
# Vapi organization ID (sensitive, server-side only)
VAPI_ORG_ID=org_1234567890abcdef

# Vapi private key in PKCS8 format (secret, server-side only)
# IMPORTANT: Use \n for newlines, not actual line breaks
VAPI_PRIVATE_KEY=-----BEGIN PRIVATE KEY-----\nMIIEvQIBADANBgkqhkiG9w0BAQEFAASCBKcwggSjAgEAAoIBAQC...\n-----END PRIVATE KEY-----

# Vapi public key (safe to expose, client-side)
NEXT_PUBLIC_VAPI_PUBLIC_KEY=pk_1234567890abcdef

# ============================================
# Vapi Assistant IDs (Required)
# ============================================
# Leg A: Translates from your language to remote participant's language
# Example: If you speak Turkish and remote hears English, this translates Turkish → English
VAPI_AGENT_ID_LEG_A=assistant_leg_a_uuid_here

# Leg B: Translates from remote participant's language to your language
# Example: If remote speaks English and you hear Turkish, this translates English → Turkish
VAPI_AGENT_ID_LEG_B=assistant_leg_b_uuid_here

# ============================================
# Optional Configuration
# ============================================
# Restrict which assistant IDs can be used (comma-separated, no spaces)
# If not set, all assistant IDs are allowed
# If set, only listed IDs can be used (provides security)
VAPI_ALLOWED_ASSISTANT_IDS=assistant_id_1,assistant_id_2,assistant_id_3

# Application URL for token origin restrictions (optional but recommended)
# Used to restrict Vapi tokens to specific origins
# Development: http://localhost:3000
# Production: https://yourdomain.com
NEXT_PUBLIC_APP_URL=http://localhost:3000

# Cartesia default emotion for voice synthesis (optional)
# Options: neutral, happy, sad, angry, fearful, disgusted, surprised
# Default: neutral
CARTESIA_DEFAULT_EMOTION=neutral

# Legacy Vapi API key (optional, deprecated)
# VAPI_API_KEY=your_legacy_vapi_api_key
```

#### Complete Environment Variable Reference

| Variable | Type | Required | Client/Server | Description | Example |
|----------|------|----------|---------------|-------------|---------|
| `NEXT_PUBLIC_LIVEKIT_URL` | string | ✅ Yes | Client | LiveKit WebSocket URL | `wss://your-instance.livekit.cloud` |
| `LIVEKIT_API_KEY` | string | ✅ Yes | Server | LiveKit API key | `APxxxxxxxxxxxxx` |
| `LIVEKIT_API_SECRET` | string | ✅ Yes | Server | LiveKit API secret | `xxxxxxxxxxxxxxxxxxxxx` |
| `VAPI_ORG_ID` | string | ✅ Yes | Server | Vapi organization ID | `org_1234567890abcdef` |
| `VAPI_PRIVATE_KEY` | string | ✅ Yes | Server | Vapi private key (PKCS8) | `-----BEGIN PRIVATE KEY-----\n...` |
| `NEXT_PUBLIC_VAPI_PUBLIC_KEY` | string | ✅ Yes | Client | Vapi public key | `pk_1234567890abcdef` |
| `VAPI_AGENT_ID_LEG_A` | string | ✅ Yes | Server | Leg A assistant UUID | `assistant-uuid-here` |
| `VAPI_AGENT_ID_LEG_B` | string | ✅ Yes | Server | Leg B assistant UUID | `assistant-uuid-here` |
| `VAPI_ALLOWED_ASSISTANT_IDS` | string | ❌ No | Server | Comma-separated allowed IDs | `id1,id2,id3` |
| `NEXT_PUBLIC_APP_URL` | string | ❌ No | Client | App URL for origin restriction | `https://yourdomain.com` |
| `CARTESIA_DEFAULT_EMOTION` | string | ❌ No | Server | Default voice emotion | `neutral` |
| `VAPI_API_KEY` | string | ❌ No | Server | Legacy Vapi API key | (deprecated) |

#### Getting Your Credentials

**LiveKit Credentials:**
1. Go to https://cloud.livekit.io
2. Create a new project or select existing
3. Navigate to Settings → API Keys
4. Copy the WebSocket URL, API Key, and API Secret

**Vapi Credentials:**
1. Go to https://vapi.ai
2. Sign in to your account
3. Navigate to Settings → Organization
4. Copy the Organization ID
5. Generate a new Private Key (PKCS8 format)
6. Copy the Public Key from Settings → API Keys

**Vapi Assistant IDs:**
1. Go to Vapi Dashboard → Assistants
2. Create or select your assistants (see Step 5)
3. Copy the Assistant ID (UUID format) from each assistant

**Important Notes:**
- The `VAPI_PRIVATE_KEY` must be in **PKCS8 format** (not PKCS1)
- Use `\n` for newlines in the private key (not actual line breaks)
- Never commit `.env.local` to version control
- Client-side variables (`NEXT_PUBLIC_*`) are exposed to the browser
- Server-side variables are never exposed to the browser

### Step 5: Configure Vapi Assistants

You need to create two Vapi assistants in the Vapi dashboard:

#### Assistant Configuration: Leg A (e.g., Turkish → English)

1. **Go to Vapi Dashboard** → Assistants → Create New
2. **Basic Settings**:
   - Name: `Interpreter Leg A (tr → en)`
   - First Message Mode: `assistant-waits-for-user`
3. **Transcriber Settings**:
   - Provider: `Deepgram`
   - Model: `nova-3-general`
   - Language: `tr` (Turkish) - **This is the INPUT language**
   - Enable Numerals: `true` (optional)
4. **Model Settings**:
   - Provider: `OpenAI`
   - Model: `gpt-4o`
   - System Prompt:
     ```
     You are a simultaneous interpreter. Translate the speaker's utterances into English.
     Do not ask questions, do not add content, and only translate what is spoken.
     Keep outputs short, natural, neutral.
     Do not repeat previous turns; use only the current utterance.
     ```
5. **Voice Settings**:
   - Provider: `Cartesia`
   - Model: `sonic-3`
   - Voice ID: Select an **English** voice
   - Speed: `0.8` (adjustable)
6. **Save** and note the Assistant ID

#### Assistant Configuration: Leg B (e.g., English → Turkish)

1. **Create New Assistant**
2. **Basic Settings**:
   - Name: `Interpreter Leg B (en → tr)`
   - First Message Mode: `assistant-waits-for-user`
3. **Transcriber Settings**:
   - Provider: `Deepgram`
   - Model: `nova-3-general`
   - Language: `en` (English) - **This is the INPUT language**
4. **Model Settings**:
   - Provider: `OpenAI`
   - Model: `gpt-4o`
   - System Prompt:
     ```
     You are a simultaneous interpreter. Translate the speaker's utterances into Turkish.
     Do not ask questions, do not add content, and only translate what is spoken.
     Keep outputs short, natural, neutral.
     Do not repeat previous turns; use only the current utterance.
     ```
5. **Voice Settings**:
   - Provider: `Cartesia`
   - Model: `sonic-3`
   - Voice ID: Select a **Turkish** voice
   - Speed: `0.8` (adjustable)
6. **Save** and note the Assistant ID

**Critical Configuration Notes:**
- ⚠️ **Transcriber language** = Input language (what the user speaks)
- ⚠️ **Voice language** = Output language (what the user hears)
- ⚠️ **System prompt** must explicitly state the target language
- ⚠️ If you see a warning about transcriber/voice language mismatch, **ignore it** for interpreters (this is expected)

### Step 6: Run the Development Server

```bash
npm run dev
# or
pnpm dev
```

The application will be available at `http://localhost:3000`

### Step 7: Verify Installation

1. Open `http://localhost:3000` in your browser
2. You should see the join page
3. Check browser console for any errors
4. Verify environment variables are loaded (check network tab for API calls)

## 📖 Usage Guide

### Quick Start

1. **Open the application** in your browser: `http://localhost:3000`
2. **Fill in the join form**:
   - Room name: `meeting-1`
   - Your name: `alice`
   - Your language: `Turkish`
   - Leg A target (remote hears): `English`
   - Leg B target (you hear): `Turkish`
3. **Click "Join"** or use the generated "Magic Link"
4. **Grant permissions** when prompted (microphone, camera)
5. **Click "Start Audio"** to enable audio playback
6. **Click "Start Interpreter"** to begin translation
7. **Start speaking** in your configured language

### Detailed Usage

#### Joining a Room

**Method 1: Using the Join Page**

1. Navigate to `http://localhost:3000`
2. Fill in the form:
   - **Room**: Name of the room (e.g., `meeting-1`)
   - **Name**: Your participant name (e.g., `alice`)
   - **Your language (o)**: Language you will speak (e.g., `Turkish`)
   - **Leg A target (a)**: Language remote participant will hear (e.g., `English`)
   - **Leg B target (b)**: Language you will hear (e.g., `Turkish`)
   - **Leg A assistant UUID (aidA)**: Optional, override default Leg A assistant
   - **Leg B assistant UUID (aidB)**: Optional, override default Leg B assistant
3. Click **"Join"** or **"Copy Magic Link"** to share with others

**Method 2: Direct URL**

Navigate directly to a room using URL parameters:

```
http://localhost:3000/room/meeting-1?o=tr&a=en&b=tr&name=alice
```

**URL Parameters:**
- `room`: Room name (path parameter)
- `o`: Original language (what you speak) - ISO 639-1 code (e.g., `tr`, `en`)
- `a`: Leg A language (what remote hears) - ISO 639-1 code
- `b`: Leg B language (what you hear) - ISO 639-1 code
- `name`: Your participant name (optional, auto-generated if not provided)
- `aidA`: Override Leg A assistant ID (optional)
- `aidB`: Override Leg B assistant ID (optional)

#### Example Configurations

**Scenario 1: Turkish ↔ English**

**Browser 1 (Turkish Speaker):**
```
http://localhost:3000/room/meeting-1?o=tr&a=en&b=tr&name=turkish-speaker
```
- Speaks: Turkish
- Remote hears: English (via Leg A)
- You hear: Turkish (via Leg B from remote)

**Browser 2 (English Speaker):**
```
http://localhost:3000/room/meeting-1?o=en&a=tr&b=en&name=english-speaker
```
- Speaks: English
- Remote hears: Turkish (via Leg A)
- You hear: English (via Leg B from remote)

**Scenario 2: Spanish ↔ French**

**Browser 1 (Spanish Speaker):**
```
http://localhost:3000/room/meeting-1?o=es&a=fr&b=es&name=spanish-speaker
```

**Browser 2 (French Speaker):**
```
http://localhost:3000/room/meeting-1?o=fr&a=es&b=fr&name=french-speaker
```

#### Using the Application

1. **Start Audio** (Required First Step)
   - Click the **"Start Audio"** button
   - This resumes the AudioContext (required by browser autoplay policies)
   - You should see: `[lk] ✅ room.startAudio() success` in console

2. **Start Interpreter**
   - Click the **"Start Interpreter"** button
   - This initializes the Vapi client and begins translation
   - You should see: `[vapi] ✅ started` in console
   - Wait for `[vapi] 📞 call-start event` to confirm connection

3. **Speak**
   - Speak clearly in your configured language
   - You should see transcripts in the console: `[vapi] 📝 Transcript (user): "..."`
   - The system will automatically capture and publish translated audio

4. **Listen**
   - You will hear translations in your target language (Leg B)
   - Remote participant hears your translations in their target language (Leg A)
   - Check latency badges for translation quality metrics

5. **View Captions** (Optional)
   - Toggle **"Show captions"** checkbox to display real-time captions
   - Leg A captions: What remote participant hears
   - Leg B captions: What you hear

6. **Adjust Audio Mix** (Optional)
   - Check **"Monitor original"** to hear original audio alongside translations
   - Adjust gain sliders for translated and original audio
   - Use the preview element to monitor the mix

7. **Stop Interpreter**
   - Click **"Stop Interpreter"** to end translation
   - This cleans up Vapi resources and stops audio capture

#### Controls Reference

| Control | Purpose | When to Use |
|---------|---------|-------------|
| **Start Audio** | Resumes AudioContext | First step, required for audio playback |
| **Start Interpreter** | Begins translation session | After starting audio, when ready to translate |
| **Stop Interpreter** | Ends translation session | When done with translation |
| **Show captions** | Toggle caption display | To see real-time transcripts |
| **Monitor original** | Hear original audio | To verify what remote is saying |
| **Gain sliders** | Adjust audio volume | To balance translated/original audio |

#### Best Practices

1. **Use Headphones**: Critical to prevent feedback loops
2. **Speak Clearly**: Better speech recognition = better translations
3. **Wait for Translation**: Allow time for translation to complete before speaking again
4. **Monitor Latency**: Check latency badges - higher latency may indicate network issues
5. **Check Console**: Monitor console logs for errors or warnings
6. **Test Audio**: Use "Monitor original" to verify audio is working

## 🔧 Technical Deep Dive

### Audio Routing Architecture

The application uses a sophisticated multi-stage audio routing system:

```
┌─────────────────────────────────────────────────────────────┐
│                    Audio Sources                            │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│  1. Remote Microphone (Original Audio)                     │
│     └─> MediaStream ──┐                                    │
│                        │                                    │
│  2. Vapi Translated Audio                                  │
│     └─> captureStream() ──┐                               │
│                            │                                │
│                            ▼                                │
│                    ┌───────────────┐                        │
│                    │  Web Audio API │                        │
│                    │    MixGraph    │                        │
│                    └───────┬───────┘                        │
│                            │                                │
│                    ┌───────▼───────┐                        │
│                    │  Gain Nodes   │                        │
│                    │  (Volume Ctrl)│                        │
│                    └───────┬───────┘                        │
│                            │                                │
│                    ┌───────▼───────┐                        │
│                    │ Analyser Nodes │                        │
│                    │  (Level Meter) │                        │
│                    └───────┬───────┘                        │
│                            │                                │
│                    ┌───────▼───────┐                        │
│                    │  Destination   │                        │
│                    │  (Speakers)   │                        │
│                    └───────────────┘                        │
└─────────────────────────────────────────────────────────────┘
```

### Vapi Audio Capture Methods

The application uses a sophisticated audio capture mechanism to extract translated audio from Vapi. The implementation uses `HTMLAudioElement.captureStream()` as the primary method, with Web Audio API routing for reliable publishing.

#### Current Implementation: captureStream() + Web Audio API

**Step 1: Find Vapi Audio Element**
```typescript
function findVapiAudioElement(): HTMLAudioElement | null {
  const els = Array.from(document.querySelectorAll("audio")) as HTMLAudioElement[];
  
  // Prefer already marked element
  const marked = els.find((a) => a.dataset.vapiAudio === "1");
  if (marked) return marked;
  
  // Filter out preview elements
  const candidates = els.filter((a) => !isPreviewAudio(a));
  
  // Prefer elements without controls, with srcObject/src, or autoplay
  const candidate = candidates
    .sort((a, b) => Number(!!a.controls) - Number(!!b.controls))
    .find((a) => !!a.srcObject || !!a.src || a.autoplay) ?? null;
  
  if (candidate) candidate.dataset.vapiAudio = "1";
  return candidate;
}
```

**Step 2: Capture Stream from Audio Element**
```typescript
// Wait for Vapi speech-start event
vapiClient.on('speech-start', async () => {
  const audioEl = findVapiAudioElement();
  if (!audioEl) return;
  
  // Critical: Element must be unmuted and playing
  audioEl.muted = false;
  audioEl.volume = 1;
  await audioEl.play();
  
  // Wait for audio to actually start
  await new Promise(resolve => setTimeout(resolve, 500));
  if (audioEl.currentTime === 0) {
    // Audio hasn't started yet, wait more
    return;
  }
  
  // Capture the stream
  const capturedStream = audioEl.captureStream();
  
  // Store reference for keep-alive
  vapiAudioElRef.current = audioEl;
});
```

**Step 3: Route Through Web Audio API**
```typescript
// Create Web Audio API graph for reliable publishing
const audioCtx = audioCtxRef.current;
const sourceNode = audioCtx.createMediaElementSource(audioEl);
const destNode = audioCtx.createMediaStreamDestination();

sourceNode.connect(destNode);

// Publish the MediaStreamDestination stream (more reliable)
const track = new LocalAudioTrack(destNode.stream.getAudioTracks()[0], {
  name: 'translated',
  source: Track.Source.Unknown,
});

await room.localParticipant.publishTrack(track);
```

**Step 4: Keep-Alive Mechanism**
```typescript
// Keep audio element playing to prevent muted tracks
const keepAliveInterval = setInterval(() => {
  const audioEl = vapiAudioElRef.current;
  if (!audioEl) return;
  
  // Ensure element is playing, unmuted, and at full volume
  if (audioEl.paused) {
    audioEl.play().catch(console.error);
  }
  if (audioEl.muted) {
    audioEl.muted = false;
  }
  if (audioEl.volume < 1) {
    audioEl.volume = 1;
  }
  
  // Log state for debugging
  console.log('[vapi] ✅ Audio element keep-alive check', {
    currentTime: audioEl.currentTime,
    paused: audioEl.paused,
    muted: audioEl.muted,
    volume: audioEl.volume,
  });
}, 1000); // Check every second
```

**Why This Approach?**

1. **Reliability**: `captureStream()` is well-supported in Chrome/Edge
2. **Track State**: Keeping element playing prevents tracks from becoming muted
3. **Web Audio Routing**: Using MediaStreamDestination provides more control
4. **Fallback**: If captureStream fails, Web Audio API can still route audio

**Critical Requirements:**
1. ✅ Audio element must be **unmuted** (`muted = false`)
2. ✅ Audio element must be **playing** (`paused = false`)
3. ✅ Audio element must have **volume = 1**
4. ✅ Wait for `currentTime > 0` to ensure audio is flowing
5. ✅ Keep element playing after capture (keep-alive interval)
6. ✅ Element must have `srcObject` or `src` set (Vapi sets this)

**Alternative Method: WebRTC PeerConnection (Not Currently Used)**

The codebase has infrastructure for WebRTC PeerConnection method, but it's not the primary approach:

```typescript
// This would find RTCPeerConnection in Vapi client internals
function findPeerConnection(vapiClient: Vapi): RTCPeerConnection | null {
  // Deep inspection of Vapi client to find PeerConnection
  // Not always available, depends on Vapi SDK version
}

// If found, extract audio track directly
const peerConnection = findPeerConnection(vapiClient);
if (peerConnection) {
  const receivers = peerConnection.getReceivers();
  const audioTrack = receivers.find(r => r.track.kind === 'audio')?.track;
  if (audioTrack) {
    // Use this track directly (lower latency)
  }
}
```

**Advantages of PeerConnection Method:**
- Direct access to audio stream (no HTML element needed)
- Potentially lower latency
- No need to keep audio element playing

**Limitations:**
- Not always available (depends on Vapi SDK version)
- Requires deep inspection of Vapi client internals
- May break with Vapi SDK updates

**Current Status:** The application uses `captureStream()` as the primary method because it's more reliable and doesn't depend on Vapi SDK internals.

### LiveKit Track Management

#### Track Types

1. **Local Tracks**:
   - **Camera Video**: Published for remote participants
   - **Microphone Audio**: Captured but NOT published (to prevent feedback)

2. **Remote Tracks**:
   - **Video Tracks**: Subscribed and displayed in video tiles
   - **Translated Audio Tracks**: Subscribed and routed to speakers
   - **Microphone Tracks**: Ignored (not subscribed) to prevent echo

#### Track Subscription Logic

```typescript
// Automatically subscribes to translated tracks
if (isTranslatedPub(pub) && !pub.isSubscribed) {
  pub.setSubscribed(true);
}

// Ignores microphone tracks to prevent echo
if (isMicrophonePub(pub)) {
  // Don't subscribe - prevents echo
  return;
}
```

#### Track Filtering

- **Translated Tracks**: Identified by track name containing "translated" or "interp"
- **Microphone Tracks**: Identified by source === Track.Source.Microphone or name containing "mic"
- **Local Participant Tracks**: Filtered out to prevent feedback loops

### Latency Tracking

The application tracks translation latency using a sliding window approach:

```typescript
// Measures time from speech detection to audio playback
const latency = audioPlaybackTime - speechDetectionTime;

// Tracks statistics
- P50: Median latency (50th percentile)
- P90: 90th percentile latency
- Sample size: Number of measurements
```

**Latency Components:**
1. **Speech Detection**: Time to detect speech input
2. **Transcription**: Deepgram transcription time
3. **Translation**: GPT-4o translation time
4. **Voice Synthesis**: Cartesia voice generation time
5. **Audio Transmission**: Network transmission time
6. **Audio Playback**: Browser audio playback time

**Typical Latency:**
- P50: 1-2 seconds
- P90: 2-4 seconds
- Depends on network conditions and Vapi processing time

### Web Audio API Graph

```
MediaStreamSource (Original)
    └─> GainNode (Original Gain)
        └─> AnalyserNode (Original Level)
            └─> AudioContext.destination (Speakers)
            └─> MediaStreamAudioDestinationNode (Preview)

MediaStreamSource (Translated)
    └─> GainNode (Translated Gain)
        └─> AnalyserNode (Translated Level)
            └─> AudioContext.destination (Speakers)
            └─> MediaStreamAudioDestinationNode (Preview)
```

### Event Flow

```
1. User clicks "Start Interpreter"
   └─> useInterpreterSession.startInterpreter()
       └─> Vapi client.start(assistantId)
           └─> [vapi] call-start event
               └─> Wait for speech-start
                   └─> [vapi] speech-start event
                       └─> Capture audio stream
                           └─> publishTranslatedTrack()
                               └─> LiveKit publishes track
                                   └─> Remote participant subscribes
                                       └─> Audio plays on remote
```

## 📝 API Reference

### `/api/token` (POST)

Generates a LiveKit access token for joining a room.

**Endpoint:** `POST /api/token`

**Request Headers:**
```
Content-Type: application/json
```

**Request Body:**
```json
{
  "roomName": "meeting-1",
  "participantName": "alice",
  "languages": {
    "original": "tr",
    "legA": "en",
    "legB": "tr"
  }
}
```

**Request Parameters:**
- `roomName` (string, required): Name of the room to join (alphanumeric, max 64 chars)
- `participantName` (string, required): Identity of the participant (alphanumeric, max 64 chars)
- `languages` (object, optional): Language configuration
  - `original` (string): Language the participant speaks (ISO 639-1 code, e.g., `tr`, `en`)
  - `legA` (string): Language remote participant hears (ISO 639-1 code)
  - `legB` (string): Language participant hears (ISO 639-1 code)

**Response (200 OK):**
```json
{
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "wsUrl": "wss://your-livekit-instance.livekit.cloud",
  "room": "meeting-1",
  "identity": "alice",
  "languages": {
    "original": "tr",
    "legA": "en",
    "legB": "tr"
  }
}
```

**Response (400 Bad Request):**
```json
{
  "error": "Missing roomName or participantName"
}
```

**Response (405 Method Not Allowed):**
```json
{
  "error": "Method not allowed"
}
```

**Response (415 Unsupported Media Type):**
```json
{
  "error": "Unsupported Media Type: use application/json"
}
```

**Response (500 Internal Server Error):**
```json
{
  "error": "Server misconfiguration"
}
```

**Example cURL Request:**
```bash
curl -X POST http://localhost:3000/api/token \
  -H "Content-Type: application/json" \
  -d '{
    "roomName": "meeting-1",
    "participantName": "alice",
    "languages": {
      "original": "tr",
      "legA": "en",
      "legB": "tr"
    }
  }'
```

**Example JavaScript Request:**
```javascript
const response = await fetch('/api/token', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
  },
  body: JSON.stringify({
    roomName: 'meeting-1',
    participantName: 'alice',
    languages: {
      original: 'tr',
      legA: 'en',
      legB: 'tr',
    },
  }),
});

const data = await response.json();
console.log('Token:', data.token);
console.log('WebSocket URL:', data.wsUrl);
```

**Token Details:**
- Token expires after **1 hour** (3600 seconds)
- Token includes room join permissions
- Token includes publish/subscribe permissions
- Token includes metadata (language configuration)
- Token is signed with LiveKit API secret

### `/api/vapi/session` (POST)

Generates a Vapi session token for starting translation.

**Endpoint:** `POST /api/vapi/session`

**Request Headers:**
```
Content-Type: application/json
```

**Request Body:**
```json
{
  "aidA": "assistant-id-leg-a",
  "aidB": "assistant-id-leg-b",
  "languages": {
    "original": "tr",
    "legA": "en",
    "legB": "tr"
  }
}
```

**Request Parameters:**
- `aidA` (string, optional): Leg A assistant ID (UUID format, overrides `VAPI_AGENT_ID_LEG_A`)
- `aidB` (string, optional): Leg B assistant ID (UUID format, overrides `VAPI_AGENT_ID_LEG_B`)
- `languages` (object, optional): Language configuration (informational only, stored in token metadata)
  - `original` (string): Language the participant speaks
  - `legA` (string): Language remote participant hears
  - `legB` (string): Language participant hears

**Response (200 OK):**
```json
{
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "assistants": [
    {
      "id": "assistant-id-leg-a",
      "leg": "A"
    },
    {
      "id": "assistant-id-leg-b",
      "leg": "B"
    }
  ]
}
```

**Response (405 Method Not Allowed):**
```json
{
  "error": "method_not_allowed"
}
```

**Response (500 Internal Server Error):**
```json
{
  "error": "internal_error"
}
```

**Example cURL Request:**
```bash
curl -X POST http://localhost:3000/api/vapi/session \
  -H "Content-Type: application/json" \
  -d '{
    "aidA": "assistant-id-leg-a",
    "aidB": "assistant-id-leg-b",
    "languages": {
      "original": "tr",
      "legA": "en",
      "legB": "tr"
    }
  }'
```

**Example JavaScript Request:**
```javascript
const response = await fetch('/api/vapi/session', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
  },
  body: JSON.stringify({
    aidA: 'assistant-id-leg-a',
    aidB: 'assistant-id-leg-b',
    languages: {
      original: 'tr',
      legA: 'en',
      legB: 'tr',
    },
  }),
});

const data = await response.json();
console.log('Vapi Token:', data.token);
console.log('Assistants:', data.assistants);
```

**Security:**
- Only assistant IDs in `VAPI_ALLOWED_ASSISTANT_IDS` are allowed (if configured)
- If `VAPI_ALLOWED_ASSISTANT_IDS` is not set, all assistant IDs are allowed
- Token includes origin restrictions if `NEXT_PUBLIC_APP_URL` is set
- Token expires in **5 minutes** (300 seconds)
- Token is signed with Vapi private key (PKCS8 format)
- Token includes organization ID for authentication

**Token Payload Structure:**
```json
{
  "orgId": "org_1234567890abcdef",
  "token": {
    "tag": "public",
    "restrictions": {
      "enabled": true,
      "allowedOrigins": ["https://yourdomain.com"],
      "allowedAssistantIds": ["assistant-id-1", "assistant-id-2"],
      "allowTransientAssistant": false
    }
  },
  "metadata": {
    "lang": "tr"
  },
  "iat": 1703347200,
  "exp": 1703347500
}
```

### `/api/assistants` (POST)

Returns configured assistant IDs from environment variables.

**Endpoint:** `POST /api/assistants`

**Request Body:** (empty or any JSON)

**Response (200 OK):**
```json
{
  "assistantIdLegA": "assistant-id-leg-a",
  "assistantIdLegB": "assistant-id-leg-b"
}
```

**Response (400 Bad Request):**
```json
{
  "error": "assistant_ids_invalid_uuid"
}
```

**Response (500 Internal Server Error):**
```json
{
  "error": "assistant_ids_not_configured"
}
```

## 🐛 Troubleshooting

### Known Issues

#### Local Voice Turned Off

**Issue:** The local participant's microphone audio is intentionally not published to prevent feedback loops and echo.

**Why:** 
- When the interpreter is active, your microphone would pick up the translated audio from speakers
- This would create a feedback loop where Vapi translates its own output
- To prevent this, the local microphone track is captured but not published

**Current Behavior:**
- Local microphone is captured for Vapi translation (Leg A)
- Local microphone is NOT published to LiveKit
- Only translated audio tracks are published
- Remote participants only hear your translated speech, not your original voice

**Workaround:**
- This is by design and intentional
- If you need to hear your own voice, you can enable "Monitor original" in MixGraph (but this only works for remote participants' original audio)
- For local voice monitoring, you would need to implement a separate audio routing mechanism

### Common Issues

#### Issue: No Audio Heard

**Symptoms:**
- No sound from speakers
- `[MixGraph] Audio level check (tr): {maxLevel: 0, avgLevel: 0, hasAudio: false}`
- Console shows tracks connected but no audio levels

**Expected Console Output (Working):**
```
[lk] ✅ room.startAudio() success
[MixGraph] ✅ Stream connected: translated
[MixGraph] Audio level check (tr): {maxLevel: 0.45, avgLevel: 0.23, hasAudio: true}
```

**Actual Console Output (Not Working):**
```
[MixGraph] Audio level check (tr): {maxLevel: 0, avgLevel: 0, hasAudio: false}
[lk] ⚠️ Track in MediaStream is muted
```

**Solutions:**

1. **Check Audio Context State**
   ```javascript
   // In browser console
   const audioCtx = new AudioContext();
   console.log('AudioContext state:', audioCtx.state);
   // Should be 'running' after clicking "Start Audio"
   // If 'suspended', click "Start Audio" button
   ```

2. **Check Browser Permissions**
   - Open browser settings
   - Navigate to Site Settings → Microphone
   - Ensure microphone permission is granted
   - Check for blocked permissions

3. **Check Headphones**
   - Use headphones to prevent feedback loops
   - Verify headphones are connected and working
   - Check system audio output settings

4. **Check Console Logs**
   - Look for `[MixGraph] Audio level check` - should show `hasAudio: true`
   - Look for `[lk] ✅ room.startAudio() success`
   - Look for `[MixGraph] ✅ Stream connected: translated`

5. **Check Track State**
   ```javascript
   // In browser console (after joining room)
   const room = window.lkRoom; // If you've stored it globally
   for (const [, pub] of room.remoteParticipants.values().next().value?.audioTrackPublications || []) {
     console.log('Track:', {
       name: pub.trackName,
       muted: pub.track?.isMuted,
       enabled: pub.track?.isEnabled,
       kind: pub.track?.kind
     });
   }
   ```

6. **Check Audio Element State**
   ```javascript
   // In browser console
   const audioEl = document.querySelector('audio[data-vapi-captured]');
   console.log('Audio element:', {
     currentTime: audioEl?.currentTime,
     paused: audioEl?.paused,
     muted: audioEl?.muted,
     volume: audioEl?.volume,
     readyState: audioEl?.readyState,
     srcObject: !!audioEl?.srcObject
   });
   // currentTime should be > 0, paused should be false, muted should be false
   ```

7. **Check MixGraph Connection**
   ```javascript
   // In browser console
   // Look for these logs:
   // [MixGraph] ✅ Stream connected: translated
   // [MixGraph] ✅ Stream connected: original (if monitoring)
   // [MixGraph] Audio level check (tr): {maxLevel: X, avgLevel: Y, hasAudio: true}
   ```

**Step-by-Step Debugging:**

1. **Verify AudioContext is running:**
   ```javascript
   const ctx = new AudioContext();
   if (ctx.state === 'suspended') {
     ctx.resume().then(() => console.log('AudioContext resumed'));
   }
   ```

2. **Check if tracks are subscribed:**
   ```javascript
   const room = /* get room instance */;
   for (const [, participant] of room.remoteParticipants) {
     for (const [, pub] of participant.audioTrackPublications) {
       if (pub.trackName === 'translated') {
         console.log('Translated track subscribed:', pub.isSubscribed);
         if (!pub.isSubscribed) {
           pub.setSubscribed(true);
         }
       }
     }
   }
   ```

3. **Verify audio element is playing:**
   ```javascript
   const audioEl = document.querySelector('audio[data-vapi-captured]');
   if (audioEl) {
     audioEl.muted = false;
     audioEl.volume = 1;
     audioEl.play().catch(console.error);
   }
   ```

4. **Check Web Audio API graph:**
   ```javascript
   // In MixGraph component, check if nodes are connected
   // Look for: [MixGraph] ✅ Stream connected logs
   ```

#### Issue: Translation Not Working

**Symptoms:**
- No translated audio published
- `[vapi] ✅ published translated track` not appearing in logs

**Solutions:**
1. **Check Vapi Assistant Configuration**:
   - Transcriber language matches input language
   - Voice language matches output language
   - System prompt explicitly states target language
2. **Check Assistant IDs**: Verify `VAPI_AGENT_ID_LEG_A` and `VAPI_AGENT_ID_LEG_B` are correct
3. **Check Console Logs**: Look for `[vapi] ✅ published translated track`
4. **Check Network**: Ensure Vapi API is accessible
5. **Check Vapi Connection**: Look for `[vapi] 📞 call-start event`

**Debug Steps:**
```javascript
// Check if Vapi client is initialized
console.log('Vapi client:', window.vapiClient);
// Should show Vapi client object
```

#### Issue: Feedback/Echo

**Symptoms:**
- Hearing your own voice echoed back
- Hearing translations of your own speech
- Microphone picking up speaker audio

**Solutions:**
1. **Use Headphones**: Critical to prevent microphone picking up speaker audio
2. **Check Mute Status**: Local microphone should be muted when interpreter is active
3. **Check Audio Routing**: Verify original audio is not being played back
4. **Check Track Filtering**: Ensure local participant tracks are filtered out

**Debug Steps:**
```javascript
// Check if local mic is muted
const room = /* get room instance */;
const localMic = room.localParticipant.audioTrackPublications.values().next().value;
console.log('Local mic muted:', localMic?.track?.isMuted);
// Should be true when interpreter is active
```

#### Issue: Tracks Appearing Muted

**Symptoms:**
- `[lk] ⚠️ Received track is muted` in console
- `[MixGraph] ⚠️ tr track muted` in console
- No audio despite track being connected

**Solutions:**
1. **Check Audio Element State**: Console logs show `currentTime > 0` when audio is playing
2. **Wait for Speech**: Capture occurs on `speech-start` event
3. **Check Keep-Alive**: Audio element keep-alive interval maintains playing state
4. **Check Capture Timing**: Wait 500ms after speech-start before capturing

**Debug Steps:**
```javascript
// Check audio element state
const audioEl = document.querySelector('audio[data-vapi-captured]');
console.log('Audio element:', {
  currentTime: audioEl?.currentTime,
  paused: audioEl?.paused,
  muted: audioEl?.muted,
  volume: audioEl?.volume,
  readyState: audioEl?.readyState
});
// currentTime should be > 0, paused should be false, muted should be false
```

#### Issue: Multiple Vapi Instances Starting

**Symptoms:**
- `[vapi] starting Leg A` appears multiple times
- Multiple translated tracks published
- `[lk] 📊 Remote participant has 3 translated track(s)`

**Solutions:**
1. **Check React Strict Mode**: May cause double-rendering in development
2. **Check Console**: Look for `[vapi] Already starting, skipping duplicate start`
3. **Check startingRef Guard**: Should prevent concurrent starts

**Debug Steps:**
```javascript
// Check if React Strict Mode is enabled
// In _app.tsx, look for <React.StrictMode>
// This is normal in development, but should not cause issues with startingRef guard
```

#### Issue: Remote Participant Not Hearing Translation

**Symptoms:**
- You publish translated track successfully
- Remote participant doesn't hear anything
- `[lk] 📊 Remote participant has 0 translated track(s)`

**Solutions:**
1. **Check Track Subscription**: Remote should automatically subscribe to translated tracks
2. **Check Track Published Event**: Look for `[lk] 📢 TrackPublished event - translated track`
3. **Check Periodic Check**: System checks every 3 seconds for new tracks
4. **Check Participant Identity**: Ensure tracks are not from local participant (filtered out)

**Debug Steps:**
```javascript
// Check remote participant's track subscriptions
const room = /* get room instance */;
for (const [, participant] of room.remoteParticipants) {
  for (const [, pub] of participant.audioTrackPublications) {
    if (pub.trackName === 'translated') {
      console.log('Translated track:', {
        trackName: pub.trackName,
        isSubscribed: pub.isSubscribed,
        trackSid: pub.trackSid
      });
    }
  }
}
```

### Advanced Debugging

#### Enable Verbose Logging

Add to browser console:
```javascript
localStorage.setItem('debug', 'vapi*,lk*,MixGraph*');
```

#### Check WebRTC Stats

```javascript
const room = /* get room instance */;
const stats = await room.localParticipant.publishTracks[0].track?.getStats();
console.log('Track stats:', stats);
```

#### Monitor Audio Levels

```javascript
// Check MixGraph audio levels
// Look for [MixGraph] Audio level check in console
// maxLevel and avgLevel should be > 0 when audio is flowing
```

## 🔒 Security

### Environment Variables

#### Client-Side Variables (`NEXT_PUBLIC_*`)

These are exposed to the browser and should only contain public keys:

- `NEXT_PUBLIC_LIVEKIT_URL`: WebSocket URL (public)
- `NEXT_PUBLIC_VAPI_PUBLIC_KEY`: Vapi public key (safe to expose)
- `NEXT_PUBLIC_APP_URL`: Application URL (public)

#### Server-Side Variables

These are never exposed to the browser:

- `LIVEKIT_API_KEY`: LiveKit API key (secret)
- `LIVEKIT_API_SECRET`: LiveKit API secret (secret)
- `VAPI_ORG_ID`: Vapi organization ID (sensitive)
- `VAPI_PRIVATE_KEY`: Vapi private key (secret)
- `VAPI_AGENT_ID_LEG_A`: Assistant ID (can be public)
- `VAPI_AGENT_ID_LEG_B`: Assistant ID (can be public)

### Token Security

#### LiveKit Tokens

- Generated server-side with participant permissions
- Include room name and participant identity
- Expire after 1 hour (configurable)
- Include metadata (language configuration)

#### Vapi Tokens

- Generated server-side with assistant ID restrictions
- Include origin restrictions (if `NEXT_PUBLIC_APP_URL` is set)
- Expire after 5 minutes
- Only allow specified assistant IDs (if `VAPI_ALLOWED_ASSISTANT_IDS` is set)

### Assistant ID Restrictions

Use `VAPI_ALLOWED_ASSISTANT_IDS` to restrict which assistant IDs can be used:

```bash
VAPI_ALLOWED_ASSISTANT_IDS=assistant-id-1,assistant-id-2,assistant-id-3
```

This prevents unauthorized assistant access even if assistant IDs are exposed.

### Origin Restrictions

Set `NEXT_PUBLIC_APP_URL` to restrict token usage to specific origins:

```bash
NEXT_PUBLIC_APP_URL=https://yourdomain.com
```

This prevents tokens from being used on unauthorized domains.

### Best Practices

1. **Never commit `.env.local`** to version control
2. **Use environment-specific variables** for production
3. **Rotate API keys regularly**
4. **Monitor API usage** for suspicious activity
5. **Use HTTPS** in production
6. **Implement rate limiting** on API endpoints
7. **Validate input** on all API endpoints
8. **Sanitize participant names** and room names

## 🧪 Development

### Development Workflow

1. **Make changes** to source files
2. **Hot reload** automatically updates the browser
3. **Check console** for errors and warnings
4. **Test in multiple browsers** (Chrome, Firefox, Safari)
5. **Test with two browser windows** to simulate two participants

### Key Hooks

#### `useInterpreterSession`

Main hook managing the entire interpreter session. This is the core hook that orchestrates LiveKit room connection, Vapi translation, audio capture, and track management.

**Hook Signature:**
```typescript
function useInterpreterSession(opts: {
  roomName: string;
  languages: { original: string; legA: string; legB: string };
}): {
  room: Room | null;
  originalStream: MediaStream | null;
  translatedStream: MediaStream | null;
  localVideoTrack: LocalVideoTrack | null;
  remoteParticipants: Map<string, RemoteParticipant>;
  unlockAudio: () => Promise<void>;
  startInterpreter: () => Promise<void>;
  stopInterpreter: () => Promise<void>;
  audioCtxRef: React.MutableRefObject<AudioContext | null>;
  audioReady: boolean;
  latencyA: { stats: { p50: number; p90: number; n: number }; addSample: (latency: number) => void };
  latencyB: { stats: { p50: number; p90: number; n: number }; addSample: (latency: number) => void };
  captions: { A: string; B: string };
}
```

**Usage:**
```typescript
const {
  room,                    // LiveKit room instance (null until connected)
  originalStream,          // Remote microphone audio (optional, for monitoring)
  translatedStream,        // Remote translated audio (primary, required)
  localVideoTrack,         // Local camera track (for video display)
  remoteParticipants,      // Map<string, RemoteParticipant> of remote participants
  unlockAudio,             // Function to resume AudioContext (user gesture required)
  startInterpreter,        // Function to start Vapi translation session
  stopInterpreter,         // Function to stop translation and cleanup
  audioCtxRef,             // React ref to AudioContext (for MixGraph)
  audioReady,              // Boolean: whether AudioContext is running
  latencyA,                // Leg A latency stats object
  latencyB,                // Leg B latency stats object
  captions,                // Real-time captions: { A: string, B: string }
} = useInterpreterSession({ 
  roomName: "meeting-1",
  languages: {
    original: "tr",  // Language you speak
    legA: "en",      // Language remote hears
    legB: "tr"       // Language you hear
  }
});
```

**Internal State Management:**
- `roomRef`: Reference to LiveKit Room instance
- `vapiRef`: Reference to Vapi client instance
- `vapiAudioElRef`: Reference to Vapi's HTMLAudioElement
- `translatedPubRef`: Reference to published translated track
- `startingRef`: Guard to prevent multiple concurrent starts (React Strict Mode)
- `startedRef`: Tracks if interpreter is currently running

**Key Features:**
1. **Automatic Room Connection**: Connects to LiveKit room on mount
2. **Track Subscription**: Automatically subscribes to translated tracks from remote participants
3. **Audio Capture**: Captures Vapi audio using `captureStream()` or WebRTC methods
4. **Track Publishing**: Publishes captured translated audio to LiveKit
5. **Latency Tracking**: Tracks translation latency for both legs
6. **Caption Management**: Updates captions from Vapi transcript events
7. **Cleanup**: Properly cleans up all resources on unmount or stop

**Lifecycle:**
```
1. Component mounts
   └─> useEffect: Connect to LiveKit room
       └─> Fetch token from /api/token
           └─> Create Room instance
               └─> Connect to LiveKit server
                   └─> Publish local video track
                       └─> Subscribe to remote tracks

2. User clicks "Start Audio"
   └─> unlockAudio()
       └─> Resume AudioContext
           └─> Set audioReady = true

3. User clicks "Start Interpreter"
   └─> startInterpreter()
       └─> Fetch Vapi session token
           └─> Create Vapi client
               └─> Start Vapi call with assistant
                   └─> Wait for speech-start event
                       └─> Capture audio from Vapi element
                           └─> Publish translated track to LiveKit
                               └─> Set up keep-alive interval

4. User clicks "Stop Interpreter"
   └─> stopInterpreter()
       └─> End Vapi call
           └─> Stop audio capture
               └─> Unpublish translated track
                   └─> Clean up intervals and refs
```

**Important Notes:**
- The hook uses `startingRef` to prevent React Strict Mode double-rendering issues
- Audio element must be unmuted and playing before `captureStream()` is called
- Keep-alive interval ensures audio element remains playing (prevents muted tracks)
- Local microphone is NOT published (to prevent feedback)
- Only translated tracks from remote participants are subscribed

#### `useLatencyStats`

Tracks latency statistics:

```typescript
const latency = useLatencyStats(windowSize);
// Returns: { stats: { p50, p90, n }, addSample(latency) }
```

### Key Components

#### `MixGraph`

Web Audio API mixing component that handles audio routing, volume control, and level monitoring.

**Props:**
```typescript
type MixGraphProps = {
  originalStream: MediaStream | null;      // Optional: Remote microphone audio
  translatedStream: MediaStream | null;   // Required: Remote translated audio
  audioCtxRef: React.MutableRefObject<AudioContext | null>;  // AudioContext reference
  audioReady: boolean;                     // Whether AudioContext is ready
  onCombinedStream?: (stream: MediaStream) => void;  // Optional: Preview stream callback
};
```

**Usage:**
```typescript
<MixGraph
  originalStream={originalStream}      // Optional: For monitoring original audio
  translatedStream={translatedStream}  // Required: Translated audio from remote
  audioCtxRef={audioCtxRef}            // AudioContext reference
  audioReady={audioReady}              // Whether audio is ready
  onCombinedStream={(stream) => {      // Optional: Preview the mix
    // stream contains mixed audio
  }}
/>
```

**Features:**
- Creates separate audio graphs for original and translated streams
- Provides gain control for each stream (default: original 0.25, translated 0.9)
- Monitors audio levels using AnalyserNode
- Routes audio to speakers via AudioContext.destination
- Provides optional preview stream via MediaStreamAudioDestinationNode

**Internal Audio Graph:**
```
MediaStream (Original)
  └─> MediaStreamAudioSourceNode
      └─> GainNode (origGain, default: 0.25)
          └─> AnalyserNode (for level monitoring)
              └─> AudioContext.destination (speakers)

MediaStream (Translated)
  └─> MediaStreamAudioSourceNode
      └─> GainNode (trGain, default: 0.9)
          └─> AnalyserNode (for level monitoring)
              └─> AudioContext.destination (speakers)
```

**Console Logs:**
- `[MixGraph] ✅ Stream connected: original` - Original stream connected
- `[MixGraph] ✅ Stream connected: translated` - Translated stream connected
- `[MixGraph] Audio level check (tr): {maxLevel, avgLevel, hasAudio}` - Audio level monitoring
- `[MixGraph] ⚠️ tr track muted` - Track is muted (no audio)

#### `VideoTiles`

Displays video feeds for local and remote participants.

**Props:**
```typescript
type VideoTilesProps = {
  localVideoTrack: LocalVideoTrack | null;
  remoteParticipants: Map<string, RemoteParticipant>;
};
```

**Usage:**
```typescript
<VideoTiles
  localVideoTrack={localVideoTrack}
  remoteParticipants={remoteParticipants}
/>
```

**Features:**
- Displays local camera feed
- Displays remote participant video feeds
- Adaptive video quality based on visibility
- Handles track subscription/unsubscription

#### `ParticipantsBar`

Shows list of remote participants with their status.

**Props:**
```typescript
type ParticipantsBarProps = {
  remoteParticipants: Map<string, RemoteParticipant>;
};
```

**Usage:**
```typescript
<ParticipantsBar
  remoteParticipants={remoteParticipants}
/>
```

**Features:**
- Lists all remote participants
- Shows participant identity/name
- Displays connection status
- Shows track count (video, audio)

#### `LatencyBadge`

Displays latency statistics for translation quality monitoring.

**Props:**
```typescript
type LatencyBadgeProps = {
  latency: {
    stats: {
      p50: number;  // Median latency (50th percentile)
      p90: number;  // 90th percentile latency
      n: number;    // Sample size
    };
  };
  label: string;    // Display label (e.g., "Leg A", "Leg B")
};
```

**Usage:**
```typescript
<LatencyBadge
  latency={latencyA}
  label="Leg A"
/>
```

**Features:**
- Displays P50 (median) latency
- Displays P90 (90th percentile) latency
- Shows sample size
- Color-coded based on latency (green/yellow/red)
- Updates in real-time as new samples are added

#### `MixControl`

Audio mixing controls for adjusting volume levels.

**Props:**
```typescript
type MixControlProps = {
  playOriginal: boolean;           // Whether to play original audio
  setPlayOriginal: (val: boolean) => void;
  origGain: number;                 // Original audio gain (0-1)
  setOrigGain: (val: number) => void;
  trGain: number;                   // Translated audio gain (0-1)
  setTrGain: (val: number) => void;
  origRms: number;                  // Original audio level (0-1)
  trRms: number;                    // Translated audio level (0-1)
};
```

**Usage:**
```typescript
<MixControl
  playOriginal={playOriginal}
  setPlayOriginal={setPlayOriginal}
  origGain={origGain}
  setOrigGain={setOrigGain}
  trGain={trGain}
  setTrGain={setTrGain}
  origRms={origRms}
  trRms={trRms}
/>
```

**Features:**
- Toggle for playing original audio (monitoring)
- Gain sliders for original and translated audio
- Real-time audio level meters (visual feedback)
- Gain values displayed in dB

### Testing

#### Manual Testing

1. **Open two browser windows** (or use different browsers)
2. **Join the same room** with different language configurations
3. **Start audio and interpreter** in both windows
4. **Speak in one window** and verify translation in the other
5. **Check console logs** for errors

#### Automated Testing

(To be implemented)

```bash
npm run test
```

### Code Style

- **TypeScript**: Strict mode enabled
- **ESLint**: Next.js recommended rules
- **Prettier**: (Optional) for code formatting

### Debugging Tips

1. **Use browser DevTools**: Check Network, Console, and Application tabs
2. **Enable verbose logging**: Set `localStorage.setItem('debug', '*')`
3. **Check WebRTC stats**: Use `getStats()` on tracks
4. **Monitor audio levels**: Check MixGraph audio level logs
5. **Inspect Vapi client**: Check `window.vapiClient` in console

## 🚀 Deployment

### Production Build

```bash
npm run build
npm start
```

### Environment Variables for Production

Set environment variables in your hosting platform:

**Vercel:**
- Go to Project Settings → Environment Variables
- Add all variables from `.env.local`

**Other Platforms:**
- Set environment variables according to platform documentation
- Ensure `NEXT_PUBLIC_*` variables are set at build time

### Recommended Hosting Platforms

1. **Vercel** (Recommended for Next.js)
   - Automatic deployments
   - Environment variable management
   - HTTPS by default

2. **Netlify**
   - Similar to Vercel
   - Good Next.js support

3. **Self-hosted**
   - Requires Node.js server
   - Configure reverse proxy (nginx)
   - Set up SSL certificates

### Production Checklist

- [ ] Set all environment variables
- [ ] Verify `NEXT_PUBLIC_APP_URL` is set correctly
- [ ] Enable HTTPS
- [ ] Set up monitoring (error tracking, analytics)
- [ ] Configure CORS if needed
- [ ] Set up rate limiting
- [ ] Test in production environment
- [ ] Monitor API usage and costs

## 🌐 Browser Compatibility

### Supported Browsers

| Browser | Minimum Version | Notes |
|---------|----------------|-------|
| Chrome | 90+ | Full support, recommended |
| Firefox | 88+ | Full support |
| Safari | 14+ | Full support (macOS/iOS) |
| Edge | 90+ | Full support |

### Required Features

- **WebRTC**: For LiveKit communication
- **Web Audio API**: For audio mixing
- **MediaStream API**: For audio/video capture
- **captureStream()**: For Vapi audio capture (Chrome/Edge only, fallback available)

### Known Limitations

1. **Safari**: May have stricter autoplay policies
2. **Mobile Browsers**: May have limited WebRTC support
3. **captureStream()**: Not available in Firefox (fallback to WebRTC method)

## ⚡ Performance Considerations

### Optimization Tips

1. **Adaptive Streaming**: LiveKit automatically adjusts video quality
2. **Audio Compression**: Use appropriate audio codecs
3. **Track Management**: Unsubscribe from unused tracks
4. **Memory Management**: Clean up audio elements and streams
5. **Network Conditions**: Monitor latency and adjust accordingly

### Resource Usage

- **CPU**: Moderate (audio processing, video encoding)
- **Memory**: ~50-100MB per participant
- **Network**: ~1-2 Mbps per participant (video + audio)
- **Storage**: Minimal (no local storage required)

### Scaling Considerations

- **LiveKit**: Handles multiple participants per room
- **Vapi**: One assistant per participant (Leg A only)
- **Server**: Stateless API endpoints, scales horizontally

## 🤝 Contributing

### How to Contribute

1. **Fork the repository**
2. **Create a feature branch**: `git checkout -b feature/amazing-feature`
3. **Make your changes**
4. **Test thoroughly**
5. **Commit your changes**: `git commit -m 'Add amazing feature'`
6. **Push to the branch**: `git push origin feature/amazing-feature`
7. **Open a Pull Request**

### Development Guidelines

- Follow TypeScript best practices
- Write clear commit messages
- Add comments for complex logic
- Test in multiple browsers
- Update documentation as needed

## 📄 License

[Add your license here]

## 🙏 Acknowledgments

- **LiveKit** for real-time communication infrastructure
- **Vapi** for AI-powered speech translation
- **Cartesia** for voice synthesis
- **Deepgram** for speech transcription
- **Next.js** team for the excellent framework

## 📞 Support

For issues and questions:

1. **Check the Troubleshooting section** above
2. **Review console logs** for error messages
3. **Verify environment configuration**
4. **Check Vapi and LiveKit service status**
5. **Open an issue** on GitHub (if applicable)

## 🔗 Additional Resources

- [LiveKit Documentation](https://docs.livekit.io/)
- [Vapi Documentation](https://docs.vapi.ai/)
- [Next.js Documentation](https://nextjs.org/docs)
- [Web Audio API Documentation](https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API)

---

**Note**: This application requires headphones to prevent feedback loops. The microphone will pick up speaker audio if headphones are not used, causing echo and incorrect translations.

## 📚 Complete Code Examples

### Example 1: Basic Room Setup

```typescript
// src/pages/room/[room].tsx
import { useInterpreterSession } from '@/hooks/useInterpreterSession';

export default function RoomPage() {
  const router = useRouter();
  const { room: roomName } = router.query;
  const { o, a, b } = router.query; // Languages from URL

  const {
    room,
    translatedStream,
    localVideoTrack,
    remoteParticipants,
    unlockAudio,
    startInterpreter,
    stopInterpreter,
    audioReady,
    latencyA,
    latencyB,
  } = useInterpreterSession({
    roomName: roomName as string,
    languages: {
      original: o as string,
      legA: a as string,
      legB: b as string,
    },
  });

  return (
    <div>
      <button onClick={unlockAudio} disabled={audioReady}>
        Start Audio
      </button>
      <button onClick={startInterpreter} disabled={!audioReady}>
        Start Interpreter
      </button>
      <button onClick={stopInterpreter}>Stop Interpreter</button>
      
      <VideoTiles
        localVideoTrack={localVideoTrack}
        remoteParticipants={remoteParticipants}
      />
      
      <MixGraph
        translatedStream={translatedStream}
        audioCtxRef={audioCtxRef}
        audioReady={audioReady}
      />
      
      <LatencyBadge latency={latencyA} label="Leg A" />
      <LatencyBadge latency={latencyB} label="Leg B" />
    </div>
  );
}
```

### Example 2: Custom Audio Capture

```typescript
// Custom hook for capturing Vapi audio
function useVapiAudioCapture(vapiClient: Vapi | null) {
  const [stream, setStream] = useState<MediaStream | null>(null);

  useEffect(() => {
    if (!vapiClient) return;

    const captureAudio = async () => {
      // Method 1: Try WebRTC PeerConnection
      const peerConnection = findPeerConnection(vapiClient);
      if (peerConnection) {
        const receivers = peerConnection.getReceivers();
        const audioTrack = receivers.find(r => r.track.kind === 'audio')?.track;
        if (audioTrack) {
          setStream(new MediaStream([audioTrack]));
          return;
        }
      }

      // Method 2: Fallback to captureStream()
      const audioEl = findVapiAudioElement();
      if (audioEl) {
        audioEl.muted = false;
        audioEl.volume = 1;
        await audioEl.play();
        const capturedStream = audioEl.captureStream();
        setStream(capturedStream);
      }
    };

    vapiClient.on('speech-start', captureAudio);
    return () => {
      vapiClient.off('speech-start', captureAudio);
    };
  }, [vapiClient]);

  return stream;
}
```

### Example 3: Track Subscription Management

```typescript
// Automatically subscribe to translated tracks
function useAutoSubscribeTranslatedTracks(room: Room | null) {
  useEffect(() => {
    if (!room) return;

    const subscribeToTranslated = (pub: RemoteTrackPublication) => {
      if (isTranslatedPub(pub) && !pub.isSubscribed) {
        console.log('[lk] 🔔 Auto-subscribing to translated track');
        pub.setSubscribed(true);
      }
    };

    // Subscribe to existing tracks
    for (const [, participant] of room.remoteParticipants) {
      for (const [, pub] of participant.audioTrackPublications) {
        subscribeToTranslated(pub);
      }
    }

    // Subscribe to new tracks
    room.on(RoomEvent.TrackPublished, (pub) => {
      if (pub.participant !== room.localParticipant) {
        subscribeToTranslated(pub);
      }
    });

    // Periodic check (every 3 seconds)
    const interval = setInterval(() => {
      for (const [, participant] of room.remoteParticipants) {
        for (const [, pub] of participant.audioTrackPublications) {
          subscribeToTranslated(pub);
        }
      }
    }, 3000);

    return () => {
      clearInterval(interval);
      room.off(RoomEvent.TrackPublished);
    };
  }, [room]);
}
```

### Example 4: Latency Tracking

```typescript
// Custom latency tracking hook
function useTranslationLatency() {
  const [latencies, setLatencies] = useState<number[]>([]);
  const windowSize = 50; // Keep last 50 measurements

  const addSample = useCallback((latency: number) => {
    setLatencies(prev => {
      const updated = [...prev, latency].slice(-windowSize);
      return updated;
    });
  }, []);

  const stats = useMemo(() => {
    if (latencies.length === 0) {
      return { p50: 0, p90: 0, n: 0 };
    }

    const sorted = [...latencies].sort((a, b) => a - b);
    const p50 = sorted[Math.floor(sorted.length * 0.5)];
    const p90 = sorted[Math.floor(sorted.length * 0.9)];

    return { p50, p90, n: latencies.length };
  }, [latencies]);

  return { stats, addSample };
}

// Usage
const { stats, addSample } = useTranslationLatency();

// When translation completes
const startTime = Date.now();
vapiClient.on('speech-end', () => {
  const latency = Date.now() - startTime;
  addSample(latency);
});
```

## 🔍 Complete Workflow Examples

### Workflow 1: Two-Participant Turkish-English Call

**Setup:**
1. **Participant A (Turkish Speaker):**
   - URL: `http://localhost:3000/room/meeting-1?o=tr&a=en&b=tr&name=alice`
   - Speaks: Turkish
   - Hears: Turkish (from remote's Leg B)
   - Remote hears: English (via Leg A)

2. **Participant B (English Speaker):**
   - URL: `http://localhost:3000/room/meeting-1?o=en&a=tr&b=en&name=bob`
   - Speaks: English
   - Hears: English (from remote's Leg B)
   - Remote hears: Turkish (via Leg A)

**Conversation Flow:**
```
1. Alice speaks: "Merhaba, nasılsın?"
   └─> Vapi Leg A (tr→en) translates
   └─> Bob hears: "Hello, how are you?"

2. Bob responds: "I'm doing well, thank you!"
   └─> Vapi Leg B (en→tr) translates
   └─> Alice hears: "İyiyim, teşekkür ederim!"

3. Alice continues: "Harika! Bugün ne yapıyorsun?"
   └─> Vapi Leg A (tr→en) translates
   └─> Bob hears: "Great! What are you doing today?"
```

### Workflow 2: Multi-Language Conference Call

**Setup:**
- **Participant 1 (Spanish):** `?o=es&a=en&b=es`
- **Participant 2 (English):** `?o=en&a=es&b=en`
- **Participant 3 (French):** `?o=fr&a=en&b=fr`

**Note:** This requires assistants configured for each language pair.

### Workflow 3: Testing with Two Browsers on Same PC

**Setup:**
1. Open Chrome: `http://localhost:3000/room/test?o=tr&a=en&b=tr&name=chrome`
2. Open Safari/Firefox: `http://localhost:3000/room/test?o=en&a=tr&b=en&name=safari`

**Important:**
- Use headphones to prevent feedback
- Mute system microphone if possible
- Test in separate browser profiles if needed

## 🎓 Learning Resources

### Understanding the Architecture

1. **LiveKit Basics:**
   - Rooms: Virtual spaces where participants connect
   - Tracks: Media streams (audio/video) published by participants
   - Subscriptions: Receiving tracks from other participants
   - Tokens: JWT-based authentication for room access

2. **Vapi Basics:**
   - Assistants: AI-powered translation agents
   - Calls: Active translation sessions
   - Events: Lifecycle events (call-start, speech-start, etc.)
   - Audio Elements: HTML audio elements playing translated audio

3. **Web Audio API:**
   - AudioContext: Main audio processing context
   - MediaStreamAudioSourceNode: Source from MediaStream
   - GainNode: Volume control
   - AnalyserNode: Audio level analysis
   - AudioContext.destination: Speaker output

### Common Patterns

1. **Audio Capture Pattern:**
   ```typescript
   // 1. Find audio element
   const audioEl = findVapiAudioElement();
   
   // 2. Ensure it's playing
   audioEl.muted = false;
   audioEl.volume = 1;
   await audioEl.play();
   
   // 3. Capture stream
   const stream = audioEl.captureStream();
   
   // 4. Keep element playing (for track state)
   setInterval(() => {
     if (audioEl.paused) audioEl.play();
     if (audioEl.muted) audioEl.muted = false;
     if (audioEl.volume < 1) audioEl.volume = 1;
   }, 1000);
   ```

2. **Track Subscription Pattern:**
   ```typescript
   // Subscribe to all translated tracks
   room.on(RoomEvent.TrackPublished, (pub) => {
     if (isTranslatedPub(pub) && !pub.isSubscribed) {
       pub.setSubscribed(true);
     }
   });
   
   // Periodic check for missed tracks
   setInterval(() => {
     for (const [, participant] of room.remoteParticipants) {
       for (const [, pub] of participant.audioTrackPublications) {
         if (isTranslatedPub(pub) && !pub.isSubscribed) {
           pub.setSubscribed(true);
         }
       }
     }
   }, 3000);
   ```

3. **Audio Mixing Pattern:**
   ```typescript
   // Create audio graph
   const source = audioCtx.createMediaStreamSource(stream);
   const gain = audioCtx.createGain();
   const analyser = audioCtx.createAnalyser();
   
   // Connect nodes
   source.connect(gain);
   gain.connect(analyser);
   analyser.connect(audioCtx.destination);
   
   // Control volume
   gain.gain.value = 0.9;
   
   // Monitor levels
   const buffer = new Uint8Array(analyser.frequencyBinCount);
   analyser.getByteTimeDomainData(buffer);
   ```

## 📊 Monitoring and Debugging

### Console Log Prefixes

The application uses consistent log prefixes for easy filtering:

- `[lk]` - LiveKit related logs
- `[vapi]` - Vapi related logs
- `[MixGraph]` - Audio mixing logs
- `[latency]` - Latency tracking logs

### Filtering Console Logs

```javascript
// In browser console, filter by prefix
console.log = (function(originalLog) {
  return function(...args) {
    if (args[0]?.includes('[vapi]')) {
      originalLog.apply(console, args);
    }
  };
})(console.log);
```

### Performance Monitoring

```javascript
// Monitor translation latency
const latencies = [];
vapiClient.on('speech-end', () => {
  const latency = Date.now() - startTime;
  latencies.push(latency);
  console.log(`[latency] Translation latency: ${latency}ms`);
  console.log(`[latency] Average: ${latencies.reduce((a, b) => a + b, 0) / latencies.length}ms`);
});
```

**Last Updated**: 2024-12-23
