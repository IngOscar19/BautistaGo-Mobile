import { useEffect, useRef, useState, useCallback } from 'react';
import { io, Socket } from 'socket.io-client';
import { emitTelemetryBatchWithAck } from '@bautistago/ws-client';
import { WS_BASE_URL } from '../config/constants';
import { getAuth } from '../services/authStorage';
import {
  enqueueTelemetry,
  flushOutbox,
  getPendingCount,
} from '../services/outboxQueue';
import { TelemetryCoords, OutboxTelemetryPoint } from '../types';

export function useTelemetrySocket(orderId: string | null) {
  const [isConnected, setIsConnected] = useState(false);
  const [isJoinedRoom, setIsJoinedRoom] = useState(false);
  const [pendingOutboxCount, setPendingOutboxCount] = useState(0);
  const socketRef = useRef<Socket | null>(null);

  const refreshPendingCount = useCallback(async () => {
    const count = await getPendingCount();
    setPendingOutboxCount(count);
  }, []);

  const senderFn = useCallback(
    async (points: OutboxTelemetryPoint[]): Promise<boolean> => {
      return emitTelemetryBatchWithAck(socketRef.current, points, 4000);
    },
    []
  );

  const triggerFlush = useCallback(async () => {
    await flushOutbox(senderFn);
    await refreshPendingCount();
  }, [senderFn, refreshPendingCount]);

  useEffect(() => {
    let isMounted = true;

    async function initSocket() {
      await refreshPendingCount();
      const { accessToken } = await getAuth();
      if (!isMounted) return;

      const socket = io(WS_BASE_URL, {
        auth: { token: accessToken || '' },
        transports: ['websocket'],
        reconnection: true,
        reconnectionAttempts: Infinity,
        reconnectionDelay: 2000,
        reconnectionDelayMax: 10000,
        timeout: 10000,
      });

      socketRef.current = socket;

      socket.on('connect', () => {
        if (!isMounted) return;
        setIsConnected(true);
        if (orderId) {
          socket.emit('order:join', { orderId });
          setIsJoinedRoom(true);
        }
        void triggerFlush();
      });

      socket.on('disconnect', () => {
        if (!isMounted) return;
        setIsConnected(false);
        setIsJoinedRoom(false);
      });

      socket.on('connect_error', () => {
        if (!isMounted) return;
        setIsConnected(false);
      });
    }

    void initSocket();

    return () => {
      isMounted = false;
      if (socketRef.current) {
        if (orderId) {
          socketRef.current.emit('order:leave', { orderId });
        }
        socketRef.current.disconnect();
        socketRef.current = null;
      }
    };
  }, [orderId, refreshPendingCount, triggerFlush]);

  /**
   * Enqueues a telemetry reading (e.g. simulator) into the SQLite outbox and
   * flushes it through a single ACK-verified pipeline to prevent duplicates.
   */
  const emitTelemetry = useCallback(
    (coords: TelemetryCoords) => {
      if (!orderId) return;

      void (async () => {
        await enqueueTelemetry({
          orderId,
          lat: coords.lat,
          lng: coords.lng,
          accuracy: coords.accuracy ?? 0,
          speed: coords.speed ?? 0,
          heading: coords.heading ?? 0,
          timestamp: coords.timestamp ?? Date.now(),
        });
        await triggerFlush();
      })();
    },
    [orderId, triggerFlush]
  );

  return {
    isConnected,
    isJoinedRoom,
    emitTelemetry,
    triggerFlush,
    pendingOutboxCount,
  };
}
