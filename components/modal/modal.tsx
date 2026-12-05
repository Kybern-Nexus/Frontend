'use client';
import { useLayoutEffect, useRef, type ReactNode } from 'react';

/** Browser modal semantics: background inertness, focus containment and Escape. */
export default function Modal({
  children,
  labelledBy,
  label,
  describedBy,
  onDismiss,
  className,
  padding = 0,
}: {
  children: ReactNode;
  labelledBy?: string;
  label?: string;
  describedBy?: string;
  onDismiss: () => void;
  className: string;
  padding?: number;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const backdropPointerDown = useRef(false);
  useLayoutEffect(() => {
    const element = dialog.current;
    const previous = document.activeElement;
    if (element && !element.open) element.showModal();
    return () => {
      if (element?.open) element.close();
      if (previous instanceof HTMLElement && previous.isConnected)
        previous.focus({ preventScroll: true });
    };
  }, []);
  return (
    <dialog
      ref={dialog}
      aria-labelledby={labelledBy}
      aria-label={label}
      aria-describedby={describedBy}
      tabIndex={-1}
      className={`backdrop:bg-transparent ${className}`}
      style={{
        position: 'fixed',
        inset: 0,
        width: '100%',
        maxWidth: 'none',
        height: '100dvh',
        maxHeight: 'none',
        margin: 0,
        border: 0,
        padding,
        color: 'inherit',
      }}
      onKeyDown={(event) => {
        if (event.key !== 'Tab') return;
        const root = event.currentTarget;
        const controls = Array.from(
          root.querySelectorAll<HTMLElement>(
            'a[href], button, input, select, textarea, summary, [tabindex], [contenteditable="true"]'
          )
        ).filter(
          (node) =>
            node.tabIndex >= 0 &&
            !node.matches(':disabled') &&
            !node.closest('[hidden], [inert], [aria-hidden="true"]') &&
            node.getClientRects().length > 0
        );
        const first = controls[0];
        const last = controls.at(-1);
        const current = document.activeElement;
        if (
          !first ||
          !controls.includes(current as HTMLElement) ||
          (event.shiftKey && current === first) ||
          (!event.shiftKey && current === last)
        ) {
          event.preventDefault();
          (event.shiftKey ? last : first)?.focus();
          if (!first) root.focus();
        }
      }}
      onCancel={(event) => {
        event.preventDefault();
        onDismiss();
      }}
      onMouseDown={(event) => {
        backdropPointerDown.current = event.target === event.currentTarget;
      }}
      onClick={(event) => {
        if (backdropPointerDown.current && event.target === event.currentTarget) onDismiss();
        backdropPointerDown.current = false;
      }}
    >
      {children}
    </dialog>
  );
}
