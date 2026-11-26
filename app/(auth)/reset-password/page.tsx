'use client';

import { InlineAlert } from '@/components/ui/inline-alert';
import React, { useState, FormEvent, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams, useRouter } from 'next/navigation';
import { useAuth } from '@/hooks/useAuth';
import AuthShell from '@/components/auth/AuthShell';
import PasswordField from '@/components/auth/PasswordField';
import { validatePassword } from '@/lib/auth-validators';
import { Check, AlertCircle } from 'lucide-react';

function ResetPasswordForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get('token') ?? '';

  const { resetPassword, isLoading } = useAuth();
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);

    if (!token) {
      setError('Missing password reset token. Please request a new link.');
      return;
    }

    const pwCheck = validatePassword(newPassword);
    if (!pwCheck.isValid) {
      setError(pwCheck.error || 'Password does not meet requirements.');
      return;
    }

    if (newPassword !== confirmPassword) {
      setError('Your passwords don’t match. Enter the same password in both fields.');
      return;
    }

    try {
      await resetPassword(
        {
          hashed_password: newPassword,
          confirm_password: confirmPassword,
        },
        token
      );
      setSuccess(true);
      setTimeout(() => {
        router.push('/login');
      }, 2500);
    } catch (err: any) {
      setError(
        err?.response?.data?.detail ||
          'This reset link has expired or has already been used. Please request a new one.'
      );
    }
  };

  if (!token) {
    return (
      <AuthShell
        eyebrow="YOUR MARTSPLAZA ACCOUNT"
        title="Link missing or expired."
        subtitle="We couldn’t find a valid reset token in your address bar."
        backLink="/login"
        backLabel="← Back to log in"
      >
        <div className="space-y-5">
          <div className="p-4 rounded-[12px] bg-[var(--peach)]/60 dark:bg-[var(--peach)] border border-[var(--line)] text-xs text-[var(--ink)] leading-relaxed">
            This reset link may have expired or was already used. Request a fresh one to choose a
            new password.
          </div>

          <Link
            href="/forgot-password"
            className="w-full inline-flex items-center justify-center py-3 px-4 rounded-[10px] bg-[var(--action-bg)] text-[var(--action-text)] font-extrabold text-xs sm:text-sm hover:brightness-110 transition shadow-sm"
          >
            Get a new reset link
          </Link>
        </div>
      </AuthShell>
    );
  }

  return (
    <AuthShell
      eyebrow="YOUR MARTSPLAZA ACCOUNT"
      title="A fresh start."
      subtitle="Choose a new password for your account."
      backLink="/login"
      backLabel="← Back to log in"
    >
      {success ? (
        <div className="space-y-5">
          <div className="w-14 h-14 rounded-full bg-[var(--lime)] flex items-center justify-center text-[#1A1A1A] shadow-sm">
            <Check className="w-7 h-7 stroke-[3]" />
          </div>

          <h2 className="text-xl font-black text-[var(--ink)]">Password updated!</h2>

          <p className="text-xs sm:text-sm text-[var(--muted)] leading-relaxed">
            Your password has been securely updated. Redirecting you to log in...
          </p>

          <Link
            href="/login"
            className="w-full inline-flex items-center justify-center py-3 px-4 rounded-[10px] bg-[var(--action-bg)] text-[var(--action-text)] font-extrabold text-xs sm:text-sm hover:brightness-110 transition shadow-sm"
          >
            Continue to log in
          </Link>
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

          <PasswordField
            id="new_password"
            name="new_password"
            label="New password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            autoComplete="new-password"
            fresh
            required
          />

          <PasswordField
            id="confirm_new_password"
            name="confirm_new_password"
            label="Confirm password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            autoComplete="new-password"
            required
          />

          <button
            type="submit"
            disabled={isLoading}
            className="w-full py-3 px-4 rounded-[10px] bg-[var(--action-bg)] text-[var(--action-text)] font-extrabold text-xs sm:text-sm hover:brightness-110 active:scale-[0.99] transition shadow-sm cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed mt-2"
          >
            {isLoading ? 'Saving password...' : 'Save new password'}
          </button>

          <p className="text-center text-xs text-[var(--muted)] pt-3">
            Remembered your credentials?{' '}
            <Link href="/login" className="text-[var(--orange)] font-bold hover:underline">
              Back to log in
            </Link>
          </p>
        </form>
      )}
    </AuthShell>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[var(--paper)]" />}>
      <ResetPasswordForm />
    </Suspense>
  );
}
