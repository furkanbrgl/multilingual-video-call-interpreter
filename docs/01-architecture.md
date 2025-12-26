# Architecture & Design Patterns

## Architecture Overview

The application follows a **modular, hook-based architecture** with clear separation of concerns between client and server code. The design emphasizes security, type safety, and maintainability with manual control over interpretation sessions.

## Design Patterns

### 1. Custom Hooks Pattern
- **`useInterpreterSession`**: Manages entire interpretation session lifecycle with manual start/stop control
- **`useLatencyStats`**: Handles latency metric collection and percentile calculations
- **`useLiveKitRoom`**: Abstracts LiveKit connection and track management

### 2. Server-Side Token Generation
All authentication tokens are generated server-side:
- **LiveKit tokens**: Generated in `/api/token` endpoint
- **Vapi ephemeral tokens**: Generated in `/api/vapi/session` endpoint
- **Client never sees private keys or secrets**

### 3. Environment Variable Separation
- **Client-Safe (`envClient`)**: Only `NEXT_PUBLIC_*` variables
- **Server-Only (`envServer`)**: All secrets and API keys
- **Type Safety**: Typed getters with validation

### 4. WebAudio Graph Architecture
Professional audio mixing using Web Audio API:
- MediaStream sources → Gain nodes → Analyser nodes → Destination
- Independent gain control per source
- Real-time audio level analysis (RMS)
- Audio-ready state management

### 5. Singleton AudioContext Pattern
Single AudioContext instance shared across application:
- Prevents resource waste
- Consistent audio processing
- Proper state management (suspended/running)
- Lazy initialization

### 6. Manual Interpreter Control
Interpretation sessions can be manually started and stopped:
- User control over when interpretation is active
- Resource management (only active when needed)
- Cost control (Vapi usage)

## Data Flow

### Join Flow
```
User Input → Form Validation → Magic Link Generation → Navigation → Room Page
```

### Connection Flow
```
Room Page → Token Request → Server JWT Generation → LiveKit Connection → Track Publishing
```

### Interpretation Flow (Manual)
```
User Clicks "Start Interpreter" → Assistant ID Resolution → Vapi Session Token → SDK Init → Assistant Start → MediaStream Events → Audio Mixing
```

### Audio Processing Flow
```
Start Audio → AudioContext Resume → Original Stream Capture → audioReady=true → MixGraph Processes → Mixed Output → Playback
```

## Security Architecture

### Token-Based Authentication
- **LiveKit Tokens**: Server-side generation, 1-hour TTL
- **Vapi Tokens**: Ephemeral JWTs (5-minute TTL), origin restrictions, assistant whitelist

### Input Validation
- Room/participant names: Alphanumeric, max 64 chars
- Language codes: Validated against allowed set
- UUIDs: Regex validation (v1-5 format)

## Performance Considerations

1. **Lazy Initialization**: Resources created only when needed
2. **Efficient Updates**: useMemo, useCallback, proper dependency arrays
3. **Resource Management**: Proper cleanup in useEffect return functions
4. **Rolling Windows**: Fixed-size buffers for latency stats
5. **Audio-Ready Pattern**: MixGraph only processes when audioReady is true

---

**Next**: See `02-components.md` for component documentation.
