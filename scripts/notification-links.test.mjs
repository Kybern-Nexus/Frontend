import { test } from 'node:test';
import assert from 'node:assert/strict';
import { notificationLink } from '../lib/notification-links.ts';
const id = '11111111-1111-4111-8111-111111111111';
test('known buyer, merchant and conversation links remain usable', () => {
  for (const path of [
    '/support',
    '/seller/payouts',
    `/orders/${id}`,
    `/seller/orders/${id}`,
    `/messages?conversation_id=${id}`,
  ]) {
    assert.equal(notificationLink(path), path);
  }
});
test('notification links cannot become external redirects, private APIs or arbitrary routes', () => {
  for (const path of [
    undefined,
    null,
    '',
    `//evil.example/orders/${id}`,
    `https://evil.example/orders/${id}`,
    `/orders/${id}?redirect=https://evil.example`,
    `/seller/orders/${id}#fragment`,
    '/api/v1/auth/session',
    '/orders/not-a-real-order',
    `/orders/${id}/../${id}`,
  ]) {
    assert.equal(notificationLink(path), null);
  }
});
