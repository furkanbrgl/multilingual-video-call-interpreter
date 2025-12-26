# Technical Implementation Details

## Audio Processing

### WebRTC Audio Constraints
```typescript
{ echoCancellation: true, noiseSuppression: true, autoGainControl: true }
```

### AudioContext Management
- Singleton pattern: Single shared instance
- Lifecycle: Lazy initialization → Suspended state → Resume on gesture → Running state
- `audioReady` state tracks when context is running

### WebAudio Mixing Graph
Architecture: Source → Gain → Analyser → Destination (per stream)
- Independent gain control (0.0-1.0)
- Default values: Original (0.4), Leg A (0.7), Leg B (0.7)
- RMS level meters via `computeRms()` helper
- Audio-ready check: MixGraph only processes when `audioReady` is true

### Original Audio Capture
- **Primary**: `videoElement.captureStream()` (after audio unlock)
- **Fallback**: `buildOriginalFallback()` - filters for `Track.Source.Microphone` only, excludes interpreter tracks and screen share

## Latency Tracking

### Measurement Method
1. Utterance start event → timestamp recorded
2. Analyser monitors output stream continuously
3. RMS threshold (0.02) detects audio
4. Latency = current time - utterance start time
5. Recorded in rolling window

### Voice Activity Detection (VAD)
Algorithm: RMS calculation from AnalyserNode time domain data, threshold 0.02

### Rolling Window Statistics
Fixed-size buffer (50 samples), sorted array for percentiles (P50, P90, mean, min, max)

## Captions Processing

### Transcript Handling
- Vapi `message` events with transcript data
- Token normalization: `normalizeToken()` function
- De-duplication: Compares normalized current token with last token
- Turn-based leg assignment

## Manual Interpreter Control

### Start Interpreter
Process: Check `novapi=1` flag → Check if started → Resolve assistant IDs → Validate UUIDs → Request Vapi session → Initialize SDK → Apply token → Set up `mediaStream` handler → Start assistants with metadata (staggered 250ms) → Set `startedRef` to true

### Stop Interpreter
Process: Check if started → Stop all Vapi assistants → Remove handlers → Clear leg streams → Reset `startedRef`

## Security Implementation

### Token Generation
- LiveKit: Server-side, 1-hour TTL
- Vapi: Ephemeral JWTs (5min TTL), origin restrictions, assistant whitelist

### Input Sanitization
Function: `sanitizeId()` - alphanumeric, underscores, hyphens only, max 64 chars

### UUID Validation
Regex: `/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i`

## Performance Optimizations

1. **Lazy Initialization**: Resources created only when needed
2. **Efficient Updates**: useMemo, useCallback, proper dependencies
3. **Resource Management**: Proper cleanup in useEffect returns
4. **Rolling Windows**: Fixed-size buffers prevent memory growth
5. **Audio-Ready Pattern**: MixGraph only processes when `audioReady` is true
6. **Retry Logic**: Track publishing retries up to 3 times with 1s delay

---

**Complete Documentation**: See all documentation files for full overview.
