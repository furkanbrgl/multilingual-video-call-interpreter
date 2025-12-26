
// src/hooks/useLiveKitRoom.ts
// Connect to LiveKit, auto-subscribe to remotes, publish mic/camera with AEC/NS/AGC.
// Strict Mode–safe: no automatic disconnect on effect cleanup; explicit disconnect() provided.

import { useEffect, useRef, useState } from 'react';
import {
  Room,
  RoomEvent,
  RemoteParticipant,
  Track,
  LocalTrack,
  LocalTrackPublication,
  createLocalTracks,
  ConnectionState,
} from 'livekit-client';
import { getWebRTCAudioConstraints } from '@/lib/audio';

export interface UseLiveKitRoomOptions {
  url: string;
  token: string;
  onConnected?: () => void;
  onDisconnected?: () => void;
  onParticipantConnected?: (participant: RemoteParticipant) => void;
}

export function useLiveKitRoom(options: UseLiveKitRoomOptions) {
  const [room] = useState<Room>(() => new Room({ adaptiveStream: true, dynacast: true }));
  const roomRef = useRef<Room>(room);

  const [isConnected, setIsConnected] = useState(false);
  const [localVideoTrack, setLocalVideoTrack] = useState<Track | null>(null);
  const [localAudioTrack, setLocalAudioTrack] = useState<Track | null>(null);

  const localMicTrackRef = useRef<LocalTrack | null>(null);
  const localCamTrackRef = useRef<LocalTrack | null>(null);
  const [remoteParticipants, setRemoteParticipants] = useState<Map<string, RemoteParticipant>>(new Map());
  const publishOnceRef = useRef(false);

  useEffect(() => {
    if (!options.url || !options.token) return;
    const lkRoom = roomRef.current;

    const handleConnected = () => {
      setIsConnected(true);
      options.onConnected?.();
      if (!publishOnceRef.current) {
        publishOnceRef.current = true;
        void publishTracks();
      }
    };
    const handleDisconnected = () => {
      setIsConnected(false);
      options.onDisconnected?.();
      publishOnceRef.current = false;
    };
    const handleParticipantConnected = (participant: RemoteParticipant) => {
      setRemoteParticipants((prev) => {
        const updated = new Map(prev);
        updated.set(participant.identity, participant);
        return updated;
      });
      options.onParticipantConnected?.(participant);
    };
    const handleParticipantDisconnected = (participant: RemoteParticipant) => {
      setRemoteParticipants((prev) => {
        const updated = new Map(prev);
        updated.delete(participant.identity);
        return updated;
      });
    };

    lkRoom.on(RoomEvent.Connected, handleConnected);
    lkRoom.on(RoomEvent.Disconnected, handleDisconnected);
    lkRoom.on(RoomEvent.ParticipantConnected, handleParticipantConnected);
    lkRoom.on(RoomEvent.ParticipantDisconnected, handleParticipantDisconnected);

    lkRoom
      .connect(options.url, options.token, { autoSubscribe: true })
      .catch((error) => console.error('[useLiveKitRoom] connect failed:', error));

    // Strict Mode–safe cleanup: only detach listeners
    return () => {
      lkRoom.off(RoomEvent.Connected, handleConnected);
      lkRoom.off(RoomEvent.Disconnected, handleDisconnected);
      lkRoom.off(RoomEvent.ParticipantConnected, handleParticipantConnected);
      lkRoom.off(RoomEvent.ParticipantDisconnected, handleParticipantDisconnected);
      // ⛔ Do NOT call lkRoom.disconnect() here; use explicit disconnect().
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [options.url, options.token]);

  const publishTracks = async () => {
    const lkRoom = roomRef.current;
    try {
      if (!lkRoom || lkRoom.state !== ConnectionState.Connected) {
        console.warn('[useLiveKitRoom] skip publish; room not connected yet');
        return;
      }

      const [micTrack, camTrack] = await createLocalTracks({
        audio: getWebRTCAudioConstraints(),
        video: true,
      });

      const micPub: LocalTrackPublication = await lkRoom.localParticipant.publishTrack(micTrack, {
        name: 'microphone',
      });
      setLocalAudioTrack(micPub.track ?? null);
      localMicTrackRef.current = micTrack;

      const camPub: LocalTrackPublication = await lkRoom.localParticipant.publishTrack(camTrack, {
        name: 'camera',
      });
      setLocalVideoTrack(camPub.track ?? null);
      localCamTrackRef.current = camTrack;
    } catch (error) {
      console.error('[useLiveKitRoom] publish failed:', error);
    }
  };

  const toggleMute = async () => {
    if (!roomRef.current || !localAudioTrack) return;
    const isMuted = localAudioTrack.isMuted;
    try {
      if (isMuted) await localAudioTrack.unmute();
      else await localAudioTrack.mute();
    } catch (e) {
      console.error('[useLiveKitRoom] toggle mute failed:', e);
    }
  };

  // Explicit leave
  const disconnect = () => {
    try { roomRef.current.disconnect(); } catch {}
    try { localMicTrackRef.current?.stop(); } catch {}
    try { localCamTrackRef.current?.stop(); } catch {}
    localMicTrackRef.current = null;
    localCamTrackRef.current = null;
    setLocalAudioTrack(null);
    setLocalVideoTrack(null);
    setRemoteParticipants(new Map());
    setIsConnected(false);
    publishOnceRef.current = false;
  };

  return {
    room,
    isConnected,
    localVideoTrack,
    localAudioTrack,
    remoteParticipants,
    publishTracks,
    toggleMute,
    disconnect,
  };
}
