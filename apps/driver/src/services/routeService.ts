import {
  LatLng,
  RouteResult,
  fetchStreetRoute as sharedFetchStreetRoute,
} from '@bautistago/geo';
import { ROUTING_BASE_URL } from '../config/constants';

export {
  haversineDistanceMeters,
  calculateBearing,
  calculatePolylineDistanceMeters,
  resampleRoute,
} from '@bautistago/geo';
export type { LatLng, RouteResult } from '@bautistago/geo';

export async function fetchStreetRoute(
  origin: LatLng,
  destination: LatLng,
  stepMeters = 25
): Promise<RouteResult> {
  return sharedFetchStreetRoute(origin, destination, {
    stepMeters,
    routingBaseUrl: ROUTING_BASE_URL,
  });
}
