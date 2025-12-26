# Custom Hooks Documentation

## useInterpreterSession (`src/hooks/useInterpreterSession.ts`)

Main hook managing entire interpretation session lifecycle.

**Parameters**:
```typescript
{
  roomName: string;
  languages: { original: string; legA: string; legB: string };
}
```

**Responsibilities**:
1. **LiveKit Connection**: Generates participant name, requests token, connects to room, publishes tracks with retry logic
2. **Vapi Session Setup (Manual)**: `startInterpreter()` initiates session, `stopInterpreter()` cleans up
3. **Interpreter Legs**: Starts Leg A and Leg B assistants with metadata
4. **Original Audio Capture**: Attempts `captureStream()`, falls back to `buildOriginalFallback()`, filters for microphone sources
5. **Latency Tracking**: WebAudio analysers + VAD (threshold 0.02 RMS) per leg
6. **Captions Processing**: Listens for Vapi message events, processes transcripts, de-duplicates
7. **Audio Context Management**: `unlockAudio()` function, `audioReady` state
8. **Event Handling**: Vapi events, room events, utterance markers
9. **Cleanup**: Stops Vapi calls, disconnects room, removes elements

**Returns**:
- `room`, `renderElRef`, `originalStream`, `legStreams`
- `localVideoTrack`, `remoteParticipants`
- `unlockAudio`, `startInterpreter`, `stopInterpreter`
- `audioCtxRef`, `audioReady`
- `latencyA`, `latencyB`, `captions`

## useLatencyStats (`src/hooks/useLatencyStats.ts`)

Rolling window latency tracking with percentile calculations.

**Features**: Rolling window (default 50 samples), percentiles (P50, P90, mean, min, max), robust validation, efficient sorting, window size adjustment, clear functionality.

**Returns**: `{ stats, record, clear, setWindowSize }`

---

**Next**: See `04-apis.md` for API endpoints documentation.
