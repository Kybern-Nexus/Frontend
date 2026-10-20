import 'server-only';
import { cookies } from 'next/headers';
export function backendURL(path: string) {
  const base = new URL(process.env.API_INTERNAL_URL || 'http://127.0.0.1:8000');
  if (
    !['http:', 'https:'].includes(base.protocol) ||
    base.username ||
    base.password ||
    base.search ||
    base.hash ||
    base.pathname !== '/'
  )
    throw new Error('Invalid server API configuration');
  if (!path.startsWith('/api/v1/')) throw new Error('Invalid API path');
  return new URL(path, base);
}
export const credentialNames = new Set([
  '__Host-access',
  '__Host-refresh',
  '__Host-preauth',
  '__Host-oauth',
  '__Host-guest',
  'mp_dev_access',
  'mp_dev_refresh',
  'mp_dev_preauth',
  'mp_dev_oauth',
  'anonymous_session',
]);
export async function serverSession() {
  const jar = await cookies();
  const header = ['__Host-access', 'mp_dev_access']
    .map((name) => jar.get(name))
    .filter(Boolean)
    .map((cookie) => `${cookie!.name}=${cookie!.value}`)
    .join('; ');
  if (!header) return null;
  const result = await fetch(backendURL('/api/v1/auth/session'), {
    cache: 'no-store',
    headers: { Cookie: header },
    signal: AbortSignal.timeout(10000),
    redirect: 'error',
  });
  if (result.status === 401) return null;
  if (!result.ok) throw new Error('Session service unavailable');
  return (await result.json()).user_data;
}
