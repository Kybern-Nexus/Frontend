'use client';

import { InlineAlert } from '@/components/ui/inline-alert';
import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import { isAxiosError } from 'axios';
import api, { invalidateCSRF } from '@/config/axiosConfig';
import AuthShell from './AuthShell';
import PasswordField from './PasswordField';

export default function GoogleLinkConfirmation({ email }: { email: string }) {
  const router = useRouter();
  const cache = useQueryClient();
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function complete(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      await api.post('/api/v1/auth/google/link/complete', { email, password, acknowledged: true });
      setPassword('');
      invalidateCSRF();
      cache.clear();
      router.replace('/callback');
    } catch (failure) {
      setError(
        isAxiosError(failure) && failure.response?.status === 401
          ? 'Password confirmation failed. Enter your existing MartsPlaza password.'
          : 'We could not complete the connection. Try again, or cancel and restart Google sign-in.'
      );
    } finally {
      setBusy(false);
    }
  }

  async function cancel() {
    setBusy(true);
    setError('');
    try {
      await api.post('/api/v1/auth/google/link/cancel');
      setPassword('');
      cache.setQueryData(['google-link-intent'], { pending: false });
      router.replace('/login');
    } catch {
      setError('Could not cancel the connection. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthShell
      title="Connect Google."
      subtitle="One quick check to keep your existing account secure."
    >
      <form onSubmit={complete} className="space-y-4">
        <p className="text-sm text-[var(--muted)]">
          Google verified <strong>{email}</strong>. Enter your existing password to connect Google
          and sign in to the same MartsPlaza account. Next time, just continue with Google.
        </p>
        {error && (
          <InlineAlert as="p" role="alert" className="text-sm text-[var(--red)]">
            {error}
          </InlineAlert>
        )}
        <PasswordField
          id="google-link-password"
          name="password"
          label="MartsPlaza password"
          autoComplete="current-password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          required
        />
        <button
          type="submit"
          disabled={busy}
          className="w-full rounded-[10px] bg-[var(--action-bg)] text-[var(--action-text)] px-4 py-3 font-bold disabled:opacity-50"
        >
          {busy ? 'Please wait…' : 'Sign in and connect Google'}
        </button>
        <Link href="/forgot-password" className="block text-sm text-[var(--orange)]">
          Forgot password?
        </Link>
        <button
          type="button"
          onClick={cancel}
          disabled={busy}
          className="text-sm underline disabled:opacity-50"
        >
          Cancel and use password sign-in
        </button>
      </form>
    </AuthShell>
  );
}
