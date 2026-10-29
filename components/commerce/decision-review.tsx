'use client';
import { useRef, useState, type FormEvent } from 'react';
import { isAxiosError } from 'axios';
import api from '@/config/axiosConfig';
import styles from './checkout.module.css';
export type HumanDecision = {
  id: string;
  version: string;
  state: 'review_window' | 'review_requested' | 'under_review' | 'decision_ready';
  reason: string;
  decided_at: string;
  review_until: string;
  can_request_review: boolean;
  outcomes: Record<string, 'refund_without_return' | 'return_for_refund' | 'keep_without_refund'>;
  reviews: {
    id: string;
    author: 'buyer' | 'seller';
    state: 'pending' | 'review_accepted' | 'review_rejected';
    reason: string;
    assessment_reason: string | null;
  }[];
};
const labels = {
  refund_without_return: 'Refund without return',
  return_for_refund: 'Return for refund',
  keep_without_refund: 'Keep items without refund',
};
export default function DecisionReview({
  orderId,
  caseId,
  data: currentDecision,
  items,
  merchant,
  disabled,
  onLockChange,
  onRefresh,
}: {
  orderId: string;
  caseId: string;
  data: HumanDecision;
  items: {
    item_id: string;
    product_name: string;
    variant_name: string;
    quantity: string;
    unit_name: string;
  }[];
  merchant: boolean;
  disabled: boolean;
  onLockChange: (value: boolean) => void;
  onRefresh: () => Promise<unknown>;
}) {
  const [reviewed, setReviewed] = useState<HumanDecision | null>(null);
  const data = reviewed ?? currentDecision;
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const reason = drafts[data.id] ?? '';
  const [ackVersion, setAckVersion] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const command = useRef<{ url: string; body: object; decisionId: string } | null>(null);
  const inFlight = useRef(false);
  const mine = data.reviews.find((r) => r.author === (merchant ? 'seller' : 'buyer'));
  async function submit(event?: FormEvent) {
    event?.preventDefault();
    if (inFlight.current) return;
    if (!command.current) {
      if (ackVersion !== data.version || reason.trim().length < 20) return;
      setReviewed(data);
      command.current = {
        decisionId: data.id,
        url: `/api/v1/commerce/orders/${orderId}/disputes/${caseId}/decision-reviews`,
        body: {
          client_id: crypto.randomUUID(),
          expected_version: data.version,
          reason: reason.trim(),
          evidence_ids: [],
        },
      };
    }
    inFlight.current = true;
    setBusy(true);
    setPending(true);
    onLockChange(true);
    setMessage('');
    const decisionId = command.current.decisionId;
    try {
      await api.post(command.current.url, command.current.body);
      command.current = null;
      setPending(false);
      onLockChange(false);
      setDrafts((previous) => ({ ...previous, [decisionId]: '' }));
      setReviewed(null);
      setAckVersion(null);
      setMessage(
        'Your review request is recorded. Check the current decision and review status below.'
      );
      try {
        await onRefresh();
      } catch {
        setMessage('Your review request was recorded. Refresh for its latest status.');
      }
    } catch (error) {
      const status = isAxiosError(error) ? error.response?.status : undefined;
      if (status && status >= 400 && status < 500 && status !== 408 && status !== 429) {
        command.current = null;
        setReviewed(null);
        setPending(false);
        onLockChange(false);
        setAckVersion(null);
        setMessage(
          'The request was not accepted. Review the current decision and its original deadline.'
        );
        void onRefresh().catch(() => undefined);
      } else setMessage('The result is uncertain. Retry the same review request safely.');
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  }
  return (
    <section aria-label="Human decision and review" className={styles.notice}>
      <h3 className="font-bold">Human support decision</h3>
      <p>{data.reason}</p>
      <ul>
        {items.map((item) => (
          <li key={item.item_id}>
            {item.product_name} · {item.variant_name} · {item.quantity} {item.unit_name}:{' '}
            <strong>{labels[data.outcomes[item.item_id]] ?? 'Decision needs review'}</strong>
          </li>
        ))}
      </ul>
      <p>
        Original review deadline:{' '}
        <time dateTime={data.review_until}>{new Date(data.review_until).toLocaleString()}</time>.
      </p>
      <p>
        {data.state === 'under_review'
          ? 'New evidence review accepted. Funds remain held until human review is resolved.'
          : data.state === 'review_requested'
            ? 'Review requested. Funds remain held while support assesses it.'
            : data.state === 'review_window'
              ? 'The 48-hour decision review window is open. Affected funds remain held.'
              : 'The review window has elapsed. Any refund, return or release still requires verified processing.'}
      </p>
      <p>
        No bank credit, refund or release is confirmed by this decision. Add relevant photos or
        statements to the case, then explicitly request review here. Uploading a photo alone does
        not submit a review request.
      </p>
      {data.reviews.map((review) => (
        <p key={review.id}>
          {review.author === 'buyer' ? 'Buyer' : 'Merchant'} review:{' '}
          {review.state === 'pending'
            ? 'Awaiting assessment'
            : review.state === 'review_accepted'
              ? 'Accepted for human review'
              : 'Review declined; original deadline unchanged'}
          . {review.reason}
          {review.assessment_reason && <span> Human assessment: {review.assessment_reason}</span>}
        </p>
      ))}
      {data.can_request_review && !mine && (
        <form onSubmit={submit} className="space-y-3">
          <label htmlFor={`new-evidence-${caseId}`}>New evidence or context for review</label>
          <textarea
            id={`new-evidence-${caseId}`}
            className="block w-full rounded-lg border border-[var(--line)] bg-[var(--surface)] p-3"
            required
            minLength={20}
            maxLength={8000}
            disabled={disabled || busy || pending}
            value={reason}
            onChange={(event) => {
              const value = event.target.value;
              setDrafts((previous) => ({ ...previous, [data.id]: value }));
              setAckVersion(null);
            }}
          />
          <label className="flex gap-2">
            <input
              type="checkbox"
              checked={ackVersion === data.version}
              disabled={disabled || busy || pending}
              onChange={(event) => setAckVersion(event.target.checked ? data.version : null)}
            />
            I have new evidence or context and reviewed this decision and its deadline.
          </label>
          <button
            type="submit"
            className={styles.link}
            disabled={disabled || busy || pending || ackVersion !== data.version}
          >
            Request decision review
          </button>
        </form>
      )}
      {pending && !busy && (
        <button type="button" className={styles.link} onClick={() => void submit()}>
          Retry same decision review
        </button>
      )}
      {message && <p role="status">{message}</p>}
    </section>
  );
}
