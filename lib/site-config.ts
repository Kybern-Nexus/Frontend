/** Public URL policy. Deployment environment reads stay in lib/server/site.ts. */
export function parseSiteOrigin(value?: string): URL | null {
  if (!value?.trim()) return null;
  const url = new URL(value.trim());
  if (
    !['http:', 'https:'].includes(url.protocol) ||
    (url.protocol !== 'https:' && !['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)) ||
    url.username ||
    url.password ||
    url.search ||
    url.hash ||
    url.pathname !== '/'
  )
    throw new Error(
      'SITE_ORIGIN must be an explicit HTTPS origin (HTTP is allowed only for loopback development).'
    );
  return url;
}
export function canIndex(origin: URL | null, flag?: string): boolean {
  return flag === 'true' && origin !== null;
}
export function canonicalURL(origin: URL | null, path: string): string | undefined {
  if (
    !path.startsWith('/') ||
    path.startsWith('//') ||
    path.includes('\\') ||
    /[\u0000-\u0020]/.test(path)
  )
    throw new Error('Expected a local public path');
  return origin ? new URL(path, origin).href : undefined;
}
