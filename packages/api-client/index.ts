const getApiUrl = () => {
  if (typeof process !== "undefined" && process.env) {
    if (process.env.EXPO_PUBLIC_API_URL) return process.env.EXPO_PUBLIC_API_URL;
    if (process.env.NEXT_PUBLIC_API_URL && process.env.NEXT_PUBLIC_API_URL !== "/api") {
      return process.env.NEXT_PUBLIC_API_URL;
    }
    if (process.env.BACKEND_API_URL) return `${process.env.BACKEND_API_URL}/api`;
  }
  if (typeof window !== "undefined" && window.location?.hostname) {
    const host = window.location.hostname;
    if (host === "localhost" || host === "127.0.0.1") {
      return `http://${host}:3000/api`;
    }
  }
  return "https://bautistago-backend.onrender.com/api";
};

export const API_URL = getApiUrl();
export const DEFAULT_API_HOST = API_URL.replace(/\/api\/?$/, "");

// ─── Tipos de dominio compartidos ────────────────────────────────────

export type UserRole =
  | "CUSTOMER"
  | "KITCHEN_OPERATOR"
  | "KITCHEN"
  | "DELIVERY_DRIVER"
  | "ADMIN";

/**
 * BautistaGo operates strictly on cash-on-delivery.
 * Credit/debit cards and electronic transfers are not accepted.
 */
export type PaymentMethod = "CASH";

export type OrderStatus =
  | "DRAFT"
  | "PENDING"
  | "PENDING_KITCHEN"
  | "CONFIRMED"
  | "IN_PREPARATION"
  | "READY_FOR_PICKUP"
  | "OUT_FOR_DELIVERY"
  | "DELIVERED"
  | "CANCELLED";

export type OrderType = "COUNTER" | "DINE_IN" | "DELIVERY";

export type PricingType = "BY_WEIGHT_KG" | "BY_WEIGHT_G" | "BY_PIECE";

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  phone?: string | null;
}

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  phone?: string;
  vehiclePlate?: string;
  vehicleModel?: string;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

export interface LoginResponse extends AuthTokens {
  user: AuthUser;
}

export interface AuthResponse extends AuthTokens {
  user: User;
}

export interface OrderItem {
  productId: string;
  quantity: number;
  unitPriceSnapshot: number;
  subtotal: number;
  notes?: string | null;
  pricingTypeSnapshot: PricingType;
}

export interface Order {
  id: string;
  orderNumber: string;
  orderType: OrderType;
  customerId: string | null;
  deliveryAddress: string | null;
  deliveryLat?: number | null;
  deliveryLng?: number | null;
  status: OrderStatus;
  items: OrderItem[];
  subtotal: number;
  deliveryFee: number;
  total: number;
  driverId: string | null;
  version: number;
  createdAt: string;
}

export interface Product {
  id: string;
  name: string;
  description: string;
  price: number;
  pricingType: PricingType;
  category: string;
  imageUrl: string | null;
  isAvailable: boolean;
  deletedAt: string | null;
}

export interface Paginated<T> {
  data: T[];
  total: number;
  page: number;
  totalPages: number;
}

export interface CreateOrderItemInput {
  productId: string;
  quantity: number;
  unitPrice: number;
  pricingTypeSnapshot?: PricingType;
  notes?: string;
}

export interface CreateOrderInput {
  orderType: OrderType;
  deliveryAddress?: string | null;
  deliveryLat?: number | null;
  deliveryLng?: number | null;
  deliveryFee?: number;
  notes?: string | null;
  items: CreateOrderItemInput[];
}

// ─── Tipos específicos de Repartidor ─────────────────────────────────

export interface DriverOrderItem {
  id: string;
  productName: string;
  quantity: number;
  unitPrice: number;
  subtotal: number;
  notes?: string;
}

