import { NextRequest } from 'next/server';
import { serverSession } from '@/lib/server/backend';
export const dynamic = 'force-dynamic';
export async function GET(request: NextRequest) {
  const headers = { 'Cache-Control': 'no-store, private', Vary: 'Cookie, Origin' };
  try {
    const user = await serverSession();
    if (!user) return Response.json({ names: [] }, { status: 401, headers });
    const state = request.nextUrl.searchParams.get('state')?.trim();
    if (state && (state.length > 100 || !/^[\p{L} .'-]+$/u.test(state)))
      return Response.json({ names: [] }, { status: 400, headers });
    const base = new URL(process.env.PLACES_API_URL || 'https://places.toneflix.net/api/v1/');
    if (
      !['http:', 'https:'].includes(base.protocol) ||
      base.username ||
      base.password ||
      base.search ||
      base.hash ||
      (process.env.NODE_ENV === 'production' && base.protocol !== 'https:')
    )
      throw new Error('Invalid provider');
    base.pathname = base.pathname.replace(/\/?$/, '/');
    const normalized = state && /abuja|federal capital/i.test(state) ? 'FCT' : state;
    const url = new URL(state ? `states/${encodeURIComponent(normalized!)}/lgas` : 'states', base);
    const key = process.env.PLACES_API_KEY?.trim() || '';
    const upstream = await fetch(url, {
      headers: { Accept: 'application/json', ...(key ? { 'X-Api-Key': key } : {}) },
      redirect: 'manual',
      cache: 'no-store',
      signal: AbortSignal.timeout(5000),
    });
    if (!upstream.ok) throw new Error('Provider unavailable');
    const reader = upstream.body?.getReader();
    if (!reader) throw new Error('Empty response');
    const decoder = new TextDecoder();
    let text = '';
    let size = 0;
    while (true) {
      const part = await reader.read();
      if (part.done) break;
      size += part.value.byteLength;
      if (size > 262144) {
        await reader.cancel();
        throw new Error('Provider response too large');
      }
      text += decoder.decode(part.value, { stream: true });
    }
    text += decoder.decode();
    const body = JSON.parse(text);
    const rows = Array.isArray(body) ? body : body.data;
    if (!Array.isArray(rows) || rows.length > 1000) throw new Error('Invalid response');
    const names = [
      ...new Set(
        rows
          .map((r: { name?: unknown }) => r?.name)
          .filter(
            (n: unknown): n is string => typeof n === 'string' && n.length > 0 && n.length <= 100
          )
      ),
    ];
    return Response.json({ names }, { headers });
  } catch {
    return Response.json(
      { names: [], detail: 'Location suggestions unavailable; enter your location manually.' },
      { status: 503, headers }
    );
  }
}
