'use client';

import { InlineAlert } from '@/components/ui/inline-alert';
import { useId, useRef, useState, type FormEvent } from 'react';
import { isAxiosError } from 'axios';
import api from '@/config/axiosConfig';
import { feeInput, money, parseFee } from '@/lib/fulfilment';
import styles from './checkout.module.css';

export type RetentionDeal = {
  id: string;
  request_id: string;
  proposal_id: string;
  state: 'proposed' | 'deal_accepted';
  created_at: string;
  expires_at: string;
  items: {
    item_id: string;
    product_name: string;
    variant_name: string;
    unit_name: string;
    quantity: string;
    original_paid_total_minor: number;
    new_paid_total_minor: number;
    refund_due_minor: number;
  }[];
  delivery_unchanged: boolean;
  full_original_quantities: boolean;
  refund_execution_pending: boolean;
  additional_refund_fees_minor: null;
  refund_completed: boolean;
};
type Props = {
  orderId: string;
  request: {
    id: string;
    state: string;
    wait_until: string | null;
    items: {
      item_id: string;
      product_name: string;
      variant_name: string;
      unit_name: string;
      quantity: string;
      original_quantity: string;
      original_paid_total_minor: number;
    }[];
  };
  proposal: RetentionDeal | null;
  acceptance: RetentionDeal | null;
  merchant: boolean;
  disabled: boolean;
  onRefresh: () => Promise<void>;
};
type Pending = {
  url: string;
  body:
    | { client_id: string; items: { item_id: string; new_total_minor: number }[] }
    | { client_id: string; acknowledged: true };
  accepting: boolean;
};

