import test from 'node:test';
import assert from 'node:assert/strict';
import { readConfig, allowRequest, selectScenes, mediaDecision, imageErrorDetails } from './marketing/capture.mjs';

const env = {
  MARKETING_DEMO_DATA_CONFIRMED: '1',
  MARKETING_BASE_URL: 'https://dev.martsplaza.com',
  MARKETING_STORE_ID: '44444444-4444-4444-8444-444444444444',
  MARKETING_PRODUCT_ID: '11111111-1111-4111-8111-111111111111',
  MARKETING_STORE_NAME: 'Demo store',
  MARKETING_PRODUCT_NAME: 'Demo product',
};

test('capture requires explicit confirmation of curated demo data', () => {
  assert.throws(() => readConfig({ ...env, MARKETING_DEMO_DATA_CONFIRMED: '0' }), /curated/);
});

test('capture accepts dev and loopback origins only', () => {
  assert.equal(readConfig(env).origin, 'https://dev.martsplaza.com');
  assert.equal(readConfig({ ...env, MARKETING_BASE_URL: 'http://127.0.0.1:3011' }).origin, 'http://127.0.0.1:3011');
  for (const origin of [
    'https://martsplaza.com',
    'https://waitlist.martsplaza.com',
    'https://dev.martsplaza.com.evil.test',
    'https://dev.martsplaza.com/login',
    'https://dev.martsplaza.com/?token=example',
    'https://user:pass@dev.martsplaza.com',
  ]) {
    assert.throws(() => readConfig({ ...env, MARKETING_BASE_URL: origin }), /dev origin/);
  }
});

test('capture requires explicit, valid demo identities', () => {
  assert.throws(() => readConfig({ ...env, MARKETING_STORE_ID: '' }), /Missing/);
  assert.throws(() => readConfig({ ...env, MARKETING_PRODUCT_ID: '../login' }), /UUID/);
  assert.throws(() => readConfig({ ...env, MARKETING_PRODUCT_NAME: '' }), /Missing/);
  assert.equal(readConfig({ ...env, MARKETING_VIDEO: '0' }).video, false);
});

test('browser policy denies writes even to the approved dev origin', () => {
  const origin = env.MARKETING_BASE_URL;
  for (const method of ['POST', 'PUT', 'PATCH', 'DELETE']) {
    assert.equal(allowRequest(origin, { url: origin + '/api/v1/commerce/cart/items', method, resourceType: 'fetch', navigation: false }), false);
  }
  assert.equal(allowRequest(origin, { url: origin + '/api/v1/discovery/products', method: 'GET', resourceType: 'fetch', navigation: false }), true);
});

test('browser policy allows public HTTPS media but denies external API and navigation', () => {
  const origin = env.MARKETING_BASE_URL;
  const request = { url: 'https://media.example.test/product.webp', method: 'GET', resourceType: 'image', navigation: false };
  assert.equal(allowRequest(origin, request), true);
  assert.equal(allowRequest(origin, { ...request, resourceType: 'fetch' }), false);
  assert.equal(allowRequest(origin, { ...request, navigation: true }), false);
  assert.equal(allowRequest(origin, { ...request, url: 'http://media.example.test/product.webp' }), false);
});

test('scene selection supports targeted retries and rejects invalid or duplicate names', () => {
  assert.equal(selectScenes(undefined).length, 6);
  assert.deepEqual(selectScenes('mobile-store, desktop-product'), ['mobile-store', 'desktop-product']);
  for (const selection of ['', 'mobile-store,', 'mobile-store,mobile-store', 'invalid']) {
    assert.throws(() => selectScenes(selection), /MARKETING_SCENES/);
  }
});

test('media checks distinguish incidental placeholders from selected product failures', () => {
  assert.equal(mediaDecision('feed', 1), 'warn');
  assert.equal(mediaDecision('store', 0, { broken: 1 }), 'warn');
  assert.equal(mediaDecision('product', 0, { pending: 1 }), 'fail');
  assert.equal(mediaDecision('selected-card', 1), 'fail');
  assert.equal(mediaDecision('selected-card', 0, { broken: 1 }), 'fail');
  assert.equal(mediaDecision('product', 0, { broken: 0, pending: 0 }), 'ok');
});

test('image HTTP diagnostics omit credentials, query strings and fragments', () => {
  assert.deepEqual(
    imageErrorDetails('https://user:pass@media.example.test/product.webp?token=private#secret', 404),
    { status: 404, resource: 'https://media.example.test/product.webp' }
  );
});
