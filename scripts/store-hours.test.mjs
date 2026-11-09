import test from 'node:test';
import assert from 'node:assert/strict';
import { physicalHoursStatus as status } from '../lib/store-hours.ts';
const hours = { mon: ['09:00', '18:00'], tue: null };
test('physical hours use the store timezone and exact opening/closing boundaries', () => {
  for (const [at, expected] of [
    ['2026-11-09T07:59:00Z', 'closed'],
    ['2026-11-09T08:00:00Z', 'open'],
    ['2026-11-09T16:59:59Z', 'open'],
    ['2026-11-09T17:00:00Z', 'closed'],
    ['2026-11-09T23:00:00Z', 'closed'],
  ])
    assert.equal(status(hours, 'Africa/Lagos', new Date(at)), expected);
});
test('missing or malformed hours and timezone never claim open or closed', () => {
  const at = new Date('2026-11-09T09:00:00Z');
  for (const h of [undefined, {}, { mon: ['bad', '18:00'] }, { mon: ['18:00', '09:00'] }])
    assert.equal(status(h, 'Africa/Lagos', at), 'unknown');
  assert.equal(status(hours, 'not/a-zone', at), 'unknown');
  assert.equal(status(hours, 'Africa/Lagos', new Date('invalid')), 'unknown');
});
