'use client';

import React, { useState, useEffect, FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/hooks/useAuth';
import AuthShell from '@/components/auth/AuthShell';
import PasswordField from '@/components/auth/PasswordField';
import { validateEmail } from '@/lib/auth-validators';

export default function LoginPage() {
  const router = useRouter();
  const { loginUser, isLoading } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const urlError = new URLSearchParams(window.location.search).get('error');
      if (urlError) {
        if (urlError === 'invalid_oauth') {
          setError('Google authentication was cancelled or expired. Please try again.');
        } else if (urlError === 'google_timeout') {
          setError('Google authentication timed out. Please check your connection and try again.');
        } else if (urlError === 'google_code_rejected') {
          setError('Google authorization code could not be verified. Please try again.');
        } else {
          setError('Google sign-in could not be completed. Please try again or use your password.');
        }
      }
    }
  }, []);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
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
    } catch (err: any) {
      if (
        err?.response?.status === 403 &&
        err?.response?.data?.detail === 'Verify your email before signing in'
      ) {
        router.push(`/verify-email?email=${encodeURIComponent(email.trim().toLowerCase())}`);
        return;
      }
      setError(
        err?.response?.data?.detail ||
          err?.message ||
          'Email or password is incorrect. Check your details and try again.'
      );
    }
  };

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
        {error && (
          <div
            role="alert"
            className="p-3 rounded-[8px] bg-[var(--red-soft)] border border-[var(--red)]/30 text-[var(--red)] text-xs font-semibold"
          >
            {error}
          </div>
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
