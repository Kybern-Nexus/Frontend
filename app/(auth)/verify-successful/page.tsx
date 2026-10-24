'use client';

import React, { useEffect, useRef, useState, Suspense } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Check, AlertCircle, Loader2 } from 'lucide-react';
import AuthShell from '@/components/auth/AuthShell';
import apiClient from '@/config/axiosConfig';

type VerificationStatus = 'verifying' | 'success' | 'error';

function VerifySuccessfulContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get('token') ?? '';

  const [status, setStatus] = useState<VerificationStatus>(token ? 'verifying' : 'error');
  const attempt = useRef<{ token: string; promise: Promise<boolean> } | null>(null);

  useEffect(() => {
    if (!token) {
      setStatus('error');
      return;
    }

    if (!attempt.current || attempt.current.token !== token) {
      attempt.current = {
        token,
        promise: apiClient
          .post('/api/v1/auth/verify_email', { token })
          .then((response) => response.data.email_verified === true)
          .catch(() => false),
      };
    }

    let active = true;
    let redirectTimer: ReturnType<typeof setTimeout> | undefined;

    attempt.current.promise.then((verified) => {
      if (!active) return;
      if (verified) {
        setStatus('success');
        redirectTimer = setTimeout(() => {
          router.replace('/login');
        }, 2500);
      } else {
        setStatus('error');
      }
    });

    return () => {
      active = false;
      if (redirectTimer) clearTimeout(redirectTimer);
    };
  }, [token, router]);

  return (
    <AuthShell
      eyebrow="EMAIL VERIFICATION"
      title={
        status === 'success'
          ? 'Email verified!'
          : status === 'error'
            ? 'Verification failed'
            : 'Verifying email...'
      }
      subtitle={
        status === 'success'
          ? 'Your email has been confirmed. You’re ready to get started.'
          : status === 'error'
            ? 'This link may be invalid, expired, or already used.'
            : 'Please hold on while we confirm your verification link.'
      }
      backLink="/explore"
      backLabel="← Keep exploring"
    >
      <div className="space-y-6">
        {status === 'verifying' && (
          <div className="flex flex-col items-center justify-center py-8 text-center space-y-4">
            <Loader2 className="w-10 h-10 text-[var(--orange)] animate-spin" />
            <p className="text-xs sm:text-sm text-[var(--muted)]">
              Verifying your email token with the server...
            </p>
          </div>
        )}

        {status === 'success' && (
          <div className="space-y-5">
            <div className="w-14 h-14 rounded-full bg-[var(--lime)] flex items-center justify-center text-[#1A1A1A] shadow-sm">
              <Check className="w-7 h-7 stroke-[3]" />
            </div>

            <div className="p-4 rounded-[12px] bg-[var(--green-soft)] border border-[var(--green)]/30 text-xs text-[var(--green)] font-semibold leading-relaxed">
              Email verified successfully! Taking you to log in in a moment...
            </div>

            <Link
              href="/login"
              className="w-full inline-flex items-center justify-center py-3 px-4 rounded-[10px] bg-[var(--action-bg)] text-[var(--action-text)] font-extrabold text-xs sm:text-sm hover:brightness-110 transition shadow-sm"
            >
              Continue to log in
            </Link>
          </div>
        )}

        {status === 'error' && (
          <div className="space-y-5">
            <div className="w-14 h-14 rounded-full bg-[var(--red-soft)] border border-[var(--red)]/30 flex items-center justify-center text-[var(--red)] shadow-sm">
              <AlertCircle className="w-7 h-7 stroke-[2.5]" />
            </div>

            <p className="text-xs sm:text-sm text-[var(--muted)] leading-relaxed">
              We couldn’t verify this link. It might have expired after 1 hour or was already used.
              Request a fresh link below.
            </p>

            <div className="pt-2 flex flex-col sm:flex-row gap-3">
              <Link
                href="/verify-email"
                className="flex-1 text-center py-3 px-4 rounded-[10px] bg-[var(--action-bg)] text-[var(--action-text)] font-extrabold text-xs sm:text-sm hover:brightness-110 transition shadow-sm"
              >
                Request a new link
              </Link>
              <Link
                href="/login"
                className="flex-1 text-center py-3 px-4 rounded-[10px] border border-[var(--line)] bg-[var(--surface)] text-[var(--ink)] font-bold text-xs sm:text-sm hover:bg-[var(--peach)]/30 transition shadow-2xs"
              >
                Back to log in
              </Link>
            </div>
          </div>
        )}
      </div>
    </AuthShell>
  );
}

export default function VerifySuccessfulPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[var(--paper)]" />}>
      <VerifySuccessfulContent />
    </Suspense>
  );
}
