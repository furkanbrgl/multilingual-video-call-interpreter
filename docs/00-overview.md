# Project Overview: Multilingual Video Call with Real-Time Interpretation

## Introduction

This is a **Next.js-based video conferencing application** that enables two-party video calls with **bidirectional real-time language interpretation**. The application leverages **LiveKit** for WebRTC video/audio communication and integrates with **Vapi AI agents** for automatic speech-to-speech translation, allowing participants speaking different languages to communicate seamlessly in real-time.

## Key Innovation

The system provides **simultaneous interpretation in both directions**:
- **Leg A**: Translates local participant's speech to the remote participant's language
- **Leg B**: Translates remote participant's speech to the local participant's language

Both interpreted audio streams are mixed with the original audio, giving users independent control over the balance between original and translated audio through a professional WebAudio mixing interface.

## Core Features

### 1. Video Conferencing
- **Two-party video calls** with camera and microphone support
- **Real-time video and audio streaming** via LiveKit WebRTC protocol
- **Automatic audio processing**: Echo cancellation (AEC), noise suppression (NS), and auto gain control (AGC)
- **Responsive video tiles** with grid layout that adapts to number of participants
- **Automatic track subscription and management**
- **Adaptive streaming and dynacast** enabled
- **Participants bar** showing all remote participants
- **Placeholder tile** displayed when waiting for remote participant

### 2. Real-Time Language Interpretation
- **Bidirectional interpretation** between two participants
- **Two independent interpreter legs**: Leg A (local→remote), Leg B (remote→local)
- **9 supported languages**: English (en), Turkish (tr), Spanish (es), German (de), French (fr), Arabic (ar), Russian (ru), Chinese (zh), Japanese (ja)
- **Automatic language detection** from participant metadata
- **Real-time MediaStream processing**
- **Full Vapi SDK integration** with ephemeral JWT tokens
- **Manual interpreter control** - Start/Stop interpreter buttons
- **Real-time captions** - displays interpreted text for both legs

### 3. Audio Mixing Controls
- **Original Gain**: Control volume of original (untranslated) audio (0.0 - 1.0)
- **Interpreted Gain**: Control volume of interpreted (translated) audio for each leg independently
- **Real-time mixing** with dB readouts
- **WebAudio graph mixing** - professional-grade audio mixing
- **Independent volume control** per source
- **Audio level meters** - visual feedback showing RMS levels
- **Audio-ready state management** - MixGraph only processes when audio context is ready

### 4. User Interface Features
- **Magic Link join system** with room/name/lang selection
- **Shareable links** for easy room access (copy to clipboard)
- **Real-time mute/unmute controls**
- **End call functionality** with proper cleanup
- **Latency statistics display** - P50 and P90 percentiles per leg
- **Connection status indicators**
- **"Start Audio" button** - unlocks audio context for autoplay compliance
- **"Start Interpreter" / "Stop Interpreter" buttons** - manual control
- **Captions display** - toggle-able real-time captions
- **Language assignment ribbon** - shows language configuration

## Technical Stack

**Frontend**: Next.js 14 (Pages Router), TypeScript 5+, React 18.2, CSS

**Key Dependencies**:
- `livekit-client` (^2.16.1): WebRTC client
- `livekit-server-sdk` (^2.15.0): JWT token generation
- `@livekit/components-react` (^2.9.17): LiveKit React components
- `@vapi-ai/web` (^1.4.2): Vapi AI SDK
- `jose` (^6.1.3): JWT handling

## Project Structure

```
src/
├── components/        # React components
├── hooks/            # Custom React hooks
├── lib/              # Utilities and helpers
├── pages/            # Next.js pages and API routes
└── styles/           # Global CSS
```

## Implementation Status

### ✅ Fully Implemented
- Two-party video calls with LiveKit
- Full Vapi SDK integration with ephemeral JWT tokens
- Manual interpreter start/stop control
- Bidirectional interpretation with real latency tracking
- Audio mixing with WebAudio graph and level meters
- Audio-ready state management
- Magic Link join system
- Per-leg latency statistics (P50, P90)
- Multi-language support (9 languages)
- Original audio fallback capture with source filtering
- Real-time captions display
- Participants bar component

### ⏳ Planned Enhancements
- Enhanced error handling
- Additional language support
- Multi-participant support
- Recording capabilities
- Screen sharing

## Browser Compatibility

- Modern browsers with WebRTC/MediaStream APIs
- Desktop and mobile support
- iOS Safari: User interaction required (handled via "Start Audio")
- Chrome autoplay: Handled via audio context management

---

**Next**: See `01-architecture.md` for technical architecture details.

