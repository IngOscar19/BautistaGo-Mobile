import { Platform } from 'react-native';

// Local testing fallback:
// Android Emulator uses 10.0.2.2, iOS Simulator uses localhost
const LOCAL_HOST = Platform.OS === 'android' ? '10.0.2.2' : 'localhost';

export const API_BASE_URL =
  process.env.EXPO_PUBLIC_API_URL?.replace(/\/$/, '') || `http://${LOCAL_HOST}:4000/api`;

export const WS_BASE_URL =
  process.env.EXPO_PUBLIC_WS_URL?.replace(/\/$/, '') || `http://${LOCAL_HOST}:4000`;

export const ROUTING_BASE_URL =
  process.env.EXPO_PUBLIC_ROUTING_URL?.replace(/\/$/, '') ||
  'https://router.project-osrm.org/route/v1/driving';

/**
 * Demo/offline fallback is strictly disabled in production unless explicitly
 * opted in via EXPO_PUBLIC_DEMO_MODE=true.
 */
export const IS_DEMO_MODE =
  process.env.EXPO_PUBLIC_DEMO_MODE === 'true' ||
  (typeof __DEV__ !== 'undefined' && __DEV__ && process.env.EXPO_PUBLIC_DEMO_MODE !== 'false');

export const SUPPORT_PHONE = process.env.EXPO_PUBLIC_SUPPORT_PHONE || '4151520000';

// Local base fijo: Carnitas Bautista
// 1o. de Mayo 68, Ignacio Ramírez, 37748 San Miguel de Allende, Gto.
export const STORE_ORIGIN = {
  name: 'Carnitas Bautista • Local Base',
  shortName: 'Local Base',
  address: '1o. de Mayo 68, Ignacio Ramírez, 37748 San Miguel de Allende, Gto.',
  latitude: 20.9072,
  longitude: -100.7235,
};

export const SMA_LOCATION = {
  latitude: STORE_ORIGIN.latitude,
  longitude: STORE_ORIGIN.longitude,
  latitudeDelta: 0.025,
  longitudeDelta: 0.025,
};

export const MAX_CASH_LIMIT = 3000;
export const GPS_INTERVAL_MS = 4000;
export const MIN_WAIT_MINUTES_FAIL = 5;
export const DAILY_DELIVERY_GOAL = 20;
