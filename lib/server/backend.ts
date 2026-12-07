import 'server-only';
import { cookies } from 'next/headers';
import { resolveBackendURL } from '@/lib/backend-url';
import { readBackendSession } from '@/lib/session-transport';
export function backendURL(path: string) {
  return resolveBackendURL(process.env.API_INTERNAL_URL, path);
}
export const credentialNames = new Set([
  '__Host-admin_session',
  'mp_dev_admin_session',
  '__Host-access',
  '__Host-refresh',
  '__Host-preauth',
  '__Host-oauth',
  '__Host-google_link',
  '__Host-guest',
  'mp_dev_access',
  'mp_dev_refresh',
  'mp_dev_preauth',
  'mp_dev_oauth',
  'mp_dev_google_link',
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
  return readBackendSession(backendURL('/api/v1/auth/session'), header);
}
