import { test } from 'node:test';
import assert from 'node:assert/strict';
import { conversationReturn } from '../lib/conversation-return.ts';
const id = '11111111-1111-4111-8111-111111111111';
test('conversation return paths retain only scoped local navigation', () => {
  for (const path of [
    '/messages',
    `/messages?conversation_id=${id}`,
    `/messages?store_id=${id}&negotiation_id=${id}`,
  ])
    assert.equal(conversationReturn(path), path);
});
test('return hints cannot become external redirects or arbitrary routes', () => {
  for (const path of [
    null,
    'https://evil.example',
    '//evil.example/messages',
    '/messages/../seller',
    '/messages?next=https://evil.example',
    `/messages?conversation_id=${id}&conversation_id=${id}`,
    '/messages#private',
    '/messages?store_id=not-a-store',
    '/api/v1/auth/session',
  ])
    assert.equal(conversationReturn(path), null);
});
