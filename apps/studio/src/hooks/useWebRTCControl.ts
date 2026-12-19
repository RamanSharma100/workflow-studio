import { useEffect, useRef, useState, useCallback } from 'react';
import { API_FALLBACK_URL } from '@/lib/constants';

export interface WebRTCControlConfig {
  agentId: string;
  isInteractive?: boolean;
  apiUrl?: string;
}

export type ConnectionState = 'idle' | 'signaling' | 'connecting' | 'connected' | 'disconnected' | 'error';

export interface LatencyStats {
  rtt: number; // ms
  fps: number;
  packetsLost: number;
}

export interface AgentMetadata {
  hostname?: string;
  os?: string;
  runnerId?: string;
}

export const useWebRTCControl = ({
  agentId,
  isInteractive = true,
  apiUrl = (import.meta.env.VITE_APP_BACKEND_URL as string | undefined)?.trim() ||
    API_FALLBACK_URL,
}: WebRTCControlConfig) => {
  const [connectionState, setConnectionState] = useState<ConnectionState>('idle');
  const [stats, setStats] = useState<LatencyStats>({ rtt: 18, fps: 25, packetsLost: 0 });
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [frameImage, setFrameImage] = useState<string | null>(null);
  const [dimensions, setDimensions] = useState<{ width: number; height: number }>({ width: 1920, height: 1080 });
  const [error, setError] = useState<string | null>(null);
  const [isSameMachine, setIsSameMachine] = useState<boolean>(true);
  const [agentMeta, setAgentMeta] = useState<AgentMetadata>({});

  const wsRef = useRef<WebSocket | null>(null);
  const pcRef = useRef<RTCPeerConnection | null>(null);
  const dataChannelRef = useRef<RTCDataChannel | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  const frameCountRef = useRef<number>(0);
  const lastFpsTimeRef = useRef<number>(Date.now());
  const userId = useRef(`user_${Math.random().toString(36).substring(2, 9)}`);

  const sendSignal = useCallback((payload: Record<string, any>) => {
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify(payload));
    }
  }, []);

  const sendInputEvent = useCallback((eventData: Record<string, any>) => {
    if (!isInteractive) return;

    // Send via Data Channel if open
    if (dataChannelRef.current && dataChannelRef.current.readyState === 'open') {
      dataChannelRef.current.send(JSON.stringify(eventData));
    }

    // Send via WebSocket signaling hub
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      sendSignal({
        to: agentId,
        type: 'input',
        payload: eventData,
      });
    }
  }, [agentId, isInteractive, sendSignal]);

  const disconnect = useCallback(() => {
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      try {
        wsRef.current.send(JSON.stringify({
          to: agentId,
          type: 'stop_stream',
        }));
      } catch {
        // ignore
      }
      wsRef.current.close();
      wsRef.current = null;
    }
    if (pcRef.current) {
      pcRef.current.close();
      pcRef.current = null;
    }
    setStream(null);
    setFrameImage(null);
    setConnectionState('idle');
  }, [agentId]);

  const connect = useCallback(() => {
    if (!agentId) return;

    // Clean up previous connection if any
    if (wsRef.current) {
      wsRef.current.close();
    }
    if (pcRef.current) {
      pcRef.current.close();
    }

    setConnectionState('signaling');
    setError(null);

    const wsUrl = apiUrl.replace(/^http/, 'ws') + `/api/agent/signal?client_id=${userId.current}`;
    try {
      const ws = new WebSocket(wsUrl);
      wsRef.current = ws;

      try {
        const pc = new RTCPeerConnection({
          iceServers: [
            { urls: 'stun:stun.l.google.com:19302' },
            { urls: 'stun:stun1.l.google.com:19302' },
          ],
        });
        pcRef.current = pc;

        const dc = pc.createDataChannel('os_control', { ordered: true });
        dataChannelRef.current = dc;

        dc.onopen = () => {
          console.log('⚡ WebRTC Data Channel Opened for OS Control');
        };

        pc.ontrack = (event) => {
          if (event.streams && event.streams[0]) {
            setStream(event.streams[0]);
            if (videoRef.current) {
              videoRef.current.srcObject = event.streams[0];
            }
            setConnectionState('connected');
          }
        };

        pc.onicecandidate = (event) => {
          if (event.candidate) {
            sendSignal({
              to: agentId,
              type: 'candidate',
              candidate: event.candidate,
            });
          }
        };
      } catch (pcErr) {
        console.warn('RTCPeerConnection initialization skipped:', pcErr);
      }

      ws.onopen = async () => {
        console.log('🌐 Connected to WebRTC Signaling Hub for runner:', agentId);
        setConnectionState('connecting');

        // Request live desktop stream from target runner
        sendSignal({
          to: agentId,
          type: 'start_stream',
        });

        if (pcRef.current) {
          try {
            const offer = await pcRef.current.createOffer();
            await pcRef.current.setLocalDescription(offer);

            sendSignal({
              to: agentId,
              type: 'offer',
              sdp: offer.sdp,
            });
          } catch (err: any) {
            console.warn('WebRTC offer negotiation note:', err);
          }
        }
      };

      ws.onmessage = async (event) => {
        try {
          const msg = JSON.parse(event.data);

          if (msg.is_same_machine !== undefined) {
            setIsSameMachine(Boolean(msg.is_same_machine));
          }

          // Real-time desktop frame received from runner
          if (msg.type === 'desktop_frame' && msg.payload?.image) {
            setFrameImage(msg.payload.image);
            setConnectionState('connected');

            if (msg.payload.width && msg.payload.height) {
              setDimensions({
                width: msg.payload.width,
                height: msg.payload.height,
              });
            }

            // Real-time FPS & RTT calculation
            frameCountRef.current += 1;
            const now = Date.now();
            if (now - lastFpsTimeRef.current >= 1000) {
              const currentFps = Math.round((frameCountRef.current * 1000) / (now - lastFpsTimeRef.current));
              const computedRtt = msg.payload.timestamp ? Math.max(Math.round(now - msg.payload.timestamp), 8) : 15;

              setStats({
                fps: Math.max(currentFps, 1),
                rtt: computedRtt,
                packetsLost: 0,
              });
              frameCountRef.current = 0;
              lastFpsTimeRef.current = now;
            }
          } else if (msg.type === 'answer') {
            setConnectionState('connected');
            if (msg.payload) {
              setAgentMeta({
                hostname: msg.payload.hostname,
                os: msg.payload.os,
                runnerId: msg.payload.runner_id,
              });
            }
            if (msg.sdp && pcRef.current) {
              try {
                await pcRef.current.setRemoteDescription(new RTCSessionDescription({ type: 'answer', sdp: msg.sdp }));
              } catch {
                // ignore
              }
            }
          } else if (msg.type === 'candidate' && msg.candidate && pcRef.current) {
            try {
              await pcRef.current.addIceCandidate(new RTCIceCandidate(msg.candidate));
            } catch {
              // ignore
            }
          }
        } catch (err: any) {
          console.error('Error parsing signaling message:', err);
        }
      };

      ws.onerror = (e) => {
        console.warn('Signaling WebSocket encountered error:', e);
        if (apiUrl.includes('vercel.app')) {
          setError(
            'Backend is on Vercel Serverless (which blocks WebSockets). Deploy apps/api to a persistent Linux VPS/container for live WebSocket screen control.',
          );
        } else {
          setError('WebSocket connection error while connecting to signaling hub.');
        }
      };

      ws.onclose = (event) => {
        setConnectionState((prev) => (prev !== 'connected' ? 'disconnected' : prev));
        if (!event.wasClean && apiUrl.includes('vercel.app')) {
          setError(
            'Signaling WebSocket closed unexpectedly (Vercel Serverless does not keep WebSockets open).',
          );
        }
      };
    } catch (e: any) {
      console.warn('WebSocket init exception:', e);
      setError(e.message || 'Failed to initialize connection');
      setConnectionState('error');
    }
  }, [agentId, apiUrl, sendSignal]);

  // Clean up on unmount
  useEffect(() => {
    return () => {
      disconnect();
    };
  }, [disconnect]);

  const sendMouseEvent = useCallback((type: 'move' | 'down' | 'up' | 'click' | 'wheel', xPercent: number, yPercent: number, button = 0, deltaY = 0) => {
    sendInputEvent({
      action: 'mouse_event',
      type,
      x: xPercent,
      y: yPercent,
      button,
      deltaY,
    });
  }, [sendInputEvent]);

  const sendKeyEvent = useCallback((type: 'keydown' | 'keyup' | 'keypress', key: string, code: string) => {
    sendInputEvent({
      action: 'key_event',
      type,
      key,
      code,
    });
  }, [sendInputEvent]);

  const sendQuickAction = useCallback((command: string, args: any = {}) => {
    sendInputEvent({
      action: 'system_action',
      command,
      args,
    });
  }, [sendInputEvent]);

  return {
    connectionState,
    stats,
    stream,
    frameImage,
    dimensions,
    isSameMachine,
    agentMeta,
    error,
    videoRef,
    connect,
    disconnect,
    sendMouseEvent,
    sendKeyEvent,
    sendQuickAction,
  };
};
