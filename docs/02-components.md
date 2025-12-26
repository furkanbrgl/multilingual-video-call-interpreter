# Components Documentation

## Page Components

### 1. Join Page (`src/pages/index.tsx`)
Entry point for call configuration. Features: Form with room/name/lang inputs, real-time Magic Link generation, input sanitization, clipboard API, audio context priming.

### 2. Room Page (`src/pages/room/[room].tsx`)
Main video call interface. Features: Uses `useInterpreterSession` hook, LiveKit room integration, language configuration from URL params (`?o=`, `?a=`, `?b=`), assistant ID overrides (`?aidA=`, `?aidB=`), latency stats display, "Start Audio" button, "Start Interpreter" / "Stop Interpreter" buttons, video tiles, mix graph, captions display, participants bar.

## UI Components

### 3. Video Tiles (`src/components/VideoTiles.tsx`)
Renders video elements with proper track management. Features: Responsive grid layout (`repeat(auto-fit, minmax(240px, 1fr))`), local video tile with "You" label, remote video tiles, placeholder tile when no remotes, best video track selection, proper cleanup.

### 4. Participants Bar (`src/components/ParticipantsBar.tsx`)
Displays list of remote participants. Features: Shows all remote participants, participant identity display, empty state handling, compact UI with styled badges.

### 5. Mix Graph (`src/components/MixGraph.tsx`)
WebAudio-based mixing interface. Features: Three input sources (Original, Leg A, Leg B), independent gain controls (defaults: 0.4, 0.7, 0.7), WebAudio graph (Source → Gain → Analyser → Destination), real-time level meters (RMS), combined output stream, audio-ready check (only processes when `audioReady` is true), dB readouts.

### 6. Latency Badge (`src/components/LatencyBadge.tsx`)
Displays latency statistics. Features: P50/P90 percentile display, sample size, optional label ("Leg A"/"Leg B"), compact UI.

---

**Next**: See `03-hooks.md` for custom hooks documentation.
