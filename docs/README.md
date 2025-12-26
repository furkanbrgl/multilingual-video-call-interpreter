# Documentation Index

This directory contains comprehensive documentation for the Multilingual Video Call with Real-Time Interpretation project.

## Documentation Files

### 00-overview.md
**Project Overview, Features & Introduction**
- Project introduction and key innovation
- Core features (video conferencing, interpretation, audio mixing, UI, captions)
- Technical stack and dependencies
- Project structure
- Implementation status
- Browser compatibility

### 01-architecture.md
**Architecture & Design Patterns**
- Architecture overview
- Design patterns (hooks, tokens, environment, WebAudio, singleton, manual control)
- Data flow diagrams
- Security architecture
- State management
- Error handling
- Performance considerations

### 02-components.md
**React Components Documentation**
- Page components (Join, Room)
- UI components (VideoTiles, ParticipantsBar, MixGraph, LatencyBadge)
- Component props and features
- Implementation details

### 03-hooks.md
**Custom React Hooks Documentation**
- useInterpreterSession (main interpretation hook with manual control)
- useLatencyStats (latency tracking)
- Hook patterns and best practices

### 04-apis.md
**API Endpoints Documentation**
- LiveKit Token API (`/api/token`)
- Vapi Session API (`/api/vapi/session`)
- Assistants API (`/api/assistants`)
- Request/response formats
- Security features

### 05-configuration.md
**Configuration & Environment Setup**
- Client-side environment variables
- Server-side environment variables
- Environment management system
- Setup instructions
- Security best practices
- Troubleshooting guide

### 06-workflow.md
**Complete Workflow Documentation**
- User workflows (Join, Connection, Audio Unlock, Interpretation, Stop, Disconnect)
- System workflows (Token generation, Audio processing, Interpretation, Latency, Captions)
- Step-by-step processes
- Error handling

### 07-technical-details.md
**Technical Implementation Details**
- Audio processing (WebRTC constraints, AudioContext, WebAudio graph)
- Latency tracking (measurement method, VAD, rolling window)
- Captions processing
- Manual interpreter control
- Security implementation
- Performance optimizations

## Quick Start

1. **New to the project?** Start with `00-overview.md`
2. **Setting up?** Read `05-configuration.md`
3. **Understanding architecture?** See `01-architecture.md`
4. **Working with components?** Check `02-components.md`
5. **Using hooks?** Read `03-hooks.md`
6. **API integration?** See `04-apis.md`
7. **Understanding workflows?** Read `06-workflow.md`
8. **Deep technical details?** See `07-technical-details.md`

## Documentation Guidelines

- Each file is under 10,000 characters
- Files reference each other for navigation
- Code examples included where relevant
- TypeScript types documented
- Security considerations highlighted

