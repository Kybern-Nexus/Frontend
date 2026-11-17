import { NextRequest } from 'next/server';
import { backendURL, credentialNames } from '@/lib/server/backend';
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
type Context = { params: Promise<{ path: string[] }> };
async function proxy(request: NextRequest, context: Context) {
  const { path } = await context.params;
  const publicImage =
    request.method === 'GET' &&
    /^media\/public\/[0-9a-f-]{36}\/(320|768|1600)\.webp$/.test(path.join('/'));
  const headers = new Headers();
  for (const name of ['content-type', 'accept', 'origin', 'x-csrf-token']) {
    const value = request.headers.get(name);
    if (value) headers.set(name, value);
  }
  const cookie = request.cookies
    .getAll()
    .filter((value) => credentialNames.has(value.name))
    .map((value) => `${value.name}=${value.value}`)
    .join('; ');
  if (cookie && !publicImage) headers.set('cookie', cookie);
  const referrer = request.headers.get('referer');
  if (referrer) {
    try {
      headers.set('referer', new URL(referrer).origin + '/');
    } catch {
      /* untrusted referrer */
    }
  }
  try {
    const target = backendURL(
      '/api/v1/' + path.map(encodeURIComponent).join('/') + request.nextUrl.search
    );
    const isAuthExchange = path.includes('oauth') || path.includes('google');
    const init = {
      method: request.method,
      headers,
      cache: 'no-store' as const,
      redirect: 'manual' as const,
      signal: AbortSignal.any([
        request.signal,
        AbortSignal.timeout(isAuthExchange ? 45000 : 30000),
      ]),
      body: ['GET', 'HEAD'].includes(request.method) ? undefined : request.body,
      duplex: 'half',
    };
    const upstream = await fetch(target, init);
    const outgoing = new Headers({
      'Cache-Control': 'no-store, private',
      Vary: 'Cookie, Origin',
      'Referrer-Policy': 'no-referrer',
    });
    for (const name of [
      'content-type',
      'content-disposition',
      'content-security-policy',
      'x-content-type-options',
      'location',
      'x-request-id',
      'retry-after',
      'x-auth-error',
    ]) {
      const value = upstream.headers.get(name);
      if (value) outgoing.set(name, value);
    }
    if (
      publicImage &&
      upstream.ok &&
      upstream.headers.get('content-type') === 'image/webp' &&
      /^public, max-age=\d+$/.test(upstream.headers.get('cache-control') ?? '')
    ) {
      outgoing.set('Cache-Control', upstream.headers.get('cache-control')!);
      outgoing.delete('Vary');
      outgoing.set('X-Content-Type-Options', 'nosniff');
    } else {
      for (const value of upstream.headers.getSetCookie()) outgoing.append('set-cookie', value);
    }
    return new Response(upstream.body, { status: upstream.status, headers: outgoing });
  } catch {
    return Response.json(
      { detail: 'Service temporarily unavailable' },
      { status: 503, headers: { 'Cache-Control': 'no-store, private' } }
    );
  }
}
export {
  proxy as GET,
  proxy as POST,
  proxy as PATCH,
  proxy as PUT,
  proxy as DELETE,
  proxy as HEAD,
  proxy as OPTIONS,
};
