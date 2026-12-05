'use client';

import Link from 'next/link';
import { AlertTriangle, ArrowLeft, Home, RefreshCw, SearchX, Store } from 'lucide-react';

interface ErrorStateViewProps {
  kind?: '404' | 'error' | 'store-404' | 'product-404' | 'workspace-error';
  title?: string;
  description?: string;
  digest?: string;
  onRetry?: () => void;
}

const DEFAULTS: Record<
  NonNullable<ErrorStateViewProps['kind']>,
  { eyebrow: string; title: string; description: string; primaryHref: string; primaryLabel: string }
> = {
  '404': {
    eyebrow: 'Page not found · 404',
    title: 'We couldn’t find that page.',
    description:
      'The link may have moved, expired, or been mistyped. Explore live stores and products on MartsPlaza.',
    primaryHref: '/',
    primaryLabel: 'Back to Discover',
  },
  error: {
    eyebrow: 'Something went wrong',
    title: 'This page couldn’t load right now.',
    description:
      'A temporary server or connection issue interrupted this page. Your saved items and orders are safe.',
    primaryHref: '/',
    primaryLabel: 'Go to homepage',
  },
  'store-404': {
    eyebrow: 'Store unavailable · 404',
    title: 'We couldn’t find this store.',
    description:
      'This storefront may have been renamed, paused, or removed. Browse other active stores on MartsPlaza.',
    primaryHref: '/',
    primaryLabel: 'Browse marketplace',
  },
  'product-404': {
    eyebrow: 'Product unavailable · 404',
    title: 'This product isn’t available.',
    description:
      'The listing may have sold out or been removed by the merchant. Discover similar finds on MartsPlaza.',
    primaryHref: '/',
    primaryLabel: 'Discover products',
  },
  'workspace-error': {
    eyebrow: 'Merchant workspace',
    title: 'Your store workspace hit a snag.',
    description:
      'We couldn’t load this section right now. Try refreshing, or return to your merchant dashboard.',
    primaryHref: '/seller',
    primaryLabel: 'Back to Dashboard',
  },
};

export default function ErrorStateView({
  kind = 'error',
  title,
  description,
  digest,
  onRetry,
}: ErrorStateViewProps) {
  const copy = DEFAULTS[kind];
  const isNotFound = kind === '404' || kind === 'store-404' || kind === 'product-404';

  return (
    <main className="min-h-[75vh] w-full bg-[var(--paper)] text-[var(--ink)] flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-6 sm:p-8 text-center shadow-sm space-y-5">
        <div className="mx-auto w-14 h-14 rounded-2xl bg-[var(--peach)] text-[var(--orange)] flex items-center justify-center">
          {kind === 'store-404' ? (
            <Store className="w-7 h-7" aria-hidden="true" />
          ) : isNotFound ? (
            <SearchX className="w-7 h-7" aria-hidden="true" />
          ) : (
            <AlertTriangle className="w-7 h-7" aria-hidden="true" />
          )}
        </div>

        <div className="space-y-2">
          <span className="inline-block text-[10px] font-bold uppercase tracking-[1.4px] text-[var(--orange)]">
            {copy.eyebrow}
          </span>
          <h1 className="text-xl sm:text-2xl font-extrabold text-[var(--ink)] tracking-tight">
            {title || copy.title}
          </h1>
          <p className="text-sm text-[var(--muted)] leading-relaxed">
            {description || copy.description}
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[var(--action-bg)] text-[var(--action-text)] text-xs font-bold hover:bg-[var(--orange-hover)] transition-colors cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
              Try again
            </button>
          )}
          <Link
            href={copy.primaryHref}
            className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-colors ${
              onRetry
                ? 'border border-[var(--line)] bg-[var(--paper)] text-[var(--ink)] hover:border-[var(--orange)]'
                : 'bg-[var(--action-bg)] text-[var(--action-text)] hover:bg-[var(--orange-hover)]'
            }`}
          >
            <Home className="w-3.5 h-3.5" aria-hidden="true" />
            {copy.primaryLabel}
          </Link>
          <button
            type="button"
            onClick={() => window.history.back()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-[var(--line)] text-xs font-semibold text-[var(--muted)] hover:text-[var(--ink)] transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            Go back
          </button>
        </div>

        {digest && (
          <p className="text-[11px] text-[var(--muted)] pt-2 border-t border-[var(--line)]">
            Reference code: <code className="font-mono">{digest}</code>
          </p>
        )}
      </div>
    </main>
  );
}
