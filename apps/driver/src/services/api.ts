import {
  ApiError,
  MutationResult,
  createDriverApiClient,
  normalizeCashOrder,
} from '@bautistago/api-client';
import { API_BASE_URL, IS_DEMO_MODE } from '../config/constants';
import { AuthResponse, Order, OrderStatus } from '../types';
import { clearAuth, getAuth, updateAuthTokens } from './authStorage';

// Realistic cash-only sample orders for San Miguel de Allende (used only in demo mode)
export const MOCK_ORDERS: Order[] = [
  {
    id: 'mock-order-8942',
    folio: '#BAU-8942',
    status: 'READY_FOR_PICKUP',
    customerName: 'Lic. Fernando Garza',
    customerPhone: '5512345678',
    deliveryAddress: 'Calle Los Laureles #234',
    deliveryNeighborhood: 'Col. Del Valle Sur',
    deliveryInterior: 'Int. 302',
    deliveryLatitude: 20.9168,
    deliveryLongitude: -100.742,
    deliveryNotes:
      'Timbre blanco al lado de la reja negra. Si no responde llamar por teléfono directo.',
    total: 335.0,
    paymentMethod: 'CASH',
    cashPaymentWith: 500.0,
    changeRequired: 165.0,
    thermalBagId: 'Bolsa Térmica #01',
    sealColor: 'Sello Verde #44',
    estimatedArrivalMinutes: 7,
    distanceKm: 1.6,
    maxArrivalTime: '12:45 PM',
    createdAt: new Date().toISOString(),
    items: [
      {
        id: 'item-1',
        productName: '1.2 kg Carnitas Mixtas con Cuerito Crujiente',
        quantity: 1,
        unitPrice: 240.0,
        subtotal: 240.0,
      },
      {
        id: 'item-2',
        productName: 'Chicharrón de la Ramos',
        quantity: 1,
        unitPrice: 45.0,
        subtotal: 45.0,
      },
      {
        id: 'item-3',
        productName: 'Coca-Cola Vidrio 500ml',
        quantity: 2,
        unitPrice: 25.0,
        subtotal: 50.0,
      },
    ],
  },
  {
    id: 'mock-order-8946',
    folio: '#BAU-8946',
    status: 'READY_FOR_PICKUP',
    customerName: 'Mariana Treviño',
    customerPhone: '4151239988',
    deliveryAddress: 'Aldama #45',
    deliveryNeighborhood: 'Centro Histórico',
    deliveryInterior: '',
    deliveryLatitude: 20.9135,
    deliveryLongitude: -100.7441,
    deliveryNotes: 'Portón de madera café, dejar con el vigilante si no salgo.',
    total: 480.0,
    paymentMethod: 'CASH',
    cashPaymentWith: 500.0,
    changeRequired: 20.0,
    thermalBagId: 'Bolsa Térmica #04',
    sealColor: 'Sello Amarillo #12',
    estimatedArrivalMinutes: 12,
    distanceKm: 2.1,
    maxArrivalTime: '1:05 PM',
    createdAt: new Date().toISOString(),
    items: [
      {
        id: 'item-4',
        productName: '1 kg Costilla y Maciza',
        quantity: 1,
        unitPrice: 320.0,
        subtotal: 320.0,
      },
      {
        id: 'item-5',
        productName: 'Guacamole Bautista Artesanal',
        quantity: 2,
        unitPrice: 80.0,
        subtotal: 160.0,
      },
    ],
  },
  {
    id: 'mock-order-8950',
    folio: '#BAU-8950',
    status: 'READY_FOR_PICKUP',
    customerName: 'Roberto Solís',
    customerPhone: '4158872341',
    deliveryAddress: 'Camino a Quebrada #12',
    deliveryNeighborhood: 'Zona Romántica',
    deliveryInterior: 'Casa 3',
    deliveryLatitude: 20.9192,
    deliveryLongitude: -100.7485,
    deliveryNotes: 'Llamar al llegar, no sirve el timbre exterior. Pago en efectivo exacto o con $300.',
    total: 290.0,
    paymentMethod: 'CASH',
    cashPaymentWith: 300.0,
    changeRequired: 10.0,
    thermalBagId: 'Bolsa Térmica #02',
    sealColor: 'Sello Azul #89',
    estimatedArrivalMinutes: 15,
    distanceKm: 2.8,
    maxArrivalTime: '1:20 PM',
    createdAt: new Date().toISOString(),
    items: [
      {
        id: 'item-6',
        productName: 'Tacos de Surtida Especial (Orden de 5)',
        quantity: 2,
        unitPrice: 145.0,
        subtotal: 290.0,
      },
    ],
  },
];

let sessionExpiredHandler: (() => void) | null = null;

export function registerSessionExpiredHandler(cb: (() => void) | null): void {
  sessionExpiredHandler = cb;
}

const apiClient = createDriverApiClient({
  baseUrl: API_BASE_URL,
  getTokens: async () => {
    const { accessToken, refreshToken } = await getAuth();
    return { accessToken, refreshToken };
  },
  onTokensRefreshed: async (tokens) => {
    await updateAuthTokens(tokens);
  },
  onSessionExpired: async () => {
    await clearAuth();
    sessionExpiredHandler?.();
  },
});

