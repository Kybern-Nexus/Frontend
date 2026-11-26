'use client';

import { useEffect, useId, useRef, type ButtonHTMLAttributes, type ReactNode } from 'react';

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  trigger: (props: ButtonHTMLAttributes<HTMLButtonElement>) => ReactNode;
  children: ReactNode;
  className?: string;
};

/** Disclosure for navigation/actions. Children retain native link/button semantics. */
export function Dropdown({ open, onOpenChange, trigger, children, className = 'relative' }: Props) {
  const root = useRef<HTMLDivElement>(null);
  const id = useId();
  const focusTrigger = () =>
    root.current?.querySelector<HTMLButtonElement>(':scope > button')?.focus();

  useEffect(() => {
    if (!open) return;
    const dismiss = (event: PointerEvent | FocusEvent) => {
      if (event.target instanceof Node && !root.current?.contains(event.target))
        onOpenChange(false);
    };
    document.addEventListener('pointerdown', dismiss);
    document.addEventListener('focusin', dismiss);
    return () => {
      document.removeEventListener('pointerdown', dismiss);
      document.removeEventListener('focusin', dismiss);
    };
  }, [open, onOpenChange]);

  return (
    <div
      ref={root}
      className={className}
      onKeyDown={(event) => {
        if (event.key === 'Escape' && open) {
          event.preventDefault();
          onOpenChange(false);
          focusTrigger();
        }
        if (event.key === 'ArrowDown' && event.target === root.current?.firstElementChild) {
          event.preventDefault();
          onOpenChange(true);
          requestAnimationFrame(() =>
            root.current
              ?.querySelector<HTMLElement>(
                '[data-dropdown-content] a[href], [data-dropdown-content] button:not(:disabled)'
              )
              ?.focus()
          );
        }
      }}
    >
      {trigger({
        type: 'button',
        'aria-expanded': open,
        'aria-controls': open ? id : undefined,
        onClick: () => onOpenChange(!open),
      })}
      {open && (
        <div id={id} data-dropdown-content>
          {children}
        </div>
      )}
    </div>
  );
}
