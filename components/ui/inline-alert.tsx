import type { HTMLAttributes } from 'react';
import { twMerge } from 'tailwind-merge';

type Props = HTMLAttributes<HTMLElement> & {
  as?: 'div' | 'p' | 'span';
  variant?: 'error' | 'success' | 'warning' | 'info';
};

/** Persistent feedback; keep financial/form errors next to their action. */
export function InlineAlert({
  as: Tag = 'div',
  variant = 'error',
  className,
  role,
  ...props
}: Props) {
  return (
    <Tag
      role={role ?? (variant === 'error' || variant === 'warning' ? 'alert' : 'status')}
      className={twMerge(
        !className && 'rounded-xl px-4 py-3 text-sm',
        !className &&
          {
            error: 'bg-[var(--red-soft)] text-[var(--red)]',
            warning: 'bg-[var(--peach)] text-[var(--ink)]',
            success: 'bg-[var(--green-soft)] text-[var(--ink)]',
            info: 'bg-[var(--surface)] text-[var(--ink)]',
          }[variant],
        className
      )}
      {...props}
    />
  );
}
