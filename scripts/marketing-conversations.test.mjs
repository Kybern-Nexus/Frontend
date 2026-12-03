import test from 'node:test';
import assert from 'node:assert/strict';
import { readConversationConfig, allowConversationRequest } from './marketing/conversations.mjs';

const env = {
  MARKETING_BASE_URL: 'https://dev.martsplaza.com',
  MARKETING_DEMO_DATA_CONFIRMED: '1',
  MARKETING_DEMO_ACCOUNTS_CONFIRMED: '1',
  MARKETING_CONVERSATION_ID: '11111111-1111-4111-8111-111111111111',
  MARKETING_NEGOTIATION_ID: '22222222-2222-4222-8222-222222222222',
  MARKETING_STORE_NAME: 'Demo store',
  MARKETING_DEMO_MESSAGE: 'Demo message',
  MARKETING_BUYER_EMAIL: 'buyer@example.test',
  MARKETING_BUYER_PASSWORD: 'demo buyer password',
  MARKETING_SELLER_EMAIL: 'seller@example.test',
  MARKETING_SELLER_PASSWORD: 'demo seller password',
};
const origin = env.MARKETING_BASE_URL;
const request = (path, method = 'GET', navigation = false) => ({
  url: origin + path, method, resourceType: 'fetch', navigation,
});

test('authenticated captures require two explicit demo confirmations', () => {
  for (const key of ['MARKETING_DEMO_DATA_CONFIRMED', 'MARKETING_DEMO_ACCOUNTS_CONFIRMED']) {
    assert.throws(() => readConversationConfig({ ...env, [key]: '0' }), /Confirm curated/);
  }
});

test('authenticated captures reject production, credentials in URLs, and invalid IDs', () => {
  for (const url of ['https://martsplaza.com', 'https://user:pass@dev.martsplaza.com', 'https://dev.martsplaza.com/login']) {
    assert.throws(() => readConversationConfig({ ...env, MARKETING_BASE_URL: url }), /dev origin/);
  }
  assert.throws(() => readConversationConfig({ ...env, MARKETING_NEGOTIATION_ID: 'invalid' }), /UUID/);
});

test('scene selection requires only the requested role credentials', () => {
  const result = readConversationConfig({ ...env, MARKETING_CONVERSATION_SCENES: 'mobile-buyer', MARKETING_SELLER_PASSWORD: '' });
  assert.deepEqual(result.scenes, ['mobile-buyer']);
  assert.equal(result.accounts.seller, undefined);
  assert.throws(() => readConversationConfig({ ...env, MARKETING_CONVERSATION_SCENES: 'mobile-buyer,mobile-buyer' }), /Invalid or duplicate/);
  assert.throws(() => readConversationConfig({ ...env, MARKETING_SELLER_EMAIL: env.MARKETING_BUYER_EMAIL }), /separate dedicated/);
  assert.equal(readConversationConfig(env).scenes.length, 4);
});

test('login is allowed only during authentication, on the exact same-origin endpoint', () => {
  assert.equal(allowConversationRequest(origin, request('/api/v1/auth/login', 'POST'), true), true);
  assert.equal(allowConversationRequest(origin, request('/api/v1/auth/login', 'POST')), false);
  for (const input of [
    request('/api/v1/auth/login?extra=1', 'POST'),
    request('/api/v1/auth/login/extra', 'POST'),
    request('/api/v1/auth/login', 'POST', true),
    { ...request('/api/v1/auth/login', 'POST'), url: 'https://example.test/api/v1/auth/login' },
  ]) assert.equal(allowConversationRequest(origin, input, true), false);
});

test('recorded and authentication contexts block commerce and conversation mutations', () => {
  for (const login of [true, false]) {
    for (const method of ['POST', 'PUT', 'PATCH', 'DELETE']) {
      for (const path of ['/api/v1/conversations', '/api/v1/conversations/123/messages', '/api/v1/conversations/offers/123/accept', '/api/v1/checkout']) {
        assert.equal(allowConversationRequest(origin, request(path, method), login), false);
      }
    }
    assert.equal(allowConversationRequest(origin, request('/api/v1/conversations/123'), login), true);
  }
});