export default function RetentionDealControls({
  orderId,
  request,
  proposal,
  acceptance,
  merchant,
  disabled,
  onRefresh,
}: Props) {
  const formId = useId();
  const [prices, setPrices] = useState<Record<string, string>>({});
  const [acknowledgedFor, setAcknowledgedFor] = useState('');
  const acknowledged = Boolean(proposal && acknowledgedFor === proposal.id);
  const [pendingDeal, setPendingDeal] = useState<RetentionDeal | null>(null);
  const [busy, setBusy] = useState(false);
  const [hasPending, setHasPending] = useState(false);
  const [error, setError] = useState('');
  const [status, setStatus] = useState('');
  const inFlight = useRef(false);
  const pending = useRef<Pending | null>(null);
  const waiting = request.state === 'waiting_for_seller' && !acceptance;
  const canPropose = merchant && waiting;
  const canAccept = !merchant && waiting && Boolean(proposal);
  const deal = acceptance || (hasPending ? pendingDeal : proposal);
  const base = `/api/v1/commerce/orders/${orderId}/cancellations/${request.id}/revised-deals`;

  async function refresh() {
    try {
      await onRefresh();
    } catch {
      setError(
        'The change was recorded, but the order could not refresh. Refresh the order to see the latest status.'
      );
    }
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (inFlight.current || disabled) return;
    let command = pending.current;
    if (!command) {
      if (!canPropose && !canAccept) return;
      if (merchant) {
        try {
          const items = request.items.map((item) => {
            const amount = parseFee(
              prices[item.item_id] ?? feeInput(item.original_paid_total_minor)
            );
            if (amount === null || amount > item.original_paid_total_minor)
              throw new Error(
                'Enter a price no higher than the original paid goods amount for each line.'
              );
            return { item_id: item.item_id, new_total_minor: amount };
          });
          if (
            !items.some(
              (line) =>
                line.new_total_minor <
                request.items.find((item) => item.item_id === line.item_id)!
                  .original_paid_total_minor
            )
          )
            throw new Error('Reduce at least one original paid goods price.');
          command = {
            url: base,
            body: { client_id: crypto.randomUUID(), items },
            accepting: false,
          };
        } catch (issue) {
          setError(issue instanceof Error ? issue.message : 'Review the revised prices.');
          return;
        }
      } else {
        if (!acknowledged || !proposal) {
          setError('Review and acknowledge the full-quantity revised terms.');
          return;
        }
        command = {
          url: `${base}/${proposal.id}/accept`,
          body: { client_id: crypto.randomUUID(), acknowledged: true },
          accepting: true,
        };
      }
      pending.current = command;
      setPendingDeal(proposal);
      setHasPending(true);
    }
    inFlight.current = true;
    setBusy(true);
    setError('');
    setStatus('');
    try {
      await api.post(command.url, command.body);
    } catch (issue) {
      const code = isAxiosError(issue) ? issue.response?.status : undefined;
      if (code && code >= 400 && code < 500 && code !== 408 && code !== 429) {
        pending.current = null;
        setHasPending(false);
        setAcknowledgedFor('');
        setError(
          'The revised deal was not accepted. Refresh and review the current prices, cancellation window and eligibility before trying again.'
        );
        try {
          await onRefresh();
        } catch {
          /* Keep the authoritative rejection visible. */
        }
      } else {
        setError(
          'The result is not confirmed. Retry this same request to check safely; do not submit different terms.'
        );
      }
      inFlight.current = false;
      setBusy(false);
      return;
    }
    pending.current = null;
    setHasPending(false);
    setAcknowledgedFor('');
    setStatus(
      command.accepting
        ? 'Revised price accepted. Refund execution is pending.'
        : 'Revised-price proposal saved for the buyer to review.'
    );
    await refresh();
    inFlight.current = false;
    setBusy(false);
  }

  return (
    <section className={styles.card} aria-label="Revised price deal">
      <h3>{acceptance ? 'Revised price accepted' : 'Keep this order with a revised price'}</h3>
      {acceptance && (
        <p role="status">
          {acceptance.refund_completed
            ? 'The agreed price-difference refund is completed.'
            : 'Price-difference refund processing is pending.'}
        </p>
      )}
      <p className={styles.caption}>
        Price reductions apply to the full original purchased quantity of each listed item,
        including any quantity outside the cancellation request. Product options and quantities stay
        the same. Delivery terms and the original preparation deadline do not restart.
      </p>
      {request.wait_until && !acceptance && (
        <p className={styles.caption}>
          Original buyer response deadline:{' '}
          {new Intl.DateTimeFormat('en-NG', { dateStyle: 'medium', timeStyle: 'short' }).format(
            new Date(request.wait_until)
          )}
          .
        </p>
      )}
      {deal && (
        <div className={styles.stack}>
          {deal.items.map((item) => (
            <div key={item.item_id} className={styles.item}>
              <h4>
                {item.product_name} · {item.variant_name}
              </h4>
              <p className={styles.caption}>
                Full original quantity: {item.quantity} {item.unit_name}
              </p>
              <p>
                Original paid goods: {money(item.original_paid_total_minor)} · Revised goods:{' '}
                {money(item.new_paid_total_minor)}
              </p>
              <p>Goods refund due: {money(item.refund_due_minor)}</p>
            </div>
          ))}
        </div>
      )}
      <p className={styles.notice}>
        Any additional partner refund charges are not yet known. A revised price records your
        agreement; it does not confirm a refund, bank credit or a seller payout amount.
      </p>
      {acceptance && (
        <p role="status">
          The revised price is accepted. The goods-price difference still requires refund
          processing. No refund completion is confirmed here.
        </p>
      )}
      {(canPropose || canAccept || hasPending) && (
        <form id={formId} onSubmit={submit}>
          {canPropose &&
            request.items.map((item, index) => (
              <div key={item.item_id}>
                <label htmlFor={`${formId}-price-${index}`}>
                  Revised goods total for {item.product_name} · {item.variant_name} (₦)
                </label>
                <p className={styles.caption}>
                  Full original quantity: {item.original_quantity} {item.unit_name} · Original paid
                  goods: {money(item.original_paid_total_minor)}
                </p>
                <input
                  id={`${formId}-price-${index}`}
                  type="text"
                  inputMode="decimal"
                  required
                  value={prices[item.item_id] ?? feeInput(item.original_paid_total_minor)}
                  onChange={(event) => setPrices({ ...prices, [item.item_id]: event.target.value })}
                  disabled={disabled || busy || hasPending}
                />
              </div>
            ))}
          {canAccept && (
            <label>
              <input
                type="checkbox"
                checked={acknowledged}
                onChange={(event) =>
                  setAcknowledgedFor(event.target.checked ? proposal?.id || '' : '')
                }
                disabled={disabled || busy || hasPending}
              />
              I accept the displayed revised prices for the full original quantities, with unchanged
              delivery terms and preparation deadline. Refund processing remains pending.
            </label>
          )}
          <button
            type="submit"
            className={styles.button}
            disabled={disabled || busy || (!merchant && !hasPending && !acknowledged)}
          >
            {busy
              ? 'Checking…'
              : hasPending
                ? 'Retry same revised deal request'
                : merchant
                  ? 'Send revised price proposal'
                  : 'Accept revised price'}
          </button>
        </form>
      )}
      {!waiting && !acceptance && !hasPending && (
        <p className={styles.caption}>
          This cancellation request is no longer awaiting a revised deal.
        </p>
      )}
      {waiting && !merchant && !proposal && (
        <p className={styles.caption}>
          The seller has not proposed a revised price. You can still end the wait and cancel.
        </p>
      )}
      {error && (
        <InlineAlert as="p" role="alert" className={styles.error}>
          {error}
        </InlineAlert>
      )}
      {status && <p role="status">{status}</p>}
    </section>
  );
}
