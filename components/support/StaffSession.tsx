'use client';

import { pollingInterval } from '@/lib/query-polling';

import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { isAxiosError } from 'axios';
import api from '@/config/supportApi';
import { InlineAlert } from '@/components/ui/inline-alert';
import styles from '@/components/commerce/checkout.module.css';

type Staff = { id: string };
export default function StaffSession({ children }: { children: (user: Staff) => ReactNode }) {
  const cache = useQueryClient();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const session = useQuery({
    queryKey: ['staff-native-session'],
    queryFn: async () => (await api.get<{ user: Staff }>('/api/v1/admin/auth/session')).data,
    retry: false,
    gcTime: 0,
    refetchInterval: pollingInterval(30000),
  });
  const { refetch } = session;
  useEffect(() => {
    const expired = () => {
      void refetch();
    };
    window.addEventListener('martsplaza-staff-session-expired', expired);
    return () => window.removeEventListener('martsplaza-staff-session-expired', expired);
  }, [refetch]);

  function clearPrivateQueries() {
    cache.removeQueries({ predicate: (query) => String(query.queryKey[0]).startsWith('support-') });
  }
  async function login(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setMessage('');
    try {
      await api.post('/api/v1/admin/auth/login', { email, password });
      clearPrivateQueries();
      await refetch();
    } catch (error) {
      setMessage(
        isAxiosError(error) && typeof error.response?.data?.detail === 'string'
          ? error.response.data.detail
          : 'Staff sign-in could not be confirmed. Please retry.'
      );
    } finally {
      setPassword('');
      setBusy(false);
    }
  }
  async function logout() {
    setBusy(true);
    setMessage('');
    try {
      await api.post('/api/v1/admin/auth/logout');
      clearPrivateQueries();
      await refetch();
    } catch {
      setMessage(
        'Sign-out could not be confirmed. Your staff session may still be active. Please retry.'
      );
    } finally {
      setBusy(false);
    }
  }
  if (session.isSuccess && !session.isError)
    return (
      <>
        <div className={styles.main}>
          {message && <InlineAlert role="alert">{message}</InlineAlert>}
          <button
            type="button"
            className={styles.button}
            disabled={busy}
            onClick={() => void logout()}
          >
            Sign out of support
          </button>
        </div>
        {children(session.data.user)}
      </>
    );
  const unauthorized = isAxiosError(session.error) && session.error.response?.status === 401;
  return (
    <main className={styles.main}>
      <section className={styles.card}>
        <h1>Staff sign in</h1>
        <p>
          Use your invited MartsPlaza staff account and authenticator. Marketplace sign-in does not
          grant support access.
        </p>
        {session.isPending ? (
          <p role="status">Checking staff access…</p>
        ) : unauthorized ? (
          <form onSubmit={login}>
            <label>
              Staff email
              <input
                className={styles.input}
                type="email"
                autoComplete="username"
                required
                value={email}
                onChange={(event) => setEmail(event.target.value)}
              />
            </label>
            <label>
              Password
              <input
                className={styles.input}
                type="password"
                autoComplete="current-password"
                required
                value={password}
                onChange={(event) => setPassword(event.target.value)}
              />
            </label>
            <button className={styles.button} disabled={busy}>
              Sign in to support
            </button>
          </form>
        ) : (
          <>
            <InlineAlert role="alert">Staff access is temporarily unavailable.</InlineAlert>
            <button className={styles.button} onClick={() => void refetch()}>
              Check staff access again
            </button>
          </>
        )}
        {message && <InlineAlert role="alert">{message}</InlineAlert>}
      </section>
    </main>
  );
}
