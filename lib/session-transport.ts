/** Server caller supplies the trusted URL/cookie; no environment or jar is read here. */
export async function readBackendSession(
  target: URL,
  cookie: string,
  transport: typeof fetch = fetch
) {
  try {
    const result = await transport(target, {
      cache: 'no-store',
      headers: { Cookie: cookie },
      signal: AbortSignal.timeout(10000),
      // Workers supports manual/follow only. Inspect the response below so
      // redirects still fail without forwarding the cookie to another URL.
      redirect: 'manual',
    });
    if (result.status === 401) return null;
    if (!result.ok) throw new Error('Session service unavailable');
    return (await result.json()).user_data;
  } catch {
    // Native fetch/JSON errors can carry URL inputs or response excerpts.
    throw new Error('Session service unavailable');
  }
}
