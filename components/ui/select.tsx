'use client';

import type { ComponentPropsWithRef } from 'react';
import { twMerge } from 'tailwind-merge';

/** Native selection semantics, shared defaults, and screen-specific style overrides. */
export function Select({ className, ...props }: ComponentPropsWithRef<'select'>) {
  return (
    <select
      className={twMerge(
        'disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--orange)]',
        !className &&
          'rounded-lg border border-[var(--line)] bg-[var(--surface)] px-3 py-2 text-[var(--ink)]',
        className
      )}
      {...props}
    />
  );
}