export async function login(email: string, password: string): Promise<AuthResponse> {
  try {
    const res = await apiClient.fetchWithTimeout(`${API_BASE_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ email, password }),
    });

    if (res.ok) {
      return (await res.json()) as AuthResponse;
    }

    const errData = await res.json().catch(() => ({}));
    throw new ApiError(res.status, errData.message || 'Credenciales inválidas en el servidor');
  } catch (err: unknown) {
    // Never bypass real HTTP auth rejections (401/403/400)
    if (err instanceof ApiError) {
      throw err;
    }

    // Only allow offline demo login when demo mode is explicitly enabled
    const normalizedEmail = email.toLowerCase();
    if (
      IS_DEMO_MODE &&
      (normalizedEmail.includes('driver') ||
        normalizedEmail.includes('repartidor') ||
        normalizedEmail.includes('bautista') ||
        normalizedEmail === 'admin@bautistago.com')
    ) {
      console.warn('[api] Backend unreachable in demo mode, using local driver profile');
      return {
        user: {
          id: 'driver-04',
          name: 'Pablito Bautista',
          email,
          role: 'DELIVERY_DRIVER',
          phone: '4151234567',
          vehiclePlate: 'BTO-44',
          vehicleModel: 'Vespa Primavera 150',
        },
        accessToken: 'demo_jwt_driver_token_' + Date.now(),
        refreshToken: 'demo_refresh_token_' + Date.now(),
      };
    }

    throw new Error('No se pudo conectar con el servidor de BautistaGo. Verifica tu conexión.');
  }
}

export async function fetchReadyOrders(): Promise<Order[]> {
  try {
    const res = await apiClient.authorizedFetch('/orders/status/READY_FOR_PICKUP', {
      method: 'GET',
    });

    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data)) {
        return data.map((d: Record<string, any>) => normalizeCashOrder(d));
      }
    }
  } catch (err) {
    console.warn('[api] fetchReadyOrders failed:', err);
  }

  return IS_DEMO_MODE ? MOCK_ORDERS : [];
}

export async function fetchOrderById(orderId: string): Promise<Order | null> {
  try {
    const res = await apiClient.authorizedFetch(`/orders/${encodeURIComponent(orderId)}`, {
      method: 'GET',
    });
    if (res.ok) {
      const data = await res.json();
      if (data?.id) return normalizeCashOrder(data);
    }
  } catch (err) {
    console.warn('[api] fetchOrderById failed:', err);
  }

  if (IS_DEMO_MODE) {
    return MOCK_ORDERS.find((o) => o.id === orderId) || null;
  }
  return null;
}

export async function updateOrderStatus(
  orderId: string,
  status: OrderStatus,
  extra?: { receivedCash?: number; notes?: string }
): Promise<MutationResult> {
  try {
    const res = await apiClient.authorizedFetch(`/orders/${encodeURIComponent(orderId)}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status, paymentMethod: 'CASH', ...extra }),
    });
    if (res.ok) {
      return { ok: true };
    }
    const errData = await res.json().catch(() => ({}));
    return {
      ok: false,
      error: errData.message || `Error del servidor (${res.status})`,
    };
  } catch (err: unknown) {
    console.warn('[api] updateOrderStatus network error:', err);
    if (IS_DEMO_MODE) {
      return { ok: true, offline: true };
    }
    return {
      ok: false,
      offline: true,
      error: 'Sin conexión con el servidor. Intenta nuevamente.',
    };
  }
}

export async function cancelFailedOrder(
  orderId: string,
  reason: string,
  notes?: string
): Promise<MutationResult> {
  try {
    const res = await apiClient.authorizedFetch(`/orders/${encodeURIComponent(orderId)}/cancel`, {
      method: 'POST',
      body: JSON.stringify({ reason, notes }),
    });
    if (res.ok) {
      return { ok: true };
    }
    const errData = await res.json().catch(() => ({}));
    return {
      ok: false,
      error: errData.message || `Error del servidor (${res.status})`,
    };
  } catch (err: unknown) {
    console.warn('[api] cancelFailedOrder network error:', err);
    if (IS_DEMO_MODE) {
      return { ok: true, offline: true };
    }
    return {
      ok: false,
      offline: true,
      error: 'Sin conexión con el servidor. Intenta nuevamente.',
    };
  }
}

export async function updateMyAvailability(isAvailable: boolean): Promise<MutationResult> {
  try {
    const res = await apiClient.authorizedFetch('/drivers/me/availability', {
      method: 'PATCH',
      body: JSON.stringify({ isAvailable }),
    });
    if (res.ok) {
      return { ok: true };
    }
    const errData = await res.json().catch(() => ({}));
    return {
      ok: false,
      error: errData.message || `Error del servidor (${res.status})`,
    };
  } catch (err: unknown) {
    console.warn('[api] updateMyAvailability network error:', err);
    if (IS_DEMO_MODE) {
      return { ok: true, offline: true };
    }
    return {
      ok: false,
      offline: true,
      error: 'Sin conexión con el servidor. Intenta nuevamente.',
    };
  }
}
