import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateCashSummary, normalizeCashOrder } from './index.ts';

test('calculateCashSummary computes exact, change, and underpaid amounts accurately', () => {
  const exact = calculateCashSummary(335, 335);
  assert.equal(exact.isExact, true);
  assert.equal(exact.isUnderpaid, false);
  assert.equal(exact.changeToGive, 0);
  assert.equal(exact.missingAmount, 0);

  const withChange = calculateCashSummary(335.5, 500);
  assert.equal(withChange.isExact, false);
  assert.equal(withChange.isUnderpaid, false);
  assert.equal(withChange.changeToGive, 164.5);
  assert.equal(withChange.missingAmount, 0);

  const underpaid = calculateCashSummary(335, 300);
  assert.equal(underpaid.isExact, false);
  assert.equal(underpaid.isUnderpaid, true);
  assert.equal(underpaid.changeToGive, 0);
  assert.equal(underpaid.missingAmount, 35);
});

test('normalizeCashOrder enforces cash-only payment method even if raw payload says CARD', () => {
  const normalized = normalizeCashOrder({
    id: 'order-1234',
    totalAmount: 290,
    paymentMethod: 'CARD',
    cashPaymentWith: 300,
  });

  assert.equal(normalized.paymentMethod, 'CASH');
  assert.equal(normalized.total, 290);
  assert.equal(normalized.cashPaymentWith, 300);
  assert.equal(normalized.changeRequired, 10);
  assert.equal(normalized.folio, '#BAU-1234');
});

test('normalizeCashOrder reads backend deliveryLat/deliveryLng and orderNumber fields', () => {
  const normalized = normalizeCashOrder({
    id: 'ord-99',
    orderNumber: 'BG-891879-6370',
    deliveryAddress: 'Escuadron 201, Carretera San Miguel de Allende - Dr. Mora',
    deliveryLat: 20.9285,
    deliveryLng: -100.7112,
    notes: 'Tocar timbre blanco',
    totalAmount: 350,
  });

  assert.equal(normalized.folio, '#BG-891879-6370');
  assert.equal(normalized.deliveryLatitude, 20.9285);
  assert.equal(normalized.deliveryLongitude, -100.7112);
  assert.equal(normalized.deliveryNotes, 'Tocar timbre blanco');
});
