'use client';
import api from '@/config/axiosConfig';

// Serialize initial cookie creation across tabs, including CSRF bootstrap. The
// server also deduplicates retries using the signed pre-login challenge.
let fallbackQueue: Promise<unknown> = Promise.resolve();
export function cartSession<T>(
  path:
    | '/api/v1/commerce/cart/session'
    | '/api/v1/conversations/guest-session' = '/api/v1/commerce/cart/session'
) {
  const request = async () => (await api.post<T>(path)).data;
  if (typeof navigator !== 'undefined' && navigator.locks)
    return navigator.locks.request('martsplaza-cart-session', request);
  const result = fallbackQueue.then(request, request);
  fallbackQueue = result.then(
    () => undefined,
    () => undefined
  );
  return result;
}
