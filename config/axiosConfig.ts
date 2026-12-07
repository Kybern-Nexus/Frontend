import axios, { InternalAxiosRequestConfig } from 'axios';
import { notify } from '@/lib/feedback';

// Relative URL is deliberate: credentials only travel through our same-origin API.
const transport = axios.create({ baseURL: '', withCredentials: true, timeout: 15000 });
const apiClient = axios.create({ baseURL: '', withCredentials: true, timeout: 15000 });
let csrf: string | null = null;
let csrfPending: Promise<string> | null = null;
let refreshPending: Promise<void> | null = null;
type Retried = InternalAxiosRequestConfig & {
  sessionRetry?: boolean;
  csrfRetry?: boolean;
  transientRetryCount?: number;
  requestStartedAt?: number;
};

function emitNetworkStatus(status: 'ok' | 'slow') {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent('martsplaza-network-status', { detail: { status } }));
}

function isTransientIdempotentFailure(error: unknown): boolean {
  if (!axios.isAxiosError(error)) return false;
  const method = (error.config?.method ?? 'get').toLowerCase();
  if (method !== 'get' && method !== 'head') return false;
  const status = error.response?.status;
  return !status || status === 502 || status === 503 || status === 504;
}
const unsafe = (method?: string) =>
  !['get', 'head', 'options'].includes((method ?? 'get').toLowerCase());
export const invalidateCSRF = () => {
  csrf = null;
  csrfPending = null;
};

export async function csrfToken(): Promise<string> {
  if (csrf) return csrf;
  if (!csrfPending) {
    csrfPending = transport
      .get('/api/v1/auth/csrf')
      .then(({ data }) => {
        csrf = data.csrf_token;
        return data.csrf_token as string;
      })
      .finally(() => {
        csrfPending = null;
      });
  }
  return csrfPending;
}

async function refreshSession() {
  if (!refreshPending) {
    refreshPending = (async () => {
      const runRefresh = async () => {
        try {
          await transport.get('/api/v1/auth/session');
          return;
        } catch (error) {
          if (!axios.isAxiosError(error) || error.response?.status !== 401) throw error;
        }
        invalidateCSRF();
        await transport.post(
          '/api/v1/auth/refresh',
          {},
          { headers: { 'X-CSRF-Token': await csrfToken() } }
        );
        invalidateCSRF();
      };

      // Browser-wide exclusion prevents genuine parallel tabs replaying a token.
      // On plain HTTP LAN origins (e.g. 192.168.x.x), navigator.locks is unavailable,
      // so permit a session check but require sign-in once the access token expires.
      if (typeof navigator !== 'undefined' && navigator.locks) {
        await navigator.locks.request('martsplaza-session-refresh', runRefresh);
      } else {
        // In-tab single-flight cannot protect a rotating refresh token across tabs.
        await transport.get('/api/v1/auth/session');
      }
    })().finally(() => {
      refreshPending = null;
    });
  }
  return refreshPending;
}

apiClient.interceptors.request.use(async (config) => {
  if (!config.url?.startsWith('/api/v1/'))
    throw new Error('Only same-origin API paths are permitted');
  (config as Retried).requestStartedAt = Date.now();
  delete config.headers.Authorization;
  if (unsafe(config.method)) config.headers.set('X-CSRF-Token', await csrfToken());
  return config;
});
apiClient.interceptors.response.use(
  (response) => {
    const started = (response.config as Retried).requestStartedAt;
    if (started) {
      const elapsed = Date.now() - started;
      if (elapsed > 4500) emitNetworkStatus('slow');
      else if (elapsed < 2500) emitNetworkStatus('ok');
    }
    if (unsafe(response.config.method) && response.config.url?.startsWith('/api/v1/auth/'))
      invalidateCSRF();
    if (response.config.headers['x-show-toast'] === 'true' && response.data?.message)
      notify.success(response.data.message);
    return response;
  },
  async (error) => {
    const config = error.config as Retried | undefined;
    if (!config) return Promise.reject(error);
    if (isTransientIdempotentFailure(error)) {
      emitNetworkStatus('slow');
      const count = config.transientRetryCount ?? 0;
      if (count < 2) {
        config.transientRetryCount = count + 1;
        await new Promise((resolve) => setTimeout(resolve, 800 * (count + 1)));
        return apiClient(config);
      }
    }
    if (
      error.response?.status === 403 &&
      error.response.data?.detail === 'Invalid request verification' &&
      !config.csrfRetry
    ) {
      config.csrfRetry = true;
      invalidateCSRF();
      return apiClient(config);
    }
    const sessionRoute = config.url === '/api/v1/auth/session';
    if (
      error.response?.status === 401 &&
      !config.sessionRetry &&
      (sessionRoute || !config.url?.startsWith('/api/v1/auth/'))
    ) {
      config.sessionRetry = true;
      try {
        await refreshSession();
        return apiClient(config);
      } catch {
        /* sign-in is required */
      }
    }
    if (config.headers['x-show-toast'] === 'true')
      notify.error(error.response?.data?.detail || 'Request failed');
    return Promise.reject(error);
  }
);
export default apiClient;
