export type UserRole = 'DELIVERY_DRIVER' | 'ADMIN' | 'CUSTOMER' | 'KITCHEN';

/**
 * BautistaGo operates strictly on cash-on-delivery.
 * Credit/debit cards and electronic transfers are not accepted.
 */
export type PaymentMethod = 'CASH';

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  phone?: string;
  vehiclePlate?: string;
  vehicleModel?: string;
}

export interface AuthResponse {
  user: User;
  accessToken: string;
  refreshToken: string;
}

export type OrderStatus =
  | 'DRAFT'
  | 'PENDING'
  | 'CONFIRMED'
  | 'IN_PREPARATION'
  | 'READY_FOR_PICKUP'
  | 'OUT_FOR_DELIVERY'
  | 'DELIVERED'
  | 'CANCELLED';

export interface OrderItem {
  id: string;
  productName: string;
  quantity: number;
  unitPrice: number;
  subtotal: number;
  notes?: string;
}

export interface Order {
  id: string;
  folio: string;
  status: OrderStatus;
  customerName: string;
  customerPhone: string;
  deliveryAddress: string;
  deliveryNeighborhood?: string;
  deliveryInterior?: string;
  deliveryLatitude?: number;
  deliveryLongitude?: number;
  deliveryNotes?: string;
  total: number;
  paymentMethod: PaymentMethod;
  cashPaymentWith?: number;
  changeRequired?: number;
  items: OrderItem[];
  thermalBagId?: string;
  sealColor?: string;
  estimatedArrivalMinutes?: number;
  distanceKm?: number;
  maxArrivalTime?: string;
  createdAt: string;
  assignedDriverId?: string;
}

export interface TelemetryCoords {
  lat: number;
  lng: number;
  accuracy?: number;
  speed?: number;
  heading?: number;
  timestamp?: number;
}

export interface OutboxTelemetryPoint {
  id?: number;
  orderId: string;
  lat: number;
  lng: number;
  accuracy: number;
  speed: number;
  heading: number;
  timestamp: number;
  sent: number;
}

export interface CashSummary {
  totalRequired: number;
  receivedAmount: number;
  changeToGive: number;
  missingAmount: number;
  isExact: boolean;
  isUnderpaid: boolean;
}

/**
 * Computes cash collection summary with 2-decimal precision.
 */
export function calculateCashSummary(totalRequired: number, receivedAmount: number): CashSummary {
  const safeTotal = Math.max(0, Number.isFinite(totalRequired) ? totalRequired : 0);
  const safeReceived = Math.max(0, Number.isFinite(receivedAmount) ? receivedAmount : 0);
  const diffCents = Math.round((safeReceived - safeTotal) * 100);

  return {
    totalRequired: safeTotal,
    receivedAmount: safeReceived,
    changeToGive: diffCents > 0 ? diffCents / 100 : 0,
    missingAmount: diffCents < 0 ? Math.abs(diffCents) / 100 : 0,
    isExact: diffCents === 0,
    isUnderpaid: diffCents < 0,
  };
}

/**
 * Normalizes any raw order payload from the API into a strict cash-only Order.
 */
export function normalizeCashOrder(raw: Record<string, any>): Order {
  const total = Number(raw.totalAmount ?? raw.total ?? 0);
  const cashPaymentWith = Number(raw.cashPaymentWith ?? total);
  const changeRequired =
    raw.changeRequired !== undefined
      ? Number(raw.changeRequired)
      : Math.max(0, Math.round((cashPaymentWith - total) * 100) / 100);

  return {
    id: String(raw.id),
    folio: raw.folio || `#BAU-${String(raw.id).slice(-4).toUpperCase()}`,
    status: (raw.status as OrderStatus) || 'READY_FOR_PICKUP',
    customerName: raw.customerName || raw.user?.name || 'Cliente BautistaGo',
    customerPhone: raw.customerPhone || raw.user?.phone || '4150000000',
    deliveryAddress: raw.deliveryAddress || 'Domicilio San Miguel de Allende',
    deliveryNeighborhood: raw.deliveryNeighborhood,
    deliveryInterior: raw.deliveryInterior,
    deliveryLatitude:
      raw.deliveryLatitude !== undefined ? Number(raw.deliveryLatitude) : 20.9168,
    deliveryLongitude:
      raw.deliveryLongitude !== undefined ? Number(raw.deliveryLongitude) : -100.742,
    deliveryNotes: raw.deliveryNotes,
    total,
    paymentMethod: 'CASH',
    cashPaymentWith,
    changeRequired,
    items: Array.isArray(raw.items) ? raw.items : [],
    thermalBagId: raw.thermalBagId,
    sealColor: raw.sealColor,
    estimatedArrivalMinutes: raw.estimatedArrivalMinutes,
    distanceKm: raw.distanceKm,
    maxArrivalTime: raw.maxArrivalTime,
    createdAt: raw.createdAt || new Date().toISOString(),
    assignedDriverId: raw.assignedDriverId,
  };
}

export interface ApiClientConfig {
  baseUrl: string;
  getTokens: () => Promise<{ accessToken: string | null; refreshToken: string | null }>;
  onTokensRefreshed?: (tokens: { accessToken: string; refreshToken?: string }) => Promise<void>;
  onSessionExpired?: () => Promise<void> | void;
  timeoutMs?: number;
}

export interface MutationResult {
  ok: boolean;
  offline?: boolean;
  error?: string;
}

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

export function createApiClient(config: ApiClientConfig) {
  const baseUrl = config.baseUrl.replace(/\/$/, '');
  const timeoutMs = config.timeoutMs ?? 10000;
  let refreshPromise: Promise<string | null> | null = null;

  async function fetchWithTimeout(url: string, init: RequestInit): Promise<Response> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      return await fetch(url, { ...init, signal: controller.signal });
    } finally {
      clearTimeout(timer);
    }
  }

  async function refreshAccessToken(): Promise<string | null> {
    if (refreshPromise) return refreshPromise;

    refreshPromise = (async () => {
      try {
        const { refreshToken } = await config.getTokens();
        if (!refreshToken) return null;

        const res = await fetchWithTimeout(`${baseUrl}/auth/refresh`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify({ refreshToken }),
        });

        if (!res.ok) {
          await config.onSessionExpired?.();
          return null;
        }

        const data = await res.json();
        if (!data?.accessToken) {
          await config.onSessionExpired?.();
          return null;
        }

        await config.onTokensRefreshed?.({
          accessToken: data.accessToken,
          refreshToken: data.refreshToken,
        });
        return data.accessToken as string;
      } catch {
        return null;
      } finally {
        refreshPromise = null;
      }
    })();

    return refreshPromise;
  }

  async function authorizedFetch(path: string, init: RequestInit = {}): Promise<Response> {
    const { accessToken } = await config.getTokens();
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      ...(init.headers as Record<string, string> | undefined),
    };
    if (accessToken) {
      headers.Authorization = `Bearer ${accessToken}`;
    }

    let res = await fetchWithTimeout(`${baseUrl}${path}`, { ...init, headers });

    if (res.status === 401) {
      const newToken = await refreshAccessToken();
      if (newToken) {
        headers.Authorization = `Bearer ${newToken}`;
        res = await fetchWithTimeout(`${baseUrl}${path}`, { ...init, headers });
      }
    }

    return res;
  }

  return {
    fetchWithTimeout,
    authorizedFetch,
    refreshAccessToken,
  };
}
