'use client';

import { useRef, useState, type FormEvent } from 'react';
import { isAxiosError } from 'axios';
import api from '@/config/axiosConfig';
import styles from './checkout.module.css';

export type EvidencePhoto = {
  id: string;
  media_type: 'image/webp';
  width: number;
  height: number;
  byte_length: number;
};
export type PhotoLimits = {
  max_upload_bytes: number;
  photos_per_case: number;
  photos_per_order: number;
  accepted_types: string[];
};

export default function DisputeEvidence({
  orderId,
  caseId,
  limits,
  disabled,
  onRefresh,
  onLockChange,
}: {
  orderId: string;
  caseId: string;
  limits: PhotoLimits;
  disabled: boolean;
  onRefresh: () => Promise<unknown>;
  onLockChange: (locked: boolean) => void;
}) {
  const [file, setFile] = useState<File | null>(null);
  const [message, setMessage] = useState('');
  const [pending, setPending] = useState(false);
  const [busy, setBusy] = useState(false);
  const command = useRef<{ path: string; file: File } | null>(null);
  const inFlight = useRef(false);
  const picker = useRef<HTMLInputElement>(null);
  async function upload(event?: FormEvent) {
    event?.preventDefault();
    if (inFlight.current) return;
    if (!command.current) {
      if (!file) return;
      if (!limits.accepted_types.includes(file.type) || file.size > limits.max_upload_bytes) {
        setMessage('Choose a JPEG, PNG or WebP within the photo size limit.');
        return;
      }
      command.current = {
        path: `/api/v1/commerce/orders/${orderId}/disputes/${caseId}/evidence/${crypto.randomUUID()}`,
        file,
      };
    }
    inFlight.current = true;
    setBusy(true);
    setPending(true);
    onLockChange(true);
    setMessage('');
    try {
      await api.post(command.current.path, command.current.file, {
        headers: { 'Content-Type': command.current.file.type },
      });
      command.current = null;
      setPending(false);
      onLockChange(false);
      setFile(null);
      if (picker.current) picker.current.value = '';
      setMessage(
        'Evidence photo recorded privately. It does not decide a refund or reset the discussion deadline.'
      );
      try {
        await onRefresh();
      } catch {
        setMessage('Your photo was recorded. Refresh the case to see it.');
      }
    } catch (error) {
      const status = isAxiosError(error) ? error.response?.status : undefined;
      if (status && status >= 400 && status < 500 && status !== 408 && status !== 429) {
        command.current = null;
        setPending(false);
        onLockChange(false);
        setMessage(
          status === 413
            ? 'This photo is too large. Choose a smaller photo.'
            : status === 409
              ? 'The photo was not accepted. The case or order may have reached its photo limit.'
              : 'The photo was not accepted. Check the file and refresh the case before trying again.'
        );
      } else setMessage('The upload result is uncertain. Retry this same photo safely.');
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  }
  return (
    <section aria-label="Private case photo evidence" className={styles.notice}>
      <h3 className="font-bold">Add photo evidence</h3>
      <p>
        Photos are private to this case’s participants and encrypted in storage. JPEG, PNG or WebP,
        up to{' '}
        {limits.max_upload_bytes >= 1048576
          ? `${limits.max_upload_bytes / 1048576} MB`
          : `${Math.ceil(limits.max_upload_bytes / 1024)} KB`}{' '}
        each. Up to {limits.photos_per_case} photos per case and {limits.photos_per_order} per
        order. Camera metadata is removed. Documents and videos are not supported yet.
      </p>
      <form onSubmit={upload} className="space-y-3">
        <label htmlFor={`case-photo-${caseId}`}>Evidence photo</label>
        <input
          ref={picker}
          id={`case-photo-${caseId}`}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          disabled={disabled || pending || busy}
          onChange={(event) => {
            setFile(event.target.files?.[0] ?? null);
            setMessage('');
          }}
          className="block w-full min-w-0 max-w-full"
        />
        <p>
          Keep bank details out of photos. Uploading does not authorize payment, refund or release.
        </p>
        <button
          type="submit"
          className={styles.link}
          disabled={disabled || pending || busy || !file}
        >
          Upload evidence photo
        </button>
      </form>
      {pending && !busy && (
        <button type="button" className={styles.link} onClick={() => void upload()}>
          Retry same evidence photo
        </button>
      )}
      {message && <p role="status">{message}</p>}
    </section>
  );
}
