import test from 'node:test';
import assert from 'node:assert/strict';
import { marketingOrigin, isPrivateIPv4 } from './marketing/origin.mjs';
import { validRect, suitableComponent, mediaExtension, mediaSizeHint, safePixelDimensions } from './marketing/components.mjs';

test('LAN recognition is restricted to private RFC1918 IPv4 ranges', () => {
  for (const host of ['10.0.0.5', '172.16.0.1', '172.31.255.254', '192.168.1.20']) {
    assert.equal(isPrivateIPv4(host), true);
  }
  for (const host of ['172.15.0.1', '172.32.0.1', '192.169.0.1', '169.254.169.254', '100.64.0.1', '8.8.8.8', '10.1.2.999', '10.1.2.3.evil.test']) {
    assert.equal(isPrivateIPv4(host), false);
  }
});

test('LAN targets require explicit opt-in and never authorize public or credential-bearing URLs', () => {
  const env = { MARKETING_BASE_URL: 'http://192.168.1.20:3000' };
  assert.throws(() => marketingOrigin(env), /dev origin/);
  const allowed = { ...env, MARKETING_ALLOW_PRIVATE_LAN: '1' };
  assert.equal(marketingOrigin(allowed), env.MARKETING_BASE_URL);
  for (const url of ['https://martsplaza.com', 'http://8.8.8.8', 'http://169.254.169.254',
    'http://user:secret@192.168.1.20:3000', 'http://192.168.1.20:3000/login']) {
    assert.throws(() => marketingOrigin({ ...allowed, MARKETING_BASE_URL: url }), /dev origin/);
  }
});

test('dev and loopback remain available without the LAN opt-in', () => {
  for (const origin of ['https://dev.martsplaza.com', 'http://localhost:3000', 'http://127.0.0.1:3011', 'http://[::1]:3000']) {
    assert.equal(marketingOrigin({ MARKETING_BASE_URL: origin }), origin);
  }
});

test('component bounds must be finite and fully within the viewport', () => {
  const viewport = { width: 390, height: 844 };
  const rect = { x: 10, y: 100, width: 300, height: 50 };
  assert.equal(validRect(rect, viewport), true);
  for (const change of [{ x: -1 }, { y: -1 }, { width: 400 }, { height: 900 }, { width: 0 }, { x: NaN }]) {
    assert.equal(validRect({ ...rect, ...change }, viewport), false);
  }
});

test('component eligibility rejects occluded, clipped and incomplete targets', () => {
  const state = {
    visible: true, clipped: false, obscured: 0, broken: 0,
    rect: { x: 10, y: 10, width: 80, height: 50 },
    viewport: { width: 390, height: 844 },
  };
  assert.equal(suitableComponent(state), true);
  for (const change of [{ visible: false }, { clipped: true }, { obscured: 1 }, { broken: 1 }]) {
    assert.equal(suitableComponent({ ...state, ...change }), false);
  }
});

test('media exports accept only bounded known raster response types', () => {
  assert.equal(mediaExtension('image/webp', 512), 'webp');
  assert.equal(mediaExtension('image/jpeg; charset=binary', 512), 'jpg');
  for (const type of ['image/svg+xml', 'text/html', 'application/octet-stream', undefined]) {
    assert.equal(mediaExtension(type, 512), null);
  }
  for (const length of [0, -1, NaN, Infinity, 8 * 1024 * 1024 + 1]) {
    assert.equal(mediaExtension('image/png', length), null);
  }
});

test('missing Content-Length uses a positive resource timing size only', () => {
  assert.equal(mediaSizeHint('512', 1024), 512);
  assert.equal(mediaSizeHint(undefined, 1024), 1024);
  for (const size of [0, -1, Infinity, NaN, 1.5]) assert.ok(Number.isNaN(mediaSizeHint(undefined, size)));
  assert.ok(Number.isNaN(mediaSizeHint('invalid', 1024)));
  assert.equal(mediaExtension('image/png', mediaSizeHint(undefined, 8 * 1024 * 1024 + 1)), null);
});

test('decoded image fallback requires bounded positive pixel dimensions', () => {
  assert.equal(safePixelDimensions(712, 620), true);
  assert.equal(safePixelDimensions(2000, 2000), true);
  for (const [w, h] of [[0, 100], [4097, 1], [4096, 4096], [NaN, 100], [100, 1.5]]) {
    assert.equal(safePixelDimensions(w, h), false);
  }
});
