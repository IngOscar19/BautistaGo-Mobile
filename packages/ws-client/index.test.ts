import test from 'node:test';
import assert from 'node:assert/strict';
import { emitTelemetryBatchWithAck } from './index.ts';

test('emitTelemetryBatchWithAck succeeds when server acknowledges points', async () => {
  let emitted = 0;
  const mockSocket = {
    connected: true,
    emit: (_event: string, _payload: unknown, ack?: (res?: unknown) => void) => {
      emitted += 1;
      ack?.({ ok: true });
    },
  };

  const ok = await emitTelemetryBatchWithAck(mockSocket, [
    { orderId: 'o1', lat: 20.9, lng: -100.7, accuracy: 5, speed: 30, heading: 90, timestamp: 1 },
    { orderId: 'o1', lat: 20.91, lng: -100.71, accuracy: 5, speed: 32, heading: 95, timestamp: 2 },
  ]);

  assert.equal(ok, true);
  assert.equal(emitted, 2);
});

test('emitTelemetryBatchWithAck returns false on disconnected socket or NACK', async () => {
  const disconnected = await emitTelemetryBatchWithAck(
    { connected: false, emit: () => {} },
    [{ orderId: 'o1', lat: 20.9, lng: -100.7, accuracy: 5, speed: 30, heading: 90, timestamp: 1 }]
  );
  assert.equal(disconnected, false);

  const nacked = await emitTelemetryBatchWithAck(
    {
      connected: true,
      emit: (_event, _payload, ack) => ack?.(false),
    },
    [{ orderId: 'o1', lat: 20.9, lng: -100.7, accuracy: 5, speed: 30, heading: 90, timestamp: 1 }]
  );
  assert.equal(nacked, false);
});
