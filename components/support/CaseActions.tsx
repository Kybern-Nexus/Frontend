'use client';

import { useEffect, useId, useState, type FormEvent } from 'react';
import { isAxiosError } from 'axios';
import api from '@/config/axiosConfig';
import type { DisputeCard } from '@/components/commerce/item-disputes';
import styles from '@/components/commerce/checkout.module.css';
import own from './CaseActions.module.css';
import CustomSelect from '../ui/customSelect';

type Outcome = 'refund_without_return' | 'return_for_refund' | 'keep_without_refund';
type Snapshot = DisputeCard & { case_version: string; requires_return_resolution?: boolean };
type Pending = { url: string; body: object; label: string };
const outcomes: { value: Outcome; label: string }[] = [
  { value: 'refund_without_return', label: 'Refund without return' },
  { value: 'return_for_refund', label: 'Return for refund' },
  { value: 'keep_without_refund', label: 'Keep items without refund' },
];

export default function CaseActions({
  data,
  permissions,
  onRefresh,
  onLock,
  readUnavailable = false,
}: {
  readUnavailable?: boolean;
  data: Snapshot;
  permissions: string[];
  onRefresh: () => Promise<unknown>;
  onLock: (locked: boolean) => void;
}) {
  useEffect(() => () => onLock(false), [onLock]);
  const formId = useId();
  const [choices, setChoices] = useState<Record<string, string>>({});
  const [reason, setReason] = useState('');
  const [acknowledgedVersion, setAcknowledgedVersion] = useState<string | null>(null);
  const [reviewAcknowledgements, setReviewAcknowledgements] = useState<Record<string, string>>({});
  const [returnHandling, setReturnHandling] = useState('');
  const [assessments, setAssessments] = useState<
    Record<string, { action: string; reason: string }>
  >({});
  const [pending, setPending] = useState<Pending | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [uncertain, setUncertain] = useState(false);
  const current = data.human_decision;
  const reviews = current?.reviews.filter((review) => review.state === 'pending') ?? [];
  const canDecide =
    permissions.includes('cases.decide') &&
    (!current
      ? data.state === 'awaiting_support' ||
        data.support_requested ||
        data.financial_review_required
      : (current.state === 'under_review' && reviews.length === 0) ||
        Boolean(data.requires_return_resolution));

  async function deliver(command: Pending) {
    setBusy(true);
    setMessage('');
    setPending(command);
    onLock(true);
    try {
      await api.post(command.url, command.body);
      setPending(null);
      setAcknowledgedVersion(null);
      setReviewAcknowledgements({});
      setUncertain(false);
      onLock(false);
      setMessage(`${command.label} recorded. This does not confirm a refund or release of funds.`);
      if (command.label === 'Decision') {
        setChoices({});
        setReason('');
        setReturnHandling('');
      } else setAssessments({});
      await onRefresh().catch(() => undefined);
    } catch (error) {
      const status = isAxiosError(error) ? error.response?.status : undefined;
      const definitive = status !== undefined && [400, 401, 403, 404, 409, 422].includes(status);
      if (definitive) {
        setPending(null);
        setAcknowledgedVersion(null);
        setReviewAcknowledgements({});
        setUncertain(false);
        onLock(false);
      } else setUncertain(true);
      const detail =
        isAxiosError(error) && typeof error.response?.data?.detail === 'string'
          ? error.response.data.detail
          : 'The outcome could not be confirmed.';
      setMessage(
        definitive ? detail : `${detail} Retry the same command before starting another action.`
      );
      if (definitive) await onRefresh().catch(() => undefined);
    } finally {
      setBusy(false);
    }
  }
  function decide(event: FormEvent) {
    event.preventDefault();
    if (readUnavailable || pending || acknowledgedVersion !== data.case_version) return;
    void deliver({
      url: `/api/v1/support/cases/${data.id}/decisions`,
      label: 'Decision',
      body: {
        client_id: crypto.randomUUID(),
        expected_version: acknowledgedVersion,
        outcomes: Object.fromEntries(
          data.items.map((item) => [item.item_id, choices[item.item_id]])
        ),
        reason,
        ...(returnHandling ? { return_resolution: returnHandling } : {}),
      },
    });
  }
  function assess(event: FormEvent, reviewId: string) {
    event.preventDefault();
    if (readUnavailable || pending) return;
    const value = assessments[reviewId];
    if (!value?.action || reviewAcknowledgements[reviewId] !== data.case_version) return;
    void deliver({
      url: `/api/v1/support/cases/${data.id}/reviews/${reviewId}`,
      label: 'Review assessment',
      body: {
        client_id: crypto.randomUUID(),
        expected_version: reviewAcknowledgements[reviewId],
        action: value.action,
        reason: value.reason,
      },
    });
  }
  const locked = busy || pending !== null || readUnavailable;
  return (
    <div className={styles.stack} aria-label="Staff case actions">
      {message && <p role={uncertain ? 'alert' : 'status'}>{message}</p>}
      {pending && uncertain && (
        <button className={styles.button} disabled={busy} onClick={() => void deliver(pending)}>
          Retry same {pending.label.toLowerCase()}
        </button>
      )}
      {acknowledgedVersion && acknowledgedVersion !== data.case_version && (
        <p role="status">
          Case activity changed. Review the latest discussion and evidence, then confirm again.
        </p>
      )}
      {canDecide && (
        <form onSubmit={decide} className={styles.form} aria-label="Record support decision">
          <h3>{current ? 'Record a revised decision' : 'Record a case decision'}</h3>
          <p className={styles.caption}>
            Choose an outcome for every affected quantity after reviewing the discussion and
            evidence. Participants retain their review window; financial execution is separate.
          </p>
          <fieldset disabled={locked}>
            {data.items.map((item, itemIndex) => (
              <div key={item.item_id} className={own.itemField}>
                <label htmlFor={`${formId}-outcome-${itemIndex}`}>
                  {item.product_name} · {item.variant_name} · {item.quantity} {item.unit_name}
                </label>
                <CustomSelect
                  label="Choose an outcome"
                  value={choices[item.item_id] ?? ''}
                  required
                  options={outcomes.map((option) => ({
                    value: option.value,
                    label: option.label,
                  }))}
                  onChange={(value) =>
                    setChoices((old) => ({
                      ...old,
                      [item.item_id]: value,
                    }))
                  }
                />
              </div>
            ))}
            {current && (
              <div className={own.itemField}>
                <label htmlFor={`${formId}-return`}>Return handling</label>
                <CustomSelect
                  label="Return Handling"
                  value={returnHandling}
                  required={data.requires_return_resolution}
                  options={[
                    {
                      value: '',
                      label: 'Keep existing return handling',
                    },
                    {
                      value: 'accept_received_return',
                      label: 'Accept the verified received return',
                    },
                    {
                      value: 'waive_return',
                      label: 'Waive return and refund without return',
                    },
                    {
                      value: 'replace_arrangements',
                      label: 'Require replacement return arrangements',
                    },
                  ]}
                  onChange={(value) => setReturnHandling(value)}
                />
              </div>
            )}
            <label htmlFor={`${formId}-rationale`}>Decision rationale</label>
            <textarea
              id={`${formId}-rationale`}
              className={own.rationale}
              required
              minLength={10}
              maxLength={8000}
              value={reason}
              onChange={(event) => setReason(event.target.value)}
            />
            <label className={own.confirmation}>
              <input
                type="checkbox"
                required
                checked={acknowledgedVersion === data.case_version}
                onChange={(event) =>
                  setAcknowledgedVersion(event.target.checked ? data.case_version : null)
                }
              />
              I reviewed the evidence and all affected quantities.
            </label>
          </fieldset>
          <button
            className={styles.button}
            disabled={locked || acknowledgedVersion !== data.case_version}
          >
            Record decision
          </button>
        </form>
      )}
      {permissions.includes('cases.review') &&
        reviews.map((review, index) => (
          <form
            key={review.id}
            className={styles.form}
            aria-label={`Assess ${review.author} review request`}
            onSubmit={(event) => assess(event, review.id)}
          >
            <h3>Review request from the {review.author}</h3>
            <p style={{ whiteSpace: 'pre-wrap' }}>{review.reason}</p>
            <fieldset disabled={locked}>
              <label htmlFor={`${formId}-assessment-action-${index}`}>Review assessment</label>
              <CustomSelect
                label="Choose an assessment"
                value={assessments[review.id]?.action ?? ''}
                required
                options={[
                  { value: '', label: 'Choose an assessment' },
                  {
                    value: 'review_accepted',
                    label: 'Accept for reconsideration',
                  },
                  {
                    value: 'review_rejected',
                    label: 'Reject review request',
                  },
                ]}
                onChange={(value) =>
                  setAssessments((old) => ({
                    ...old,
                    [review.id]: {
                      reason: old[review.id]?.reason ?? '',
                      action: value,
                    },
                  }))
                }
              />
              <label htmlFor={`${formId}-assessment-${index}`}>Assessment rationale</label>
              <textarea
                id={`${formId}-assessment-${index}`}
                className={own.rationale}
                required
                minLength={10}
                maxLength={8000}
                value={assessments[review.id]?.reason ?? ''}
                onChange={(event) =>
                  setAssessments((old) => ({
                    ...old,
                    [review.id]: {
                      action: old[review.id]?.action ?? '',
                      reason: event.target.value,
                    },
                  }))
                }
              />
              <label className={own.confirmation}>
                <input
                  type="checkbox"
                  required
                  checked={reviewAcknowledgements[review.id] === data.case_version}
                  onChange={(event) =>
                    setReviewAcknowledgements((old) => ({
                      ...old,
                      [review.id]: event.target.checked ? data.case_version : '',
                    }))
                  }
                />
                I reviewed the submitted context and evidence.
              </label>
            </fieldset>
            <button
              className={styles.button}
              disabled={locked || reviewAcknowledgements[review.id] !== data.case_version}
            >
              Record review assessment
            </button>
          </form>
        ))}
    </div>
  );
}
