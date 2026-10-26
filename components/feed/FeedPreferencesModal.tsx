'use client';
import { useEffect, useRef } from 'react';
import { Sparkles, X } from 'lucide-react';
import Link from 'next/link';
import DiscoveryPreferencesForm from './DiscoveryPreferencesForm';
import styles from './discovery-preferences.module.css';
export default function FeedPreferencesModal({
  isOpen,
  onClose,
}: {
  isOpen: boolean;
  onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (isOpen && !dialog.current?.open) dialog.current?.showModal();
  }, [isOpen]);
  if (!isOpen) return null;
  return (
    <dialog
      ref={dialog}
      className={styles.dialog}
      aria-labelledby="feed-pref-title"
      onCancel={onClose}
      onClose={onClose}
    >
      <div className={styles.content}>
        <button type="button" className={styles.close} aria-label="Close dialog" onClick={onClose}>
          <X size={20} />
        </button>
        <div className={styles.heading}>
          <Sparkles size={22} aria-hidden="true" />
          <h2 id="feed-pref-title">A feed that feels more like you.</h2>
        </div>
        <p className={styles.copy}>
          Explore your interests, choose a location or keep things open to the whole market.
        </p>
        <DiscoveryPreferencesForm onDone={onClose} />
        <p className="mt-6">
          <Link href="/account/preferences" className={styles.link}>
            Manage preferences in your account
          </Link>
        </p>
      </div>
    </dialog>
  );
}