export interface DriverOrder {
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
  items: DriverOrderItem[];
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
 * Normalizes any raw order payload from the API into a strict cash-only DriverOrder.
 */
export function normalizeCashOrder(raw: Record<string, any>): DriverOrder {
  const total = Number(raw.totalAmount ?? raw.total ?? 0);
  const cashPaymentWith = Number(raw.cashPaymentWith ?? total);
  const changeRequired =
    raw.changeRequired !== undefined
      ? Number(raw.changeRequired)
      : Math.max(0, Math.round((cashPaymentWith - total) * 100) / 100);

  const rawLat = raw.deliveryLatitude ?? raw.deliveryLat;
  const rawLng = raw.deliveryLongitude ?? raw.deliveryLng;
  const parsedLat = rawLat !== undefined && rawLat !== null && rawLat !== "" ? Number(rawLat) : NaN;
  const parsedLng = rawLng !== undefined && rawLng !== null && rawLng !== "" ? Number(rawLng) : NaN;

  return {
    id: String(raw.id),
    folio:
      raw.folio ||
      (raw.orderNumber ? `#${String(raw.orderNumber).replace(/^#/, "")}` : `#BAU-${String(raw.id).slice(-4).toUpperCase()}`),
    status: (raw.status as OrderStatus) || "READY_FOR_PICKUP",
    customerName: raw.customerName || raw.user?.name || "Cliente BautistaGo",
    customerPhone: raw.customerPhone || raw.user?.phone || "4150000000",
    deliveryAddress: raw.deliveryAddress || "Domicilio San Miguel de Allende",
    deliveryNeighborhood: raw.deliveryNeighborhood,
    deliveryInterior: raw.deliveryInterior,
    deliveryLatitude: Number.isFinite(parsedLat) ? parsedLat : 20.9168,
    deliveryLongitude: Number.isFinite(parsedLng) ? parsedLng : -100.742,
    deliveryNotes: raw.deliveryNotes ?? raw.notes,
    total,
    paymentMethod: "CASH",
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

// ─── Manejo de Errores ───────────────────────────────────────────────

export class ApiError extends Error {
  readonly status: number;
  readonly code?: string;

  constructor(status: number, message: string, code?: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
  }
}

// ─── Cliente API para App Cliente ────────────────────────────────────

export interface TokenStore {
  getTokens(): AuthTokens | null;
  setTokens(tokens: AuthTokens): void;
  onSessionExpired(): void;
}

type Query = Record<string, string | number | boolean | undefined>;

function buildQuery(query?: Query): string {
  if (!query) return "";
  const params = new URLSearchParams();
  for (const [k, v] of Object.entries(query)) {
    if (v !== undefined) params.set(k, String(v));
  }
  const qs = params.toString();
  return qs ? `?${qs}` : "";
}

async function parseError(res: Response): Promise<ApiError> {
  let message = `Error HTTP ${res.status}`;
  let code: string | undefined;
  try {
    const body = await res.json();
    message = body?.message ?? body?.error ?? message;
    code = body?.code;
  } catch {
    /* vacio */
  }
  return new ApiError(res.status, message, code);
}

export function createApiClient(store: TokenStore, baseUrl: string = API_URL) {
  let refreshing: Promise<AuthTokens | null> | null = null;

  async function refreshTokens(): Promise<AuthTokens | null> {
    const current = store.getTokens();
    if (!current?.refreshToken) return null;

    refreshing ??= (async () => {
      try {
        const res = await fetch(`${baseUrl}/auth/refresh`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ refreshToken: current.refreshToken }),
        });
        if (!res.ok) return null;
        const tokens = (await res.json()) as AuthTokens;
        store.setTokens(tokens);
        return tokens;
      } catch {
        return null;
      } finally {
        setTimeout(() => (refreshing = null), 0);
      }
    })();

    return refreshing;
  }

  async function request<T>(
    method: string,
    path: string,
    opts: { body?: unknown; query?: Query; auth?: boolean } = {},
  ): Promise<T> {
    const { body, query, auth = true } = opts;

    const doFetch = (token?: string) =>
      fetch(`${baseUrl}${path}${buildQuery(query)}`, {
        method,
        headers: {
          ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: body !== undefined ? JSON.stringify(body) : undefined,
      });

    let res = await doFetch(auth ? store.getTokens()?.accessToken : undefined);

    if (res.status === 401 && auth) {
      const renewed = await refreshTokens();
      if (!renewed) {
        store.onSessionExpired();
        throw new ApiError(401, "Sesión expirada. Inicia sesión de nuevo.");
      }
      res = await doFetch(renewed.accessToken);
    }

    if (!res.ok) throw await parseError(res);
    if (res.status === 204) return undefined as T;
    return (await res.json()) as T;
  }

  return {
    refreshTokens,

    auth: {
      login: (email: string, password: string) =>
        request<LoginResponse>("POST", "/auth/login", {
          body: { email, password },
          auth: false,
        }),
      register: (data: { name: string; email: string; password: string; phone?: string }) =>
        request<LoginResponse>("POST", "/auth/register", {
          body: data,
          auth: false,
        }),
      logout: (refreshToken: string) =>
        request<{ message: string }>("POST", "/auth/logout", { body: { refreshToken } }),
      me: () => request<AuthUser & { isActive: boolean }>("GET", "/auth/me"),
    },

    products: {
      list: (includeAll = false) =>
        request<Product[]>("GET", "/products", { query: { includeAll }, auth: false }),
      getById: (id: string) => request<Product>("GET", `/products/${id}`, { auth: false }),
    },

    orders: {
      create: (data: CreateOrderInput) =>
        request<Order>("POST", "/orders", { body: data }),
      getById: (id: string) => request<Order>("GET", `/orders/${id}`),
      getMyHistory: (page = 1, limit = 20) =>
        request<Paginated<Order>>("GET", "/orders/my-history", { query: { page, limit } }),
      cancel: (id: string, reason?: string) =>
        request<Order>("POST", `/orders/${id}/cancel`, { body: reason ? { reason } : {} }),
    },
  };
}

export type ApiClient = ReturnType<typeof createApiClient>;

// ─── Cliente API para App Repartidor ─────────────────────────────────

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

export function createDriverApiClient(config: ApiClientConfig) {
  const baseUrl = config.baseUrl.replace(/\/$/, "");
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
          method: "POST",
          headers: { "Content-Type": "application/json", Accept: "application/json" },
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
      "Content-Type": "application/json",
      Accept: "application/json",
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
