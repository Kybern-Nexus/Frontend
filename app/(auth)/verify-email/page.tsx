'use client';

import { InlineAlert } from '@/components/ui/inline-alert';
import React, { useState, useEffect, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Check, Mail } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import AuthShell from '@/components/auth/AuthShell';

function VerifyEmailContent() {
  const searchParams = useSearchParams();
  const { userEmail, resendEmail, isLoading } = useAuth();
  const [enteredEmail, setEnteredEmail] = useState<string | null>(null);
  const emailParam = enteredEmail ?? searchParams.get('email') ?? userEmail;

  const [resending, setResending] = useState(false);
  const [resendStatus, setResendStatus] = useState<string | null>(null);

  const handleResend = async () => {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailParam)) {
      setResendStatus('Enter a valid email address to request a link.');
      return;
    }
    setResending(true);
    setResendStatus(null);
    try {
      await resendEmail(emailParam);
      setResendStatus('Verification link sent! Please check your inbox and spam folder.');
    } catch {
      setResendStatus('Could not resend email right now. Please try again shortly.');
    } finally {
      setResending(false);
    }
  };

  return (
    <AuthShell
      eyebrow="YOUR MARTSPLAZA ACCOUNT"
      title="Check your email."
      subtitle="One small step before your next good find."
      backLink="/"
      backLabel="← Keep exploring"
    >
      <div className="space-y-5">
        <div className="w-14 h-14 rounded-full bg-[var(--lime)] flex items-center justify-center text-[#1A1A1A] shadow-sm">
          <Check className="w-7 h-7 stroke-[3]" />
        </div>

        <h2 className="text-xl font-black text-[var(--ink)]">Verify your email to continue.</h2>

        <p className="text-xs sm:text-sm text-[var(--muted)] leading-relaxed">
          We’ve sent a verification link to{' '}
          <strong className="text-[var(--ink)] font-bold">{emailParam}</strong>. Open the email and
          select <strong className="text-[var(--ink)] font-bold">Verify my email</strong>. This step
          applies whether you’re here to shop or open a store.
        </p>

        <div className="p-4 rounded-[12px] bg-[var(--peach)]/60 dark:bg-[var(--peach)] border border-[var(--line)] text-xs text-[var(--ink)] leading-relaxed">
          Your cart and conversations are safe. You can keep browsing while you check your inbox.
        </div>

        <label className="block text-xs font-bold">
          Email address
          <input
            type="email"
            autoComplete="email"
            value={emailParam}
            onChange={(event) => setEnteredEmail(event.target.value)}
            className="block w-full border border-[var(--line)] bg-[var(--surface)] rounded-lg p-3 mt-1"
          />
        </label>
        {resendStatus && (
          <InlineAlert
            as="div"
            variant="success"
            role="status"
            className="p-3 rounded-[8px] bg-[var(--green-soft)] border border-[var(--green)]/30 text-[var(--green)] text-xs font-semibold"
          >
            {resendStatus}
          </InlineAlert>
        )}

        <div className="text-xs text-[var(--muted)] pt-2">
          Can’t find the email? Check your spam folder, or{' '}
          <button
            type="button"
            onClick={handleResend}
            disabled={resending || isLoading}
            className="text-[var(--orange)] font-bold hover:underline cursor-pointer disabled:opacity-50"
          >
            {resending ? 'Resending...' : 'Resend verification email'}
          </button>
          .
        </div>

        <div className="pt-2 flex flex-col sm:flex-row items-center gap-4 text-xs">
          <Link href="/sign-up" className="text-[var(--orange)] font-bold hover:underline">
            Use a different email
          </Link>
          <span className="text-[var(--muted)] hidden sm:inline">·</span>
          <Link
            href="/login"
            className="text-[var(--muted)] hover:text-[var(--ink)] hover:underline"
          >
            Back to log in
          </Link>
        </div>
      </div>
    </AuthShell>
  );
}

export default function VerifyEmailPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[var(--paper)]" />}>
      <VerifyEmailContent />
    </Suspense>
  );
}
