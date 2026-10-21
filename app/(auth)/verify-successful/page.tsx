'use client';
import { useEffect, useRef, useState, Suspense } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import AuthLogo from '@/components/icon/authLogo';
import apiClient from '@/config/axiosConfig';

type Verification = { token: string; status: 'success' | 'error' };
function VerifySuccessfulContent() {
  const router = useRouter();
  const token = useSearchParams().get('token') ?? '';
  const [result, setResult] = useState<Verification | null>(null);
  // Strict Mode replays effects in development. Reuse the in-flight request so
  // a one-use verification token is not consumed twice by the same page mount.
  const attempt = useRef<{ token: string; promise: Promise<boolean> } | null>(null);
  useEffect(() => {
    if (!token) return;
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
    let redirect: ReturnType<typeof setTimeout> | undefined;
    attempt.current.promise.then((verified) => {
      if (!active) return;
      setResult({ token, status: verified ? 'success' : 'error' });
      if (verified) redirect = setTimeout(() => router.replace('/login'), 2000);
    });
    return () => {
      active = false;
      if (redirect) clearTimeout(redirect);
    };
  }, [token, router]);
  const status = !token ? 'error' : result?.token === token ? result.status : 'verifying';
  return (
    <main className="background min-h-screen px-4 py-12">
      <div className="flex justify-center">
        <AuthLogo />
      </div>
      <section
        className="mx-auto mt-12 max-w-lg rounded-3xl border border-gray-200 bg-white p-8 text-center"
        aria-live="polite"
      >
        <h1 className="text-2xl font-semibold">
          {status === 'success'
            ? 'Email verified successfully'
            : status === 'error'
              ? 'Verification link could not be confirmed'
              : 'Verifying your email…'}
        </h1>
        <p className="mt-4">
          {status === 'success'
            ? 'Your email is verified. Taking you to sign in…'
            : status === 'error'
              ? 'The link may be missing, expired or already used. Request a fresh verification email, then open its newest link.'
              : 'Please wait while we confirm your verification.'}
        </p>
        {status === 'error' && (
          <Link href="/login" className="ml-6 mt-6 inline-block underline">
            Back to sign in
          </Link>
        )}
        {status === 'error' && (
          <Link href="/verify-email" className="mt-6 inline-block underline">
            Request a new verification link
          </Link>
        )}
        {status === 'success' && (
          <Link href="/login" className="mt-6 inline-block underline">
            Continue to sign in
          </Link>
        )}
      </section>
    </main>
  );
}
export default function VerifySuccessfulPage() {
  return (
    <Suspense fallback={<p>Checking verification link…</p>}>
      <VerifySuccessfulContent />
    </Suspense>
  );
}
