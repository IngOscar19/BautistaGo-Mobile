import test from 'node:test';
import assert from 'node:assert/strict';
import {
  haversineDistanceMeters,
  calculateBearing,
  resampleRoute,
} from './index.ts';

test('haversineDistanceMeters returns 0 for identical coordinates and positive distance otherwise', () => {
  const origin = { latitude: 20.9072, longitude: -100.7235 };
  const dest = { latitude: 20.9168, longitude: -100.742 };

  assert.equal(haversineDistanceMeters(origin, origin), 0);
  const dist = haversineDistanceMeters(origin, dest);
  assert.ok(dist > 2000 && dist < 2500, `Expected ~2.2km, got ${dist}`);
});

test('calculateBearing returns expected cardinal directions', () => {
  const start = { latitude: 20.0, longitude: -100.0 };
  const north = { latitude: 21.0, longitude: -100.0 };
  const east = { latitude: 20.0, longitude: -99.0 };

  assert.ok(Math.abs(calculateBearing(start, north) - 0) < 1);
  assert.ok(Math.abs(calculateBearing(start, east) - 90) < 1);
});

test('resampleRoute subdivides long segments evenly', () => {
  const start = { latitude: 20.9072, longitude: -100.7235 };
  const end = { latitude: 20.9092, longitude: -100.7235 };
  const resampled = resampleRoute([start, end], 50);

  assert.ok(resampled.length >= 4);
  assert.deepEqual(resampled[0], start);
  assert.deepEqual(resampled[resampled.length - 1], end);
});
