'use client';

import { useRef, useState, type FormEvent } from 'react';
import { isAxiosError } from 'axios';
import api from '@/config/axiosConfig';
import RetentionDealControls, { type RetentionDeal } from './retention-deal';
import styles from './checkout.module.css';

type Item = {
  item_id: string;
  product_name: string;
  variant_name: string;
  unit_name: string;
  quantity: string;
  remaining_quantity?: string;
};
export type CancellationSummary = {
  can_request: boolean;
  dispatch_paused: boolean;
  packing_paused: boolean;
  refund_execution_pending: boolean;
  requests: {
    id: string;
    state: 'waiting_for_seller' | 'refund_pending' | 'deal_accepted' | 'refunded';
    proposal: RetentionDeal | null;
    acceptance: RetentionDeal | null;
    reason: string;
    wait_until: string | null;
    items: (Item & { original_quantity: string; original_paid_total_minor: number })[];
  }[];
  available_items: Item[];
};

export function CancellationStatus({ data }: { data: CancellationSummary }) {
  if (!data.requests.length) return null;
  return (
    <section className={styles.card} aria-label="Item cancellation requests">
      <h2 className="font-bold text-xl">Item cancellation requests</h2>
      <p>
        {data.packing_paused
          ? 'All remaining quantities are held. Preparation and handover are paused until eligible quantities are available.'
          : data.dispatch_paused
            ? 'Waiting for the seller-response decision. Eligible goods can be packed; dispatch and handover stay paused.'
            : 'Only affected quantities are held. The merchant can prepare eligible quantities after checking the current packing selection. If you asked the seller to respond, dispatch and handover wait for that decision. Original deadlines still apply.'}
      </p>
      {data.requests.map((request) => (
        <article key={request.id} className={styles.notice}>
          <h3 className="font-bold">
            {request.state === 'deal_accepted'
              ? request.acceptance?.refund_completed
                ? 'Revised price accepted · refund completed'
                : 'Revised price accepted · price refund pending'
              : request.state === 'refunded'
                ? 'Cancellation refunded'
                : request.state === 'waiting_for_seller'
                  ? 'Waiting for the seller'
                  : 'Cancellation recorded · refund pending'}
          </h3>
          <ul>
            {request.items.map((item) => (
              <li key={item.item_id}>
                {item.product_name} · {item.variant_name} · {item.quantity} {item.unit_name}
              </li>
            ))}
          </ul>
          <p>Reason: {request.reason}</p>
          {request.state === 'waiting_for_seller' && request.wait_until && (
            <p>
              The buyer can cancel sooner. Waiting ends{' '}
              <time dateTime={request.wait_until}>
                {new Date(request.wait_until).toLocaleString()}
              </time>
              . A seller reply does not extend this deadline.
            </p>
          )}
          <p>
            {request.state === 'refunded' || request.acceptance?.refund_completed
              ? 'The refund is completed. See refund progress for bank confirmation and any applicable stock assessment.'
              : 'No refund has been sent. Refund processing and stock restoration will be shown separately.'}
          </p>
        </article>
      ))}
    </section>
  );
}

