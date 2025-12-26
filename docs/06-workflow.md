# Complete Workflow Documentation

## User Workflows

### 1. Join Flow
User navigates to `/` → Enters room/name/lang → System generates Magic Link → User copies link → Clicks "Join" → Audio context primed → Redirects to room page.

### 2. Connection Flow
Room page loads → Extracts URL params → Requests LiveKit token → Server generates token → Client connects to LiveKit → Local tracks published → Room ready.

### 3. Audio Unlock Flow
User clicks "Start Audio" → `unlockAudio()` executes → Creates/resumes AudioContext → Sets `audioReady` to true → Attempts original audio capture → MixGraph can now process.

### 4. Interpretation Flow (Manual)
User clicks "Start Interpreter" → Assistant ID resolution (URL params or `/api/assistants`) → Validates UUIDs → Requests Vapi session token → Server generates ephemeral JWT → Client initializes Vapi SDK → Starts assistants (Leg A, then Leg B with 250ms delay) → MediaStream events received → Audio mixing setup → Latency tracking → Captions processing → Interpretation active.

### 5. Stop Interpreter Flow
User clicks "Stop Interpreter" → Stops all Vapi assistants → Removes event handlers → Clears leg streams → Interpretation stopped.

### 6. During Call
User interactions: Adjust audio mix, view latency stats, monitor connection, watch video, toggle captions, view participants. System operations: Continuous latency tracking, real-time audio mixing, stream updates, caption updates.

### 7. Disconnect Flow
User navigates away or connection lost → Cleanup: Stops Vapi calls, removes listeners, disconnects room, stops tracks, removes elements → Redirects to join page.

## System Workflows

- **Token Generation**: Client Request → Server Validation → Input Sanitization → Token Creation → JWT Signing → Response
- **Audio Processing**: Start Audio → AudioContext Resume → Original Stream Capture → audioReady=true → MixGraph Processes → Mixed Output → Playback
- **Interpretation**: Start Interpreter → Assistant ID Resolution → Vapi Session Token → SDK Init → Assistant Start → MediaStream Events → Audio Mixing
- **Latency Measurement**: Utterance Start Event → Timestamp Recorded → Audio Output Detected (VAD) → Latency Calculated → Stats Updated
- **Captions**: Vapi Message Event → Transcript Extraction → Leg Assignment → Token Normalization → De-duplication → State Update → UI Display

---

**Next**: See `07-technical-details.md` for deep technical details.
