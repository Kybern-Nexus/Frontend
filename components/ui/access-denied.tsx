'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, ShieldAlert } from 'lucide-react';

export interface AccessDeniedStateProps {
  title?: string;
  message?: string;
  homeHref?: string;
  homeLabel?: string;
}

export function AccessDeniedState({
  title = 'Access restricted',
  message = "You don't have permission to view this page or perform this action with your current account.",
  homeHref = '/',
  homeLabel = 'Return to marketplace',
}: AccessDeniedStateProps) {
  const router = useRouter();

  return (
    <div className="mx-auto flex min-h-[70vh] w-full max-w-md items-center justify-center px-4 py-12">
      <div className="w-full rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-7 text-center shadow-sm">
        <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full border border-[var(--line)] bg-red-500/10 text-red-600 dark:text-red-400">
          <ShieldAlert className="h-8 w-8" aria-hidden="true" />
        </div>

        <p className="text-[11px] font-bold tracking-[0.14em] text-red-600 uppercase dark:text-red-400">
          Access denied
        </p>
        <h1 className="mt-1.5 text-xl font-bold text-[var(--ink)]">{title}</h1>
        <p className="mt-2 text-sm leading-relaxed text-[var(--muted)]">{message}</p>

        <div className="mt-6 flex flex-col gap-2.5">
          <button
            type="button"
            onClick={() => {
              if (typeof window !== 'undefined' && window.history.length > 1) {
                router.back();
              } else {
                router.push(homeHref);
              }
            }}
            className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[var(--orange)] px-4 text-sm font-semibold text-white transition hover:opacity-95"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Go back
          </button>

          <Link
            href={homeHref}
            className="inline-flex h-11 w-full items-center justify-center rounded-xl border border-[var(--line)] bg-[var(--paper)] px-4 text-sm font-semibold text-[var(--ink)] transition hover:opacity-90"
          >
            {homeLabel}
          </Link>
        </div>
      </div>
    </div>
  );
}
