// Central target allowlist. Explicit opt-in for an exact RFC1918 LAN origin.
export function isPrivateIPv4(host) {
  const parts = host.split('.');
  if (parts.length !== 4 || parts.some((part) => !/^\d{1,3}$/.test(part) || Number(part) > 255)) return false;
  const [a, b] = parts.map(Number);
  return a === 10 || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168);
}

export function marketingOrigin(env = process.env) {
  const error = () => new Error('Use the dev origin, HTTP loopback origin, or an explicitly confirmed private LAN origin only (no paths or credentials).');
  let url;
  try { url = new URL(env.MARKETING_BASE_URL || ''); } catch { throw error(); }
  if (url.username || url.password || url.pathname !== '/' || url.search || url.hash) throw error();
  const loopback = url.protocol === 'http:' &&
    ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
  if (url.origin === 'https://dev.martsplaza.com' || loopback) return url.origin;
  if (url.protocol === 'http:' && isPrivateIPv4(url.hostname) &&
      env.MARKETING_ALLOW_PRIVATE_LAN === '1') return url.origin;
  throw error();
}
