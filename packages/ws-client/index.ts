const getWsUrl = () => {
  if (typeof process !== "undefined" && process.env) {
    if (process.env.EXPO_PUBLIC_WS_URL) return process.env.EXPO_PUBLIC_WS_URL;
    if (process.env.NEXT_PUBLIC_WS_URL) return process.env.NEXT_PUBLIC_WS_URL;
  }
  if (typeof window !== "undefined" && window.location?.hostname) {
    const host = window.location.hostname;
    if (host === "localhost" || host === "127.0.0.1") {
      return `http://${host}:3000`;
    }
  }
  return "https://bautistago-backend.onrender.com";
};

export const WS_URL = getWsUrl();

export const WS_CLIENT_EVENTS = {
  ORDER_SUBSCRIBE: "order:subscribe",
} as const;

export const WS_SERVER_EVENTS = {
  ORDER_STATUS_CHANGED: "order:status_changed",
  TELEMETRY_LOCATION: "telemetry:location",
} as const;

export interface OrderStatusChangedPayload {
  orderId: string;
  status:
    | "PENDING_KITCHEN"
    | "IN_PREPARATION"
    | "READY_FOR_PICKUP"
    | "OUT_FOR_DELIVERY"
    | "DELIVERED"
    | "CANCELLED";
}

export interface TelemetryLocationPayload {
  coords: {
    lat: number;
    lng: number;
    accuracy: number;
    speed?: number;
  };
  timestamp: number;
}

export interface TelemetryPointPayload {
  id?: number;
  orderId: string;
  lat: number;
  lng: number;
  accuracy: number;
  speed: number;
  heading: number;
  timestamp: number;
}

export interface MinimalSocket {
  connected: boolean;
  emit: (event: string, payload: unknown, ack?: (response?: unknown) => void) => void;
}

/**
 * Emits a batch of telemetry points over Socket.IO and waits for server ACK
 * with a fallback timeout so points are never falsely marked as delivered when
 * the connection drops mid-flight.
 */
export async function emitTelemetryBatchWithAck(
  socket: MinimalSocket | null,
  points: TelemetryPointPayload[],
  ackTimeoutMs = 4000
): Promise<boolean> {
  if (!socket || !socket.connected || points.length === 0) {
    return false;
  }

  for (const pt of points) {
    if (!socket.connected) return false;

    const payload = {
      orderId: pt.orderId,
      coords: {
        lat: pt.lat,
        lng: pt.lng,
        accuracy: pt.accuracy,
        speed: pt.speed,
        heading: pt.heading,
        timestamp: pt.timestamp,
      },
    };

    const delivered = await new Promise<boolean>((resolve) => {
      let settled = false;
      const timer = setTimeout(() => {
        if (!settled) {
          settled = true;
          // If backend does not send explicit ACKs yet, only consider delivered
          // if the socket remained connected throughout the window.
          resolve(Boolean(socket.connected));
        }
      }, ackTimeoutMs);

      try {
        socket.emit('telemetry:emit', payload, (ack?: unknown) => {
          if (settled) return;
          settled = true;
          clearTimeout(timer);
          if (ack === false) {
            resolve(false);
          } else {
            resolve(true);
          }
        });
      } catch {
        if (!settled) {
          settled = true;
          clearTimeout(timer);
          resolve(false);
        }
      }
    });

    if (!delivered) return false;
  }

  return true;
}
