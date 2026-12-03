import test from 'node:test';
import assert from 'node:assert/strict';
import { readSellerConfig, verifySellerIdentity, sellerSceneRoute } from './marketing/seller.mjs';

const id = '11111111-1111-4111-8111-111111111111';
const env = {
  MARKETING_BASE_URL: 'https://dev.martsplaza.com',
  MARKETING_DEMO_DATA_CONFIRMED: '1',
  MARKETING_DEMO_ACCOUNTS_CONFIRMED: '1',
  MARKETING_SELLER_EMAIL: 'merchant@example.test',
  MARKETING_SELLER_PASSWORD: 'synthetic password',
  MARKETING_STORE_NAME: 'Demo store',
  MARKETING_SELLER_PRODUCT_ID: id,
  MARKETING_SELLER_PRODUCT_NAME: 'Demo product',
};

test('seller capture requires both demo confirmations', () => {
  for (const key of ['MARKETING_DEMO_DATA_CONFIRMED', 'MARKETING_DEMO_ACCOUNTS_CONFIRMED']) {
    assert.throws(() => readSellerConfig({ ...env, [key]: '0' }), /Confirm curated/);
  }
});

test('seller capture rejects production origins and invalid product IDs', () => {
  for (const url of ['https://martsplaza.com', 'https://dev.martsplaza.com/inventory',
    'https://user:pass@dev.martsplaza.com', 'https://dev.martsplaza.com.evil.test']) {
    assert.throws(() => readSellerConfig({ ...env, MARKETING_BASE_URL: url }), /dev origin/);
  }
  assert.throws(() => readSellerConfig({ ...env, MARKETING_SELLER_PRODUCT_ID: '../seller' }), /UUID/);
  assert.equal(readSellerConfig({ ...env, MARKETING_BASE_URL: 'http://127.0.0.1:3011' }).origin, 'http://127.0.0.1:3011');
});

test('seller captures have six default scenes and support validated subsets', () => {
  assert.equal(readSellerConfig(env).scenes.length, 6);
  const config = readSellerConfig({ ...env, MARKETING_SELLER_SCENES: 'mobile-inventory,desktop-editor', MARKETING_VIDEO: '0' });
  assert.deepEqual(config.scenes, ['mobile-inventory', 'desktop-editor']);
  assert.equal(config.video, false);
  for (const selected of ['unknown', 'mobile-editor,mobile-editor', '']) {
    assert.throws(() => readSellerConfig({ ...env, MARKETING_SELLER_SCENES: selected }), /Invalid or duplicate/);
  }
});

test('seller identity must match the authenticated store and product', () => {
  const config = readSellerConfig(env);
  const store = { data: { store_name: 'Demo store' } };
  const product = { id, name: 'Demo product' };
  assert.equal(verifySellerIdentity(store, product, config), true);
  assert.equal(verifySellerIdentity({ data: { store_name: 'Different store' } }, product, config), false);
  assert.equal(verifySellerIdentity(store, { ...product, id: 'different' }, config), false);
  assert.equal(verifySellerIdentity(store, { ...product, name: 'Different product' }, config), false);
  assert.equal(verifySellerIdentity(null, null, config), false);
});

test('seller routes are fixed and editor IDs cannot introduce arbitrary routes', () => {
  assert.equal(sellerSceneRoute('dashboard', id), '/seller');
  assert.equal(sellerSceneRoute('inventory', id), '/inventory');
  assert.equal(sellerSceneRoute('editor', id), '/add-product?id=' + id);
  assert.throws(() => sellerSceneRoute('editor', '../login'), /Invalid seller scene/);
  assert.throws(() => sellerSceneRoute('checkout', id), /Invalid seller scene/);
});
