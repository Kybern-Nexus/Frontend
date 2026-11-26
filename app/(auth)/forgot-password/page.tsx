'use client';

import { InlineAlert } from '@/components/ui/inline-alert';
import React, { useState, FormEvent } from 'react';
import Link from 'next/link';
import { useAuth } from '@/hooks/useAuth';
import AuthShell from '@/components/auth/AuthShell';
import { validateEmail } from '@/lib/auth-validators';
import { Check } from 'lucide-react';

export default function ForgotPasswordPage() {
  const { forgotPassword, isLoading } = useAuth();
  const [email, setEmail] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);

    if (!validateEmail(email)) {
      setError('Please enter a valid email address.');
      return;
    }

    try {
      await forgotPassword({ email: email.trim().toLowerCase() });
      setSubmitted(true);
    } catch (err: any) {
      setError(
        err?.response?.data?.detail ||
          err?.message ||
          'Could not process request. Please try again shortly.'
      );
    }
  };

  return (
    <AuthShell
      eyebrow="YOUR MARTSPLAZA ACCOUNT"
      title="Let’s get you back in."
      subtitle="We’ll help you reset your password."
      backLink="/login"
      backLabel="← Back to log in"
    >
      {submitted ? (
        <div className="space-y-5">
          <div className="w-14 h-14 rounded-full bg-[var(--lime)] flex items-center justify-center text-[#1A1A1A] shadow-sm">
            <Check className="w-7 h-7 stroke-[3]" />
          </div>

          <h2 className="text-xl font-black text-[var(--ink)]">Check your inbox.</h2>

          <p className="text-xs sm:text-sm text-[var(--muted)] leading-relaxed">
            If an account matches <strong className="text-[var(--ink)] font-bold">{email}</strong>,
            we have sent instructions to reset your password. Check your spam folder or request a
            new link if it doesn’t arrive shortly.
          </p>

          <div className="pt-2 flex flex-col sm:flex-row gap-3">
            <button
              type="button"
              onClick={() => setSubmitted(false)}
              className="py-3 px-4 rounded-[10px] border border-[var(--line)] bg-[var(--surface)] text-[var(--ink)] font-bold text-xs sm:text-sm hover:bg-[var(--peach)]/30 transition shadow-2xs"
            >
              Try another email
            </button>
            <Link
              href="/login"
              className="py-3 px-4 rounded-[10px] bg-[var(--action-bg)] text-[var(--action-text)] font-extrabold text-xs sm:text-sm text-center hover:brightness-110 transition shadow-sm"
            >
              Back to log in
            </Link>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <InlineAlert
              as="div"
              role="alert"
              className="p-3 rounded-[8px] bg-[var(--red-soft)] border border-[var(--red)]/30 text-[var(--red)] text-xs font-semibold"
            >
              {error}
            </InlineAlert>
          )}

          <div className="space-y-1">
            <label htmlFor="email" className="block text-xs font-bold text-[var(--ink)]">
              Email address
            </label>
            <input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full rounded-[8px] border border-[var(--line)] bg-[var(--surface)] px-3.5 py-2.5 text-xs text-[var(--ink)] placeholder-[var(--muted)]/50 focus:border-[var(--orange)] focus:ring-2 focus:ring-[var(--orange)]/20 focus:outline-none transition"
            />
          </div>

          <p className="text-[11px] text-[var(--muted)] leading-relaxed">
            For your privacy, we show the same confirmation whether an account exists or not.
          </p>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full py-3 px-4 rounded-[10px] bg-[var(--action-bg)] text-[var(--action-text)] font-extrabold text-xs sm:text-sm hover:brightness-110 active:scale-[0.99] transition shadow-sm cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed mt-2"
          >
            {isLoading ? 'Sending instructions...' : 'Send reset instructions'}
          </button>

          <p className="text-center text-xs text-[var(--muted)] pt-3">
            Remembered your details?{' '}
            <Link href="/login" className="text-[var(--orange)] font-bold hover:underline">
              Back to log in
            </Link>
          </p>
        </form>
      )}
    </AuthShell>
  );
}
