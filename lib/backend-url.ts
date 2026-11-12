/** Pure URL policy. Deployment settings are read only by lib/server/backend.ts. */
export function resolveBackendURL(configured: string | undefined, path: string): URL {
  let base: URL;
  try {
    base = new URL(configured || 'http://127.0.0.1:8000');
  } catch {
    throw new Error('Invalid server API configuration');
  }
  if (
    !['http:', 'https:'].includes(base.protocol) ||
    base.username ||
    base.password ||
    base.search ||
    base.hash ||
    base.pathname !== '/'
  )
    throw new Error('Invalid server API configuration');
  if (!path.startsWith('/api/v1/') || /[\u0000-\u0020\\]/.test(path))
    throw new Error('Invalid API path');
  let target: URL;
  let decoded: URL;
  try {
    target = new URL(path, base);
    // Validate the interpretation after a transport decodes the path too; keep
    // the original encoded URL/query when forwarding the authorized request.
    decoded = new URL(decodeURIComponent(target.pathname), base);
  } catch {
    throw new Error('Invalid API path');
  }
  if (
    target.origin !== base.origin ||
    decoded.origin !== base.origin ||
    !target.pathname.startsWith('/api/v1/') ||
    !decoded.pathname.startsWith('/api/v1/') ||
    target.hash
  )
    throw new Error('Invalid API path');
  return target;
}
