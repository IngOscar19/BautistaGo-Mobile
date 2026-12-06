import * as Location from 'expo-location';
import * as TaskManager from 'expo-task-manager';
import { getActiveOrderId } from './authStorage';
import { enqueueTelemetry } from './outboxQueue';

export const LOCATION_TASK_NAME = 'BAUTISTAGO_DRIVER_LOCATION_TASK';

type LocationData = {
  locations: Location.LocationObject[];
};

export interface LiveLocationUpdate {
  lat: number;
  lng: number;
  accuracy: number;
  speed: number;
  heading: number;
  timestamp: number;
}

let externalTelemetryListener: ((coords: LiveLocationUpdate) => void) | null = null;

export function setLiveLocationListener(
  cb: ((coords: LiveLocationUpdate) => void) | null
): void {
  externalTelemetryListener = cb;
}

// Define the background task outside React components
TaskManager.defineTask(LOCATION_TASK_NAME, async ({ data, error }) => {
  if (error) {
    console.warn('[locationTask] Background location error:', error);
    return;
  }

  if (!data) return;

  const { locations } = data as LocationData;
  if (!locations || locations.length === 0) return;

  const activeOrderId = await getActiveOrderId();
  if (!activeOrderId) return;

  for (const loc of locations) {
    const coords: LiveLocationUpdate = {
      lat: loc.coords.latitude,
      lng: loc.coords.longitude,
      accuracy: loc.coords.accuracy ?? 0,
      speed: loc.coords.speed ? Math.max(0, loc.coords.speed * 3.6) : 0, // km/h
      heading: loc.coords.heading ?? 0,
      timestamp: loc.timestamp || Date.now(),
    };

    // Single source of truth: persist in SQLite outbox first
    await enqueueTelemetry({
      orderId: activeOrderId,
      ...coords,
    });

    // Notify foreground screen so it updates map UI and flushes outbox (no duplicate emit)
    if (externalTelemetryListener) {
      externalTelemetryListener(coords);
    }
  }
});

export async function hasLocationPermissions(): Promise<{
  foreground: boolean;
  background: boolean;
}> {
  try {
    const fg = await Location.getForegroundPermissionsAsync();
    if (fg.status !== 'granted') {
      return { foreground: false, background: false };
    }
    const bg = await Location.getBackgroundPermissionsAsync();
    return {
      foreground: true,
      background: bg.status === 'granted',
    };
  } catch (err) {
    console.warn('[locationTask] Check permissions error:', err);
    return { foreground: false, background: false };
  }
}

export async function requestLocationPermissions(): Promise<{
  foreground: boolean;
  background: boolean;
}> {
  try {
    const { status: fgStatus } = await Location.requestForegroundPermissionsAsync();
    if (fgStatus !== 'granted') {
      return { foreground: false, background: false };
    }

    const { status: bgStatus } = await Location.requestBackgroundPermissionsAsync();
    return {
      foreground: true,
      background: bgStatus === 'granted',
    };
  } catch (err) {
    console.warn('[locationTask] Permissions error:', err);
    return { foreground: false, background: false };
  }
}

export async function startBackgroundLocationTracking(orderId: string): Promise<boolean> {
  try {
    const perms = await requestLocationPermissions();
    if (!perms.foreground || !perms.background) {
      console.warn('[locationTask] Missing required location permissions:', perms);
      return false;
    }

    const hasStarted = await Location.hasStartedLocationUpdatesAsync(LOCATION_TASK_NAME);
    if (!hasStarted) {
      await Location.startLocationUpdatesAsync(LOCATION_TASK_NAME, {
        accuracy: Location.Accuracy.High,
        timeInterval: 3000,
        distanceInterval: 5,
        foregroundService: {
          notificationTitle: 'BautistaGo Repartidor Activo',
          notificationBody: `Transmitiendo ruta en tiempo real (${orderId})`,
          notificationColor: '#005dac',
        },
        showsBackgroundLocationIndicator: true,
        pausesUpdatesAutomatically: false,
      });
    }
    return true;
  } catch (err) {
    console.warn('[locationTask] startLocationUpdates error:', err);
    return false;
  }
}

export async function stopBackgroundLocationTracking(): Promise<void> {
  try {
    const hasStarted = await Location.hasStartedLocationUpdatesAsync(LOCATION_TASK_NAME);
    if (hasStarted) {
      await Location.stopLocationUpdatesAsync(LOCATION_TASK_NAME);
    }
  } catch (err) {
    console.warn('[locationTask] stopLocationUpdates error:', err);
  }
}
