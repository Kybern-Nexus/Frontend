import React from 'react';

type SkeletonVariant = 'feed' | 'workspace' | 'list' | 'detail' | 'session';

interface PageLoadingSkeletonProps {
  variant?: SkeletonVariant;
  label?: string;
  error?: boolean;
}

export function SkeletonBar({ className = '' }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`animate-pulse rounded-lg bg-[var(--story-bg)] ${className}`}
    />
  );
}

export function FeedCardsSkeleton() {
  return (
    <div className="space-y-4" role="status" aria-label="Loading products">
      {[0, 1, 2].map((i) => (
        <div
          key={i}
          className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-4 sm:p-5 space-y-4"
        >
          <div className="flex items-center gap-3">
            <SkeletonBar className="w-10 h-10 rounded-full shrink-0" />
            <div className="space-y-1.5 flex-1">
              <SkeletonBar className="h-4 w-36" />
              <SkeletonBar className="h-3 w-24" />
            </div>
          </div>
          <SkeletonBar className="w-full h-64 rounded-xl" />
          <div className="space-y-2">
            <SkeletonBar className="h-4 w-3/4" />
            <SkeletonBar className="h-3.5 w-1/2" />
          </div>
          <div className="flex items-center justify-between gap-3 pt-1">
            <SkeletonBar className="h-5 w-24" />
            <SkeletonBar className="h-9 w-28 rounded-xl" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function ProductGridSkeleton() {
  return (
    <div
      className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4"
      role="status"
      aria-label="Loading store products"
    >
      {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
        <div
          key={i}
          className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-3 space-y-3"
        >
          <SkeletonBar className="w-full aspect-square rounded-xl" />
          <SkeletonBar className="h-4 w-4/5" />
          <SkeletonBar className="h-3.5 w-1/2" />
          <SkeletonBar className="h-8 w-full rounded-xl" />
        </div>
      ))}
    </div>
  );
}

export function NotificationListSkeleton() {
  return (
    <div className="space-y-3" role="status" aria-label="Loading updates">
      {[0, 1, 2, 3].map((i) => (
        <div
          key={i}
          className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-4 sm:p-5 flex items-start gap-3.5"
        >
          <SkeletonBar className="w-10 h-10 rounded-full shrink-0" />
          <div className="flex-1 space-y-2.5 min-w-0">
            <SkeletonBar className="h-4 w-44 max-w-[70%]" />
            <SkeletonBar className="h-3.5 w-full" />
            <SkeletonBar className="h-3.5 w-4/5" />
            <div className="flex gap-3 pt-1">
              <SkeletonBar className="h-3 w-16" />
              <SkeletonBar className="h-3 w-20" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export function PageLoadingSkeleton({
  variant = 'feed',
  label,
  error = false,
}: PageLoadingSkeletonProps) {
  if (variant === 'session') {
    return (
      <div
        role="status"
        aria-live="polite"
        className="min-h-[60vh] w-full bg-[var(--paper)] flex items-center justify-center p-6"
      >
        <div className="w-full max-w-sm rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-6 text-center shadow-sm space-y-4">
          <div className="mx-auto w-12 h-12 rounded-full bg-[var(--peach)] flex items-center justify-center">
            {!error ? (
              <span
                aria-hidden="true"
                className="w-6 h-6 rounded-full border-2 border-[var(--orange)] border-t-transparent animate-spin"
              />
            ) : (
              <span aria-hidden="true" className="text-lg font-bold text-[var(--orange)]">
                !
              </span>
            )}
          </div>
          <div className="space-y-1.5">
            <p className="text-sm font-bold text-[var(--ink)]">
              {label || 'Restoring your MartsPlaza session…'}
            </p>
            {!error && (
              <p className="text-xs text-[var(--muted)]">
                Preparing your workspace and latest updates.
              </p>
            )}
          </div>
        </div>
      </div>
    );
  }

  if (variant === 'workspace') {
    return (
      <div
        role="status"
        aria-label={label || 'Loading merchant workspace'}
        className="w-full max-w-6xl mx-auto px-4 sm:px-6 py-6 space-y-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-2">
            <SkeletonBar className="h-3 w-28" />
            <SkeletonBar className="h-7 w-52" />
          </div>
          <div className="flex gap-2">
            <SkeletonBar className="h-9 w-28 rounded-xl" />
            <SkeletonBar className="h-9 w-32 rounded-xl" />
          </div>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          {[0, 1, 2, 3].map((i) => (
            <div
              key={i}
              className={`rounded-2xl border p-4 space-y-3 ${
                i === 0
                  ? 'border-[var(--orange)]/30 bg-[var(--peach)]/50'
                  : 'border-[var(--line)] bg-[var(--surface)]'
              }`}
            >
              <SkeletonBar className="h-3 w-24" />
              <SkeletonBar className="h-7 w-28" />
              <SkeletonBar className="h-3 w-20" />
            </div>
          ))}
        </div>

        <div className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-5 space-y-4">
          <SkeletonBar className="h-5 w-44" />
          <div className="space-y-3">
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                className="flex items-center justify-between gap-4 py-3 border-t border-[var(--line)]"
              >
                <div className="flex items-center gap-3 flex-1 min-w-0">
                  <SkeletonBar className="w-10 h-10 rounded-xl shrink-0" />
                  <div className="space-y-2 flex-1">
                    <SkeletonBar className="h-4 w-48 max-w-[75%]" />
                    <SkeletonBar className="h-3 w-32" />
                  </div>
                </div>
                <SkeletonBar className="h-8 w-20 rounded-lg shrink-0" />
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (variant === 'list') {
    return (
      <div
        role="status"
        aria-label={label || 'Loading page'}
        className="min-h-[70vh] bg-[var(--paper)]"
      >
        <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 space-y-6">
          <div className="space-y-2">
            <SkeletonBar className="h-3 w-24" />
            <SkeletonBar className="h-8 w-56" />
            <SkeletonBar className="h-4 w-72 max-w-full" />
          </div>
          <NotificationListSkeleton />
        </div>
      </div>
    );
  }

  if (variant === 'detail') {
    return (
      <div
        role="status"
        aria-label={label || 'Loading details'}
        className="min-h-[70vh] bg-[var(--paper)]"
      >
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-6">
          <div className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-5 sm:p-8 grid grid-cols-1 md:grid-cols-2 gap-6">
            <SkeletonBar className="w-full aspect-square max-h-[380px] rounded-2xl" />
            <div className="space-y-4 py-2">
              <SkeletonBar className="h-3 w-28" />
              <SkeletonBar className="h-8 w-3/4" />
              <SkeletonBar className="h-6 w-32" />
              <div className="space-y-2 pt-2">
                <SkeletonBar className="h-3.5 w-full" />
                <SkeletonBar className="h-3.5 w-5/6" />
                <SkeletonBar className="h-3.5 w-2/3" />
              </div>
              <div className="flex gap-3 pt-4">
                <SkeletonBar className="h-11 flex-1 rounded-xl" />
                <SkeletonBar className="h-11 w-32 rounded-xl" />
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // 'feed' variant (default)
  return (
    <div
      role="status"
      aria-label={label || 'Loading MartsPlaza'}
      className="min-h-screen bg-[var(--paper)]"
    >
      {/* Top header placeholder */}
      <div className="h-[68px] border-b border-[var(--line)] bg-[var(--featured-surface)] px-4 sm:px-6 flex items-center justify-between">
        <SkeletonBar className="h-6 w-32 bg-white/15" />
        <SkeletonBar className="hidden md:block h-10 w-80 rounded-full bg-white/15" />
        <div className="flex items-center gap-2.5">
          <SkeletonBar className="h-8 w-8 rounded-full bg-white/15" />
          <SkeletonBar className="h-8 w-8 rounded-full bg-white/15" />
        </div>
      </div>

      {/* 3-column marketplace skeleton */}
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-6 grid grid-cols-1 md:grid-cols-[210px_minmax(0,1fr)] lg:grid-cols-[210px_minmax(0,1fr)_280px] gap-6">
        {/* Left rail */}
        <div className="hidden md:block space-y-2">
          <SkeletonBar className="h-3 w-28 mb-3" />
          {[0, 1, 2, 3, 4].map((i) => (
            <SkeletonBar key={i} className="h-9 w-full rounded-lg" />
          ))}
        </div>

        {/* Center feed */}
        <div className="space-y-5">
          <div className="rounded-2xl border border-[var(--line)] bg-[var(--peach)]/50 p-4 flex items-center justify-between gap-4">
            <div className="space-y-2 flex-1">
              <SkeletonBar className="h-4 w-48" />
              <SkeletonBar className="h-3 w-64 max-w-full" />
            </div>
            <SkeletonBar className="h-9 w-28 rounded-xl shrink-0" />
          </div>

          {[0, 1].map((card) => (
            <div
              key={card}
              className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-4 space-y-4"
            >
              <div className="flex items-center gap-3">
                <SkeletonBar className="w-10 h-10 rounded-full shrink-0" />
                <div className="space-y-1.5 flex-1">
                  <SkeletonBar className="h-4 w-36" />
                  <SkeletonBar className="h-3 w-24" />
                </div>
              </div>
              <SkeletonBar className="w-full h-64 rounded-xl" />
              <div className="flex items-center justify-between gap-3">
                <SkeletonBar className="h-5 w-28" />
                <SkeletonBar className="h-9 w-28 rounded-xl" />
              </div>
            </div>
          ))}
        </div>

        {/* Right discovery rail */}
        <div className="hidden lg:block space-y-4">
          <div className="rounded-2xl bg-[var(--featured-surface)] p-5 space-y-3">
            <SkeletonBar className="h-3 w-24 bg-white/15" />
            <SkeletonBar className="h-6 w-4/5 bg-white/20" />
            <SkeletonBar className="h-3.5 w-full bg-white/15" />
          </div>
          <div className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-4 space-y-3">
            <SkeletonBar className="h-4 w-32" />
            {[0, 1, 2].map((i) => (
              <div key={i} className="flex items-center gap-3">
                <SkeletonBar className="w-9 h-9 rounded-full shrink-0" />
                <div className="space-y-1.5 flex-1">
                  <SkeletonBar className="h-3.5 w-28" />
                  <SkeletonBar className="h-3 w-20" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
