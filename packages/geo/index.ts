export interface Coordinates {
  latitude: number;
  longitude: number;
}

export type LatLng = Coordinates;

export interface RouteResult {
  points: LatLng[];
  distanceMeters: number;
  durationSeconds: number;
  source: 'osrm' | 'interpolated';
}

export interface FetchStreetRouteOptions {
  stepMeters?: number;
  routingBaseUrl?: string;
  timeoutMs?: number;
}

const EARTH_RADIUS_M = 6371000;
const DEFAULT_OSRM_BASE_URL = 'https://router.project-osrm.org/route/v1/driving';

function toRad(degrees: number): number {
  return (degrees * Math.PI) / 180;
}

function toDeg(rad: number): number {
  return (rad * 180) / Math.PI;
}

/**
 * Calcula la distancia en kilómetros entre dos coordenadas usando la fórmula de Haversine.
 */
export function calculateDistanceKm(coord1: Coordinates, coord2: Coordinates): number {
  const R = 6371; // Radio de la Tierra en km
  const dLat = toRad(coord2.latitude - coord1.latitude);
  const dLon = toRad(coord2.longitude - coord1.longitude);
  const lat1 = toRad(coord1.latitude);
  const lat2 = toRad(coord2.latitude);

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.sin(dLon / 2) * Math.sin(dLon / 2) * Math.cos(lat1) * Math.cos(lat2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

/**
 * Estima tiempo de entrega en minutos para reparto en moto (asumiendo 30 km/h promedio en ciudad).
 */
export function estimateDeliveryMinutes(distanceKm: number, prepRemainingMin = 10): number {
  const travelMin = Math.round((distanceKm / 30) * 60);
  return Math.max(5, prepRemainingMin + travelMin);
}

export function haversineDistanceMeters(a: LatLng, b: LatLng): number {
  const dLat = toRad(b.latitude - a.latitude);
  const dLng = toRad(b.longitude - a.longitude);
  const lat1 = toRad(a.latitude);
  const lat2 = toRad(b.latitude);

  const sinLat = Math.sin(dLat / 2);
  const sinLng = Math.sin(dLng / 2);
  const h = sinLat * sinLat + Math.cos(lat1) * Math.cos(lat2) * sinLng * sinLng;
  return 2 * EARTH_RADIUS_M * Math.asin(Math.min(1, Math.sqrt(h)));
}

export function calculateBearing(from: LatLng, to: LatLng): number {
  const lat1 = toRad(from.latitude);
  const lat2 = toRad(to.latitude);
  const dLng = toRad(to.longitude - from.longitude);

  const y = Math.sin(dLng) * Math.cos(lat2);
  const x =
    Math.cos(lat1) * Math.sin(lat2) -
    Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLng);
  return (toDeg(Math.atan2(y, x)) + 360) % 360;
}

export function calculatePolylineDistanceMeters(points: LatLng[]): number {
  let total = 0;
  for (let i = 1; i < points.length; i++) {
    total += haversineDistanceMeters(points[i - 1], points[i]);
  }
  return total;
}

/**
 * Resamples a polyline into evenly spaced points so simulated movement
 * advances at a smooth, consistent pace.
 */
export function resampleRoute(points: LatLng[], stepMeters = 25): LatLng[] {
  if (points.length <= 1) return points;

  const safeStep = Math.max(1, stepMeters);
  const result: LatLng[] = [points[0]];

  for (let i = 1; i < points.length; i++) {
    const start = points[i - 1];
    const end = points[i];
    const segDist = haversineDistanceMeters(start, end);

    if (segDist <= safeStep) {
      result.push(end);
      continue;
    }

    const steps = Math.max(1, Math.round(segDist / safeStep));
    for (let s = 1; s <= steps; s++) {
      const t = s / steps;
      result.push({
        latitude: start.latitude + (end.latitude - start.latitude) * t,
        longitude: start.longitude + (end.longitude - start.longitude) * t,
      });
    }
  }
  return result;
}

/**
 * Fetches a street-following driving route from a configured OSRM-compatible endpoint.
 * Falls back to a straight-line interpolated route if offline or unreachable.
 */
export async function fetchStreetRoute(
  origin: LatLng,
  destination: LatLng,
  options: FetchStreetRouteOptions | number = {}
): Promise<RouteResult> {
  const opts: FetchStreetRouteOptions =
    typeof options === 'number' ? { stepMeters: options } : options;
  const stepMeters = opts.stepMeters ?? 25;
  const timeoutMs = opts.timeoutMs ?? 5000;
  const baseUrl = (opts.routingBaseUrl || DEFAULT_OSRM_BASE_URL).replace(/\/$/, '');

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const url =
      `${baseUrl}/` +
      `${origin.longitude},${origin.latitude};${destination.longitude},${destination.latitude}` +
      `?overview=full&geometries=geojson`;

    const res = await fetch(url, { signal: controller.signal });
    if (res.ok) {
      const data = await res.json();
      const route = data?.routes?.[0];
      const rawCoords: [number, number][] | undefined = route?.geometry?.coordinates;

      if (Array.isArray(rawCoords) && rawCoords.length >= 2) {
        const streetPoints: LatLng[] = rawCoords.map(([lng, lat]) => ({
          latitude: lat,
          longitude: lng,
        }));
        return {
          points: resampleRoute(streetPoints, stepMeters),
          distanceMeters:
            Number(route.distance) || calculatePolylineDistanceMeters(streetPoints),
          durationSeconds: Number(route.duration) || 300,
          source: 'osrm',
        };
      }
    }
  } catch (err) {
    console.warn('[geo] Routing service unavailable, using interpolated fallback:', err);
  } finally {
    clearTimeout(timeout);
  }

  const fallbackPoints = resampleRoute([origin, destination], stepMeters);
  const dist = haversineDistanceMeters(origin, destination);
  // Estimate ~30 km/h (~8.33 m/s) for scooter in town
  const durationSeconds = Math.max(60, Math.round(dist / 8.33));

  return {
    points: fallbackPoints,
    distanceMeters: dist,
    durationSeconds,
    source: 'interpolated',
  };
}
