import test from 'node:test';
import assert from 'node:assert/strict';
import { readBackendSession } from '../lib/session-transport.ts';

const target = new URL('https://backend.example/api/v1/auth/session');
const cookie = 'mp_dev_access=synthetic-session';
const marker = 'synthetic-private-response-or-setting';

test('SSR session fetch bypasses cache, refuses redirects and returns only user data', async () => {
  const result = await readBackendSession(target, cookie, async (url, options) => {
    assert.equal(url, target);
    assert.equal(options.cache, 'no-store');
    assert.equal(options.redirect, 'manual');
    assert.equal(new Headers(options.headers).get('cookie'), cookie);
    assert.ok(options.signal instanceof AbortSignal);
    return Response.json({ user_data: { role: 'MERCHANT' }, internal_extra: marker });
  });
  assert.deepEqual(result, { role: 'MERCHANT' });
});

test('unauthorized SSR session returns no user or response excerpt', async () => {
  assert.equal(
    await readBackendSession(target, cookie, async () => new Response(marker, { status: 401 })),
    null
  );
});

for (const [name, respond] of [
  ['unavailable backend', async () => new Response(marker, { status: 503 })],
  ['unexpected redirect', async () => new Response(marker, { status: 302 })],
  ['malformed private response', async () => new Response(marker, { status: 200 })],
  [
    'transport error',
    async () => {
      throw new Error(marker);
    },
  ],
]) {
  test('SSR session safely rejects ' + name, async () => {
    await assert.rejects(readBackendSession(target, cookie, respond), (error) => {
      assert.equal(error.message, 'Session service unavailable');
      assert.equal(error.cause, undefined);
      assert.equal(String(error).includes(marker), false);
      return true;
    });
  });
}
