'use client';

import { useRef, useState } from 'react';
import { isAxiosError } from 'axios';
import api from '@/config/axiosConfig';
import styles from './checkout.module.css';
import CustomSelect from '../ui/customSelect';

type Item = {
  item_id: string;
  product_name: string;
  variant_name: string;
  quantity: string;
  unit_name: string;
};
export type ReturnFlow = {
  version: string;
  state:
    | 'outcome_review_pending'
    | 'no_return_required'
    | 'arrangements_pending'
    | 'review_terms'
    | 'awaiting_return'
    | 'awaiting_seller_confirmation'
    | 'problem_reported'
    | 'refund_processing_pending'
    | 'refund_completed';
  shipping_payer?: string;
  proposal: { id: string; instructions: string; items: Item[]; stale: boolean } | null;
  accepted_at: string | null;
  return_delivery_verified_at: string | null;
  seller_confirmation_due_at: string | null;
  seller_response: { kind: 'seller_confirmed' | 'seller_problem'; reason: string | null } | null;
  can_propose: boolean;
  can_accept: boolean;
  can_confirm: boolean;
  can_report_problem: boolean;
};
const states: Record<ReturnFlow['state'], string> = {
  outcome_review_pending: 'Outcome review pending · return progress paused',
  no_return_required: 'No return required',
  arrangements_pending: 'Return arrangements pending',
  review_terms: 'Review return instructions',
  awaiting_return: 'Return instructions agreed · awaiting returned goods',
  awaiting_seller_confirmation: 'Return delivery verified · seller check pending',
  problem_reported: 'Return problem reported · affected funds remain held',
  refund_processing_pending: 'Return condition satisfied · refund processing pending',
  refund_completed: 'Refund completed',
};
type Pending = { url: string; body: object };
export default function ReturnWorkflow({
  orderId,
  caseId,
  data: current,
  items,
  merchant,
  disabled,
  onLockChange,
  onRefresh,
}: {
  orderId: string;
  caseId: string;
  data: ReturnFlow;
  items: Item[];
  merchant: boolean;
  disabled: boolean;
  onLockChange: (locked: boolean) => void;
  onRefresh: () => Promise<unknown>;
}) {
  const [reviewed, setReviewed] = useState<ReturnFlow | null>(null);
  const data = reviewed ?? current;
  const [instructions, setInstructions] = useState('');
  const [reason, setReason] = useState('');
  const [selectedResponse, setResponse] = useState<'confirm-receipt' | 'report-problem'>(
    'confirm-receipt'
  );
  const response = data.can_report_problem ? selectedResponse : 'confirm-receipt';
  const [ack, setAck] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const command = useRef<Pending | null>(null);
  const inFlight = useRef(false);
  const base = `/api/v1/commerce/orders/${orderId}/disputes/${caseId}/returns`;
  const blocked = disabled || busy || pending;
  async function send(kind?: 'propose' | 'accept' | 'response') {
    if (inFlight.current) return;
    if (!command.current) {
      if (ack !== data.version) return;
      const body = { client_id: crypto.randomUUID(), expected_version: data.version };
      if (kind === 'propose') {
        if (!data.can_propose || instructions.trim().length < 20) return;
        command.current = {
          url: base,
          body: {
            ...body,
            instructions: instructions.trim(),
            seller_covers_return: data.shipping_payer !== 'buyer',
          },
        };
      } else if (kind === 'accept' && data.can_accept && data.proposal) {
        command.current = {
          url: `${base}/${data.proposal.id}/accept`,
          body: { ...body, acknowledged: true },
        };
      } else if (kind === 'response' && data.can_confirm) {
        if (
          response === 'report-problem' &&
          (!data.can_report_problem || reason.trim().length < 20)
        )
          return;
        command.current = {
          url: `${base}/${response}`,
          body: {
            ...body,
            acknowledged: true,
            ...(response === 'report-problem' ? { reason: reason.trim() } : {}),
          },
        };
      } else return;
      setReviewed(data);
    }
    inFlight.current = true;
    setBusy(true);
    setPending(true);
    onLockChange(true);
    setMessage('');
    try {
      await api.post(command.current.url, command.current.body);
      command.current = null;
      setPending(false);
      onLockChange(false);
      setReviewed(null);
      setInstructions('');
      setReason('');
      setAck(null);
      setMessage('Return action recorded. No refund payment has been confirmed.');
      try {
        await onRefresh();
      } catch {
        setMessage('Return action recorded. Refresh to see its latest status.');
      }
    } catch (error) {
      const status = isAxiosError(error) ? error.response?.status : undefined;
      if (status && status >= 400 && status < 500 && status !== 408 && status !== 429) {
        command.current = null;
        setReviewed(null);
        setPending(false);
        onLockChange(false);
        setAck(null);
        setMessage(
          'The action was not accepted. Review the current return details and original deadline.'
        );
        void onRefresh().catch(() => undefined);
      } else setMessage('The result is uncertain. Retry the same return action safely.');
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  }
  const displayedItems = data.proposal?.items ?? items;
  return (
    <section aria-label="Return arrangements" className={styles.notice}>
      <h3 className="font-bold">Return arrangements</h3>
      <p>{states[data.state]}</p>
      <ul>
        {displayedItems.map((item) => (
          <li key={item.item_id}>
            {item.product_name} · {item.variant_name} · {item.quantity} {item.unit_name}
          </li>
        ))}
      </ul>
      <p>
        {data.shipping_payer === 'buyer'
          ? 'The buyer pays return delivery under the return policy agreed at checkout.'
          : 'The seller or responsible delivery provider covers return delivery for the affected goods. The buyer does not pay.'}
      </p>
      {data.proposal && (
        <>
          <h4 className="font-bold">
            {data.accepted_at ? 'Agreed return instructions' : 'Proposed return instructions'}
          </h4>
          <p className="whitespace-pre-wrap">{data.proposal.instructions}</p>
          {data.proposal.stale && (
            <p>Case details changed. Fresh instructions need review before acceptance.</p>
          )}
        </>
      )}
      {data.state === 'outcome_review_pending' && (
        <p>Wait for outcome review before arranging or sending returned goods.</p>
      )}
      {!data.proposal && <p>Keep the affected goods until return instructions are agreed.</p>}
      {data.return_delivery_verified_at && (
        <p>
          Return receipt recorded:{' '}
          <time dateTime={data.return_delivery_verified_at}>
            {new Date(data.return_delivery_verified_at).toLocaleString()}
          </time>
          .
        </p>
      )}
      {data.seller_confirmation_due_at ? (
        <p>
          Original seller response deadline:{' '}
          <time dateTime={data.seller_confirmation_due_at}>
            {new Date(data.seller_confirmation_due_at).toLocaleString()}
          </time>
          . An unanswered window satisfies the return condition; it does not confirm bank payment.
        </p>
      ) : (
        <p>
          The three-day seller check starts only after verified return delivery. A message or photo
          does not start it.
        </p>
      )}
      {data.seller_response?.reason && (
        <p>Seller’s reported issue: {data.seller_response.reason}</p>
      )}
      {merchant && data.can_propose && (
        <form
          className="space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            void send('propose');
          }}
        >
          <label htmlFor={`return-instructions-${caseId}`}>Return location and instructions</label>
          <textarea
            id={`return-instructions-${caseId}`}
            className="block w-full rounded-lg border border-[var(--line)] bg-[var(--surface)] p-3"
            required
            minLength={20}
            maxLength={2000}
            disabled={blocked}
            value={instructions}
            onChange={(e) => {
              setInstructions(e.target.value);
              setAck(null);
            }}
          />
          <p>
            Explain the handover location and how you will cover return delivery. Keep bank details
            out of these instructions.
          </p>
          <label className="flex gap-2">
            <input
              type="checkbox"
              disabled={blocked}
              checked={ack === data.version}
              onChange={(e) => setAck(e.target.checked ? data.version : null)}
            />
            {data.shipping_payer === 'buyer'
              ? 'These instructions clearly explain buyer-paid return delivery for the exact affected items.'
              : 'I will arrange seller-paid return delivery for the exact affected items.'}
          </label>
          <button
            className={styles.link}
            disabled={blocked || ack !== data.version || instructions.trim().length < 20}
          >
            Propose return instructions
          </button>
        </form>
      )}
      {!merchant && data.can_accept && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void send('accept');
          }}
          className="space-y-3"
        >
          <label className="flex gap-2">
            <input
              type="checkbox"
              disabled={blocked}
              checked={ack === data.version}
              onChange={(e) => setAck(e.target.checked ? data.version : null)}
            />
            I reviewed these return instructions and the exact items and quantities.
          </label>
          <button className={styles.link} disabled={blocked || ack !== data.version}>
            Accept return instructions
          </button>
        </form>
      )}
      {merchant && data.can_confirm && (
        <form
          className="space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            void send('response');
          }}
        >
          <label htmlFor={`return-check-${caseId}`}>Return check</label>
          <CustomSelect
            value={response}
            disabled={blocked}
            options={[
              {
                value: 'confirm-receipt',
                label: 'Received the expected items and quantities',
              },
              ...(data.can_report_problem
                ? [
                    {
                      value: 'report-problem',
                      label: 'There is a problem with this return',
                    },
                  ]
                : []),
            ]}
            onChange={(value) => {
              setResponse(value as typeof response);
              setAck(null);
            }}
          />
          {response === 'report-problem' && (
            <>
              <label htmlFor={`return-problem-${caseId}`}>Problem with the returned goods</label>
              <textarea
                id={`return-problem-${caseId}`}
                className="block w-full rounded-lg border border-[var(--line)] bg-[var(--surface)] p-3"
                required
                minLength={20}
                maxLength={2000}
                disabled={blocked}
                value={reason}
                onChange={(e) => {
                  setReason(e.target.value);
                  setAck(null);
                }}
              />
            </>
          )}
          <label className="flex gap-2">
            <input
              type="checkbox"
              disabled={blocked}
              checked={ack === data.version}
              onChange={(e) => setAck(e.target.checked ? data.version : null)}
            />
            I checked the returned goods. This records receipt or an issue, not a refund payment.
          </label>
          <button
            className={styles.link}
            disabled={
              blocked ||
              ack !== data.version ||
              (response === 'report-problem' &&
                (!data.can_report_problem || reason.trim().length < 20))
            }
          >
            Record return check
          </button>
        </form>
      )}
      {pending && !busy && (
        <button type="button" className={styles.link} onClick={() => void send()}>
          Retry same return action
        </button>
      )}
      {message && <p role="status">{message}</p>}
      <p>
        {data.state === 'refund_completed'
          ? 'The agreed refund is completed. Bank confirmation, any stock assessment and seller proceeds are shown in refund progress.'
          : 'No bank credit, release of funds or stock restoration is confirmed.'}{' '}
        Keep bank details out of case messages.
      </p>
    </section>
  );
}
