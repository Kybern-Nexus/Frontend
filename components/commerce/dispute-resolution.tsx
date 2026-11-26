'use client';

import { Select } from '@/components/ui/select';

import { useRef, useState, type FormEvent } from 'react';
import { isAxiosError } from 'axios';
import api from '@/config/axiosConfig';
import styles from './checkout.module.css';

const outcomes = {
  refund_without_return: 'Refund affected quantities without a return',
  return_for_refund: 'Return affected quantities for a refund',
  keep_without_refund: 'Keep the affected items without a refund',
};
type Outcome = keyof typeof outcomes;
export type Resolution = {
  id: string;
  outcome: Outcome;
  proposed_by: 'buyer' | 'seller';
  created_at: string;
  accepted_at: string | null;
  stale: boolean;
  state: 'proposed' | 'agreed_pending_execution';
};
type Command = {
  url: string;
  body: object;
  kind: 'propose' | 'accept';
  reviewed: Resolution | null;
};

export default function DisputeResolution({
  orderId,
  caseId,
  resolution,
  merchant,
  disabled,
  onLockChange,
  onRefresh,
  readOnly = false,
  settled = false,
}: {
  orderId: string;
  caseId: string;
  resolution: Resolution | null;
  merchant: boolean;
  disabled: boolean;
  onLockChange: (value: boolean) => void;
  onRefresh: () => Promise<unknown>;
  readOnly?: boolean;
  settled?: boolean;
}) {
  const [outcome, setOutcome] = useState<Outcome>('refund_without_return');
  const [ackFor, setAckFor] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState('');
  const [reviewed, setReviewed] = useState<Resolution | null>(null);
  const [confirmed, setConfirmed] = useState<Resolution | null>(null);
  const [confirmedAgainst, setConfirmedAgainst] = useState<Resolution | null>(null);
  const command = useRef<Command | null>(null);
  const inFlight = useRef(false);
  const displayed =
    reviewed ?? (confirmed && confirmedAgainst === resolution ? confirmed : resolution);
  const agreed = displayed?.state === 'agreed_pending_execution';
  const own = displayed?.proposed_by === (merchant ? 'seller' : 'buyer');
  const blocked = busy || pending || disabled || settled;
  const base = `/api/v1/commerce/orders/${orderId}/disputes/${caseId}/resolutions`;

  async function send(next?: Command) {
    if (inFlight.current) return;
    command.current ??= next ?? null;
    if (!command.current) return;
    setReviewed(command.current.reviewed);
    inFlight.current = true;
    setBusy(true);
    setPending(true);
    onLockChange(true);
    setMessage('');
    try {
      const kind = command.current.kind;
      const result = await api.post<Resolution>(command.current.url, command.current.body);
      setConfirmed(result.data);
      setConfirmedAgainst(resolution);
      setReviewed(null);
      command.current = null;
      setPending(false);
      onLockChange(false);
      setAckFor(null);
      setMessage(
        kind === 'accept'
          ? 'Resolution explicitly agreed. Processing remains pending; no funds have moved.'
          : 'Resolution proposed. It needs the other participant’s explicit acceptance.'
      );
      try {
        await onRefresh();
      } catch {
        setMessage('Your action was recorded. Refresh the case for its latest status.');
      }
    } catch (error) {
      const status = isAxiosError(error) ? error.response?.status : undefined;
      if (status && status >= 400 && status < 500 && status !== 408 && status !== 429) {
        command.current = null;
        setReviewed(null);
        setConfirmed(null);
        setPending(false);
        onLockChange(false);
        setAckFor(null);
        setMessage(
          'The action was not accepted. Review the latest case activity and resolution proposal.'
        );
        void onRefresh().catch(() => undefined);
      } else setMessage('The result is uncertain. Retry the same resolution action safely.');
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  }
  function propose(event: FormEvent) {
    event.preventDefault();
    void send({
      url: base,
      kind: 'propose',
      reviewed: null,
      body: { client_id: crypto.randomUUID(), outcome },
    });
  }
  return (
    <section aria-label="Case resolution" className={styles.notice}>
      <h3 className="font-bold">
        {settled
          ? 'Completed case resolution'
          : readOnly
            ? 'Earlier party resolution'
            : 'Agree on a resolution'}
      </h3>
      {readOnly && (
        <p>
          The human decision and its review workflow now govern this case. Earlier party agreements
          remain in history.
        </p>
      )}
      <p>
        This covers every affected item and quantity listed in this case. It does not change other
        order items. A chat message alone is not acceptance.
      </p>
      {displayed && (
        <div className="space-y-2">
          <h4 className="font-bold">
            {settled
              ? 'Resolution completed'
              : agreed
                ? 'Resolution agreed · processing pending'
                : 'Proposed resolution'}
          </h4>
          <strong>{outcomes[displayed.outcome]}</strong>
          <p>Proposed by the {displayed.proposed_by === 'seller' ? 'merchant' : 'buyer'}.</p>
          {!agreed && displayed.stale && (
            <p>New case activity needs a fresh proposal before acceptance.</p>
          )}
          {displayed.outcome === 'return_for_refund' && !settled && (
            <p>
              The affected goods must be returned before refund processing. Verified return receipt
              and the seller confirmation window still apply. Do not ship until return instructions
              are provided.
            </p>
          )}
          {displayed.outcome === 'refund_without_return' && (
            <p>
              Both parties agree to a refund for the affected paid quantities without requiring
              return of those goods.
            </p>
          )}
          {displayed.outcome === 'keep_without_refund' && (
            <p>
              The buyer keeps the affected goods without a refund. Recording this agreement does not
              itself release the held proceeds; verified release conditions still apply.
            </p>
          )}
          {displayed.outcome !== 'keep_without_refund' && (
            <p>
              Refund amounts must use the paid allocations, including applicable original-delivery
              shares. The refund summary shows the confirmed amount when available. Seller-fault
              provider fees are not deducted from the buyer’s refund. Return shipping follows the
              approved case terms and store policy. Bank details belong in the secure refund flow,
              not this discussion.
            </p>
          )}
          <p>
            {settled
              ? 'Outcome execution is recorded. See refund progress and order history for the financial details.'
              : 'No refund, bank credit or release is completed by this card. A proposal does not restart the original support deadline. Unresolved financial-review requirements remain in place.'}
          </p>
          {!readOnly && !agreed && !own && (
            <>
              <label className="flex gap-2">
                <input
                  type="checkbox"
                  checked={ackFor === displayed.id}
                  disabled={blocked || displayed.stale}
                  onChange={(event) => setAckFor(event.target.checked ? displayed.id : null)}
                />
                I reviewed this outcome and explicitly agree for all affected quantities in this
                case.
              </label>
              <button
                type="button"
                className={styles.link}
                disabled={blocked || displayed.stale || ackFor !== displayed.id}
                onClick={() =>
                  void send({
                    url: `${base}/${displayed.id}/accept`,
                    body: { client_id: crypto.randomUUID(), acknowledged: true },
                    kind: 'accept',
                    reviewed: displayed,
                  })
                }
              >
                Accept case resolution
              </button>
            </>
          )}
          {!readOnly && !agreed && own && (
            <p>
              Waiting for the other participant to review and accept. You cannot accept your own
              proposal.
            </p>
          )}
        </div>
      )}
      {!readOnly && !agreed && (
        <form onSubmit={propose} className="space-y-3">
          <label className="block" htmlFor={`resolution-outcome-${caseId}`}>
            Proposed outcome
          </label>
          <Select
            id={`resolution-outcome-${caseId}`}
            value={outcome}
            disabled={blocked}
            onChange={(event) => setOutcome(event.target.value as Outcome)}
          >
            {Object.entries(outcomes).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </Select>
          <button className={styles.link} type="submit" disabled={blocked}>
            {displayed ? 'Propose a new case resolution' : 'Propose case resolution'}
          </button>
        </form>
      )}
      {pending && !busy && (
        <button type="button" className={styles.link} onClick={() => void send()}>
          Retry same resolution action
        </button>
      )}
      {message && !settled && <p role="status">{message}</p>}
    </section>
  );
}
