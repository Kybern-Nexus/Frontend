'use client';
import { FormEvent, useState } from 'react';
import Link from 'next/link';
import AuthLogo from '@/components/icon/authLogo';
import { useAuth } from '@/hooks/useAuth';

export default function VerifyEmail() {
  const { userEmail, setUserEmail, resendEmail } = useAuth();
  const [pending, setPending] = useState(false);
  const [sent, setSent] = useState(false);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    try {
      await resendEmail();
      setSent(true);
    } catch {
      // The authentication provider displays a safe error and retry guidance.
    } finally {
      setPending(false);
    }
  }
  return (
    <main className="background min-h-screen px-4 py-12">
      <div className="flex justify-center">
        <AuthLogo />
      </div>
      <section className="mx-auto mt-12 max-w-lg rounded-3xl border border-gray-200 bg-white p-8">
        <h1 className="text-2xl font-semibold">Verify your email address</h1>
        <p className="mt-4">
          Open the verification link in your inbox before signing in. Resetting your password does
          not complete email verification.
        </p>
        <p className="mt-4">Need another link? Enter your account email below.</p>
        <form onSubmit={submit} className="mt-6 space-y-4">
          <label className="block">
            Email address
            <input
              required
              type="email"
              autoComplete="email"
              value={userEmail}
              onChange={(e) => setUserEmail(e.target.value)}
              className="mt-2 w-full rounded border p-3"
            />
          </label>
          <button
            disabled={pending}
            className="rounded bg-orange-700 px-4 py-3 text-white disabled:opacity-50"
          >
            {pending ? 'Sending…' : 'Resend verification email'}
          </button>
        </form>
        {sent && (
          <p role="status" className="mt-4">
            If this account is eligible, a fresh verification link has been sent. Open the newest
            verification email, then return to sign in.
          </p>
        )}
        <Link href="/login" className="mt-6 inline-block underline">
          Back to sign in
        </Link>
      </section>
    </main>
  );
}
