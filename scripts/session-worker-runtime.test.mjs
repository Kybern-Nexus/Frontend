import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { Miniflare } from 'miniflare';
import ts from 'typescript';

test('SSR sessions work in Cloudflare and never follow credential-bearing redirects', async () => {
  const source = await readFile(new URL('../lib/session-transport.ts', import.meta.url), 'utf8');
  const compiled = ts.transpileModule(source, {
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext },
  }).outputText;
  const worker = (name, contents, dev = {}) => ({
    config: {
      name,
      compatibilityDate: '2026-11-24',
      manifest: { mainModule: 'index.js', modules: { 'index.js': { type: 'esm', contents } } },
    },
    dev: { unsafeRegisterWorker: false, ...dev },
  });
  const runtime = new Miniflare({
    workers: [
      worker(
        'session-reader',
        compiled +
          `
export default { async fetch(request) {
  try {
    const status = new URL(request.url).searchParams.get('status');
    const user = await readBackendSession(new URL('https://backend.example/api/v1/auth/session?status=' + status), 'mp_dev_access=synthetic-session');
    return Response.json({user});
  } catch (error) {
    return Response.json({error:error.message}, {status:503});
  }
}};`,
        { outboundService: { type: 'worker', worker: 'session-upstream' } }
      ),
      worker(
        'session-upstream',
        `
export default { async fetch(request) {
  const url = new URL(request.url);
  if (url.hostname !== 'backend.example') return Response.json({user_data:{role:'REDIRECT_TARGET'}});
  if (request.headers.get('cookie') !== 'mp_dev_access=synthetic-session') return new Response(null, {status:400});
  const status = Number(url.searchParams.get('status'));
  if (status === 302) return new Response(null, {status,headers:{location:'https://other.example/session'}});
  return Response.json({user_data:{role:'MERCHANT'}}, {status});
}};`
      ),
    ],
  });
  try {
    const signedIn = await runtime.dispatchFetch('http://localhost/?status=200');
    assert.equal(signedIn.status, 200);
    assert.deepEqual(await signedIn.json(), { user: { role: 'MERCHANT' } });
    const expired = await runtime.dispatchFetch('http://localhost/?status=401');
    assert.equal(expired.status, 200);
    assert.deepEqual(await expired.json(), { user: null });
    const redirected = await runtime.dispatchFetch('http://localhost/?status=302');
    assert.equal(redirected.status, 503);
    assert.deepEqual(await redirected.json(), { error: 'Session service unavailable' });
  } finally {
    await runtime.dispose();
  }
});
