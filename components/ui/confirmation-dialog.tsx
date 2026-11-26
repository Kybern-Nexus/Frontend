'use client';

import { useId, useRef, useState, type ReactNode } from 'react';
import Modal from '../modal/modal';
import { InlineAlert } from './inline-alert';

type Props = {
  open: boolean;
  title: string;
  description: ReactNode;
  confirmLabel: string;
  cancelLabel?: string;
  pendingLabel?: string;
  destructive?: boolean;
  busy?: boolean;
  error?: ReactNode;
  icon?: ReactNode;
  onCancel: () => void;
  onConfirm: () => void | Promise<void>;
};

export function ConfirmationDialog({ open, ...props }: Props) {
  return open ? <ConfirmationContent {...props} /> : null;
}

function ConfirmationContent({
  title,
  description,
  confirmLabel,
  cancelLabel = 'Cancel',
  pendingLabel = 'Please wait…',
  destructive = false,
  busy = false,
  error,
  icon,
  onCancel,
  onConfirm,
}: Omit<Props, 'open'>) {
  const id = useId();
  const locked = useRef(false);
  const [submitting, setSubmitting] = useState(false);
  const [failure, setFailure] = useState('');
  const pending = busy || submitting;
  const dismiss = () => {
    if (!pending && !locked.current) onCancel();
  };
  async function confirm() {
    if (pending || locked.current) return;
    locked.current = true;
    setSubmitting(true);
    setFailure('');
    try {
      await onConfirm();
    } catch {
      setFailure('Could not complete this action. Please try again.');
    } finally {
      locked.current = false;
      setSubmitting(false);
    }
  }
  return (
    <Modal
      labelledBy={`${id}-title`}
      describedBy={`${id}-description`}
      onDismiss={dismiss}
      className="z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-[2px]"
    >
      <div
        aria-busy={pending}
        className="max-h-[85dvh] w-full max-w-md overflow-y-auto rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-6 text-[var(--ink)] shadow-2xl"
      >
        {icon && (
          <div aria-hidden="true" className="mb-4 text-[var(--orange)]">
            {icon}
          </div>
        )}
        <h2 id={`${id}-title`} className="text-lg font-extrabold">
          {title}
        </h2>
        <div id={`${id}-description`} className="mt-2 text-sm leading-relaxed text-[var(--muted)]">
          {description}
        </div>
        {(error || failure) && (
          <InlineAlert className="mt-4 text-sm text-[var(--red)]">{error || failure}</InlineAlert>
        )}
        <div className="mt-6 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
          <button
            type="button"
            disabled={pending}
            onClick={dismiss}
            className="rounded-xl border border-[var(--line)] px-4 py-2.5 text-xs font-semibold disabled:opacity-50"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            disabled={pending}
            onClick={() => void confirm()}
            className={`rounded-xl px-4 py-2.5 text-xs font-bold disabled:opacity-50 ${destructive ? 'bg-[var(--red)] text-white' : 'bg-[var(--action-bg)] text-[var(--action-text)]'}`}
          >
            {pending ? pendingLabel : confirmLabel}
          </button>
        </div>
      </div>
    </Modal>
  );
}