export default function PaidCancellation({
  orderId,
  data,
  disabled,
  onRefresh,
  principalKey,
}: {
  orderId: string;
  data: CancellationSummary;
  disabled: boolean;
  onRefresh: () => Promise<void>;
  principalKey?: string;
}) {
  const [selected, setSelected] = useState<Record<string, string>>({});
  const [reason, setReason] = useState('');
  const [ack, setAck] = useState(false);
  const [busy, setBusy] = useState(false);
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState('');
  const command = useRef<{ url: string; body: object } | null>(null);
  const inFlight = useRef(false);

  async function send(next?: { url: string; body: object }) {
    if (inFlight.current) return;
    command.current ??= next ?? null;
    if (!command.current) return;
    inFlight.current = true;
    setPending(true);
    setBusy(true);
    setMessage('');
    try {
      await api.post(command.current.url, command.current.body);
      command.current = null;
      setPending(false);
      setSelected({});
      setAck(false);
      setReason('');
      setMessage('Cancellation choice recorded. No refund has been sent.');
      await onRefresh().catch(() =>
        setMessage(
          'Cancellation choice recorded. Refresh the order for the latest status. No refund has been sent.'
        )
      );
    } catch (error) {
      const status = isAxiosError(error) ? error.response?.status : undefined;
      if (status && status >= 400 && status < 500 && status !== 408 && status !== 429) {
        command.current = null;
        setPending(false);
        setAck(false);
        setMessage(
          'The request was not accepted. Refresh and review the current item quantities and fulfilment stage.'
        );
        void onRefresh().catch(() => undefined);
      } else setMessage('The result is not confirmed. Retry the same choice to check safely.');
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const submitter = (event.nativeEvent as SubmitEvent).submitter;
    const mode = submitter instanceof HTMLButtonElement ? submitter.value : null;
    if (!ack || !Object.keys(selected).length || !mode) return;
    void send({
      url: `/api/v1/commerce/orders/${orderId}/cancellations`,
      body: {
        client_id: crypto.randomUUID(),
        mode,
        reason,
        items: Object.entries(selected).map(([item_id, quantity]) => ({ item_id, quantity })),
      },
    });
  }

  return (
    <>
      <CancellationStatus data={data} />
      {data.requests.map((request) => (
        <RetentionDealControls
          key={`${principalKey}:${request.id}`}
          orderId={orderId}
          request={request}
          proposal={request.proposal}
          acceptance={request.acceptance}
          merchant={false}
          disabled={disabled || pending || busy}
          onRefresh={onRefresh}
        />
      ))}
      {data.requests
        .filter((request) => request.state === 'waiting_for_seller')
        .map((request) => (
          <div key={request.id} className={styles.notice}>
            <button
              type="button"
              className={styles.link}
              disabled={busy || pending || disabled}
              onClick={() =>
                void send({
                  url: `/api/v1/commerce/orders/${orderId}/cancellations/${request.id}/cancel-now`,
                  body: { client_id: crypto.randomUUID() },
                })
              }
            >
              Cancel these items now
            </button>
            <p>
              The seller cannot veto your cancellation. Only your explicit acceptance of a revised
              price ends this request.
            </p>
          </div>
        ))}
      {data.can_request && (
        <section className={styles.card} aria-label="Cancel paid items">
          <h2 className="font-bold text-xl">How would you like to proceed?</h2>
          <p>
            Select the items and exact quantities before dispatch. Cancel now, or give the seller up
            to 24 hours to respond. You can cancel sooner while waiting. Only your explicit
            acceptance of a revised price ends this request.
          </p>
          <form onSubmit={submit} className="space-y-4">
            <fieldset disabled={busy || pending || disabled} className="space-y-3">
              <legend>Select affected items</legend>
              {data.available_items
                .filter((item) => /[1-9]/.test(item.remaining_quantity ?? ''))
                .map((item) => (
                  <div key={item.item_id}>
                    <label className="flex gap-2">
                      <input
                        type="checkbox"
                        checked={item.item_id in selected}
                        onChange={(event) => {
                          setAck(false);
                          setSelected((previous) => {
                            const next = { ...previous };
                            if (event.target.checked) next[item.item_id] = item.remaining_quantity!;
                            else delete next[item.item_id];
                            return next;
                          });
                        }}
                      />
                      {item.product_name} · {item.variant_name} · {item.unit_name}
                    </label>
                    {item.item_id in selected && (
                      <label>
                        Quantity to cancel ({item.product_name} · {item.variant_name} ·{' '}
                        {item.unit_name})
                        <input
                          type="text"
                          inputMode="decimal"
                          required
                          pattern="[0-9]+([.][0-9]{1,6})?"
                          maxLength={22}
                          value={selected[item.item_id]}
                          onChange={(event) => {
                            setAck(false);
                            setSelected((previous) => ({
                              ...previous,
                              [item.item_id]: event.target.value,
                            }));
                          }}
                        />
                        <span className={styles.caption}>
                          Up to {item.remaining_quantity} {item.unit_name} not already requested.
                        </span>
                      </label>
                    )}
                  </div>
                ))}
              <label className="block">
                Reason for cancellation
                <textarea
                  required
                  minLength={3}
                  maxLength={500}
                  value={reason}
                  onChange={(event) => {
                    setReason(event.target.value);
                    setAck(false);
                  }}
                  className="block w-full rounded-lg border border-[var(--line)] bg-[var(--surface)] p-3"
                />
              </label>
              <p className={styles.caption}>Do not include bank details or payment credentials.</p>
              <label className="flex gap-2">
                <input
                  type="checkbox"
                  required
                  checked={ack}
                  onChange={(event) => setAck(event.target.checked)}
                />
                I have reviewed these quantities and understand that this records cancellation, not
                a completed refund.
              </label>
              <div className="flex flex-wrap gap-3">
                <button
                  name="mode"
                  value="cancel_now"
                  type="submit"
                  disabled={!ack || !Object.keys(selected).length}
                  className={styles.link}
                >
                  Cancel selected items now
                </button>
                <button
                  name="mode"
                  value="wait_for_seller"
                  type="submit"
                  disabled={!ack || !Object.keys(selected).length}
                  className={styles.link}
                >
                  Let the seller respond
                </button>
              </div>
            </fieldset>
          </form>
        </section>
      )}
      {pending && (
        <button type="button" className={styles.link} disabled={busy} onClick={() => void send()}>
          Retry same cancellation choice
        </button>
      )}
      {message && (
        <p role="status" className={styles.notice}>
          {message}
        </p>
      )}
    </>
  );
}
