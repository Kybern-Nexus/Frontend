'use client';

import { InlineAlert } from '@/components/ui/inline-alert';
import React, { useState, Suspense, FormEvent } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { isAxiosError } from 'axios';
import { authRedirectError, passwordSignInError } from '@/lib/auth-redirect-errors';
import { useAuth } from '@/hooks/useAuth';
import AuthShell from '@/components/auth/AuthShell';
import PasswordField from '@/components/auth/PasswordField';
import { validateEmail } from '@/lib/auth-validators';
import { useQuery } from '@tanstack/react-query';
import api from '@/config/axiosConfig';
import GoogleLinkConfirmation from '@/components/auth/GoogleLinkConfirmation';

const alertClass =
  'p-3 rounded-[8px] bg-[var(--red-soft)] border border-[var(--red)]/30 text-[var(--red)] text-xs font-semibold';
function RedirectErrorNotice() {
  const params = useSearchParams();
  const message = authRedirectError(params.get('error'));
  return message ? (
    <InlineAlert as="div" role="alert" className={alertClass}>
      {message}
    </InlineAlert>
  ) : null;
}

export default function LoginPage() {
  const router = useRouter();
  const { loginUser, isLoading } = useAuth();
  const linking = useQuery({
    queryKey: ['google-link-intent'],
    queryFn: async () =>
      (await api.get<{ pending: boolean; email?: string }>('/api/v1/auth/google/link/pending'))
        .data,
    retry: false,
    refetchOnWindowFocus: false,
  });

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [hasSubmitted, setHasSubmitted] = useState(false);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setHasSubmitted(true);
    setError(null);

    if (!validateEmail(email)) {
      setError('Please enter a valid email address.');
      return;
    }
    if (!password) {
      setError('Please enter your password.');
      return;
    }

    try {
      await loginUser({
        email: email.trim().toLowerCase(),
        password,
      });
      // Routing is handled in authContext onSuccess (routes to /user-type, /seller, or /)
    } catch (err: unknown) {
      if (
        isAxiosError(err) &&
        err.response?.status === 403 &&
        err.response?.data?.detail === 'Verify your email before signing in'
      ) {
        router.push(`/verify-email?email=${encodeURIComponent(email.trim().toLowerCase())}`);
        return;
      }
      const status = isAxiosError(err) ? err.response?.status : undefined;
      setError(passwordSignInError(status));
    }
  };

  if (linking.data?.pending && linking.data.email) {
    return <GoogleLinkConfirmation email={linking.data.email} />;
  }

  return (
    <AuthShell
      eyebrow="GOOD TO SEE YOU"
      title="Welcome back."
      subtitle="Your finds, conversations and next good deal are waiting."
      backLink="/"
      backLabel="← Keep exploring"
      showGoogle
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error ? (
          <InlineAlert as="div" role="alert" className={alertClass}>
            {error}
          </InlineAlert>
        ) : (
          !hasSubmitted && (
            <Suspense fallback={null}>
              <RedirectErrorNotice />
            </Suspense>
          )
        )}

        <div className="space-y-1">
          <label htmlFor="email" className="block text-xs font-bold text-[var(--ink)]">
            Email address
          </label>
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="username"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            className="w-full rounded-[8px] border border-[var(--line)] bg-[var(--surface)] px-3.5 py-2.5 text-xs text-[var(--ink)] placeholder-[var(--muted)] focus:border-[var(--orange)] focus:ring-2 focus:ring-[var(--orange)]/20 focus:outline-none transition"
          />
        </div>

        <PasswordField
          id="password"
          name="password"
          label="Password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          autoComplete="current-password"
          required
        />

        <div className="flex items-center justify-between text-xs pt-1 flex-wrap gap-2">
          <span className="text-[11px] text-[var(--muted)]">Buyers and merchants log in here.</span>
          <Link
            href="/forgot-password"
            className="text-xs text-[var(--orange)] font-bold hover:underline"
          >
            Forgot password?
          </Link>
        </div>

        <button
          type="submit"
          disabled={isLoading}
          className="w-full py-3 px-4 rounded-[10px] bg-[var(--action-bg)] text-[var(--action-text)] font-extrabold text-xs sm:text-sm hover:brightness-110 active:scale-[0.99] transition shadow-sm cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed mt-2"
        >
          {isLoading ? 'Logging in...' : 'Log in'}
        </button>

        <p className="text-center text-xs text-[var(--muted)] pt-3">
          New here?{' '}
          <Link href="/sign-up" className="text-[var(--orange)] font-bold hover:underline">
            Create an account
          </Link>
        </p>
      </form>
    </AuthShell>
  );
}
