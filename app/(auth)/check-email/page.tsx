'use client';

import React from 'react';
import Link from 'next/link';
import { Mail } from 'lucide-react';
import AuthShell from '@/components/auth/AuthShell';

export default function CheckEmailPage() {
  return (
    <AuthShell
      eyebrow="YOUR MARTSPLAZA ACCOUNT"
      title="Check your inbox."
      subtitle="We’ve sent instructions to reset your password."
      backLink="/login"
      backLabel="← Back to log in"
    >
      <div className="space-y-5">
        <div className="w-14 h-14 rounded-full bg-[var(--lime)] flex items-center justify-center text-[#1A1A1A] shadow-sm">
          <Mail className="w-7 h-7 stroke-[2.5]" />
        </div>

        <h2 className="text-xl font-black text-[var(--ink)]">Reset instructions sent</h2>

        <p className="text-xs sm:text-sm text-[var(--muted)] leading-relaxed">
          If an eligible account uses that email address, we’ve sent instructions to set a new
          password. Open the email and select{' '}
          <strong className="text-[var(--ink)] font-bold">Reset my password</strong>.
        </p>

        <div className="p-4 rounded-[12px] bg-[var(--peach)]/60 dark:bg-[var(--peach)] border border-[var(--line)] text-xs text-[var(--ink)] leading-relaxed">
          Can’t find the email? Check your spam or junk folder. The reset link expires after 1 hour.
        </div>

        <div className="pt-2 flex flex-col sm:flex-row gap-3">
          <Link
            href="/forgot-password"
            className="flex-1 text-center py-3 px-4 rounded-[10px] border border-[var(--line)] bg-[var(--surface)] text-[var(--ink)] font-bold text-xs sm:text-sm hover:bg-[var(--peach)]/30 transition shadow-2xs"
          >
            Try another email
          </Link>
          <Link
            href="/login"
            className="flex-1 text-center py-3 px-4 rounded-[10px] bg-[var(--action-bg)] text-[var(--action-text)] font-extrabold text-xs sm:text-sm hover:brightness-110 transition shadow-sm"
          >
            Back to log in
          </Link>
        </div>
      </div>
    </AuthShell>
  );
}
