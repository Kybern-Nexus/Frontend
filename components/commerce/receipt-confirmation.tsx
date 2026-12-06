'use client';

import { InlineAlert } from '@/components/ui/inline-alert';
import Link from 'next/link';
import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import { isAxiosError } from 'axios';
import api from '@/config/axiosConfig';
import styles from './checkout.module.css';
import orderStyles from './orders.module.css';

export type ReceiptConfirmationData = {
  handover_verified: boolean;
  carrier_delivery_reported?: boolean;
  confirmation_due_at: string | null;
  release_enabled: boolean;
  release_blockers: string[];
  confirmation_available: boolean;
  items: {
    id: string;
    product_name: string;
    variant_name: string;
    unit_name: string;
    quantity: string;
    confirmed_quantity: string;
    remaining_quantity: string;
    released_quantity?: string;
  }[];
};
type ReceiptItem = ReceiptConfirmationData['items'][number];
const remaining = (item: ReceiptItem) =>
  /^[0-9]+(?:\.[0-9]+)?$/.test(item.remaining_quantity) && /[1-9]/.test(item.remaining_quantity);
const releaseCopy: { [code: string]: string } = {
  dispute_workflow_unavailable: 'Payment release is not available yet.',
  financial_reconciliation_required: 'Payment release is awaiting review.',
  custody_provider_unavailable: 'We’ll show an update when payment release is available.',
};
function confirmationError(error: unknown) {
  if (isAxiosError(error)) {
    if (error.response?.status === 401) return 'Sign in again before confirming receipt.';
    if (error.response?.status === 409)
      return 'This order’s receipt quantities or eligibility changed. Review the refreshed items before trying again.';
    if (error.response?.status === 422)
      return 'Review the selected items and their remaining quantities before trying again.';
    if (error.response?.status === 429)
      return 'Please wait before trying to confirm receipt again.';
  }
  return 'Receipt confirmation could not be confirmed. Retry the same selection or refresh the order before making a new confirmation.';
}
function ReceiptLine({
  item,
  checked,
  disabled,
  onChange,
  quantity,
  onQuantity,
}: {
  item: ReceiptItem;
  checked: boolean;
  disabled: boolean;
  onChange: (checked: boolean) => void;
  quantity: string;
  onQuantity: (value: string) => void;
}) {
  const helpId = useId();
  return (
    <div className={orderStyles.receiptItem}>
      <input
        type="checkbox"
        checked={checked}
        disabled={disabled || !remaining(item)}
        aria-label={`Received ${item.product_name} · ${item.variant_name} · ${item.unit_name}`}
        aria-describedby={helpId}
        onChange={(event) => onChange(event.target.checked)}
      />
      <span>
        <strong>{item.product_name}</strong>
        <span className={styles.caption}>
          {item.variant_name} · {item.unit_name}
        </span>
        <span id={helpId} className={orderStyles.receiptQuantities}>
          Ordered: {item.quantity} {item.unit_name}
          <br />
          Already confirmed: {item.confirmed_quantity} {item.unit_name}
          <br />
          {remaining(item) ? (
            <>
              To confirm: {item.remaining_quantity} {item.unit_name}
            </>
          ) : (
            'Receipt recorded for this item.'
          )}
        </span>
        {checked && (
          <label className={orderStyles.receiptQuantities}>
            Quantity received ({item.product_name} · {item.variant_name} · {item.unit_name})
            <input
              type="text"
              inputMode="decimal"
              value={quantity}
              maxLength={22}
              disabled={disabled}
              required
              pattern="[0-9]+([.][0-9]{1,6})?"
              onChange={(event) => onQuantity(event.target.value)}
            />
            <span className={styles.caption}>
              Confirm only the quantity you received and checked, up to {item.remaining_quantity}{' '}
              {item.unit_name}.
            </span>
          </label>
        )}
      </span>
    </div>
  );
}
export default function ReceiptConfirmation({
  orderId,
  data,
  disabled = false,
  onRefresh,
}: {
  orderId: string;
  data: ReceiptConfirmationData;
  disabled?: boolean;
  onRefresh: () => Promise<void>;
}) {
  const [selected, setSelected] = useState<string[]>([]);
  const [quantities, setQuantities] = useState<{ [id: string]: string }>({});
  const [acknowledged, setAcknowledged] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [status, setStatus] = useState('');
  const submitting = useRef(false);
  const autoVerifiedRef = useRef(false);
  const command = useRef<{ fingerprint: string; clientId: string } | null>(null);
  const selectable = data.items.filter(remaining);
  const items = selectable.filter((item) => selected.includes(item.id));
  const reviewAvailable = data.handover_verified || data.carrier_delivery_reported === true;
  const eligible = reviewAvailable && data.confirmation_available;

  useEffect(() => {
    if (
      typeof window === 'undefined' ||
      autoVerifiedRef.current ||
      submitting.current ||
      disabled ||
      !eligible ||
      !selectable.length
    ) {
      return;
    }
    const params = new URLSearchParams(window.location.search);
    if (params.get('verify_receipt') !== '1') {
      return;
    }
    autoVerifiedRef.current = true;
    const selections = selectable
      .map((item) => ({ item_id: item.id, quantity: item.remaining_quantity }))
      .sort((a, b) => a.item_id.localeCompare(b.item_id));
    const clientId = crypto.randomUUID();
    submitting.current = true;
    params.delete('verify_receipt');
    const nextSearch = params.toString();
    window.history.replaceState(
      null,
      '',
      `${window.location.pathname}${nextSearch ? `?${nextSearch}` : ''}`
    );
    void (async () => {
      await Promise.resolve();
      setBusy(true);
      setError('');
      setStatus('Confirming receipt from your email link…');
      try {
        await api.post(`/api/v1/commerce/orders/${orderId}/receipt`, {
          client_id: clientId,
          items: selections,
        });
        setSelected([]);
        setQuantities({});
        setAcknowledged(false);
        setStatus('Receipt confirmed! Your order has been marked as received.');
        await onRefresh().catch(() =>
          setError(
            'Your confirmation was recorded, but the latest order could not be refreshed. Reload before taking another action.'
          )
        );
      } catch (err) {
        setError(confirmationError(err));
        await onRefresh().catch(() => {});
      } finally {
        submitting.current = false;
        setBusy(false);
      }
    })();
  }, [disabled, eligible, onRefresh, orderId, selectable]);
  const fullyReleased =
    data.items.length > 0 && data.items.every((item) => item.released_quantity === item.quantity);
  const partlyReleased = data.items.some((item) => /[1-9]/.test(item.released_quantity ?? '0'));
  async function confirm(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting.current || disabled || !eligible || !items.length || !acknowledged) return;
    const units = (value: string) => {
      if (!/^\d{1,13}(?:\.\d{1,6})?$/.test(value)) return null;
      const [whole, decimal = ''] = value.split('.');
      return BigInt(whole) * BigInt(1000000) + BigInt(decimal.padEnd(6, '0'));
    };
    if (
      items.some((item) => {
        const value = units(quantities[item.id] ?? item.remaining_quantity);
        const maximum = units(item.remaining_quantity);
        return value === null || maximum === null || value <= BigInt(0) || value > maximum;
      })
    ) {
      setError(
        'Choose a positive received quantity no greater than the remaining quantity, with up to six decimal places.'
      );
      return;
    }
    const selections = items
      .map((item) => ({
        item_id: item.id,
        quantity: quantities[item.id] ?? item.remaining_quantity,
      }))
      .sort((a, b) => a.item_id.localeCompare(b.item_id));
    const fingerprint = JSON.stringify([orderId, selections]);
    if (command.current?.fingerprint !== fingerprint)
      command.current = { fingerprint, clientId: crypto.randomUUID() };
    submitting.current = true;
    setBusy(true);
    setError('');
    setStatus('');
    try {
      await api.post(`/api/v1/commerce/orders/${orderId}/receipt`, {
        client_id: command.current.clientId,
        items: selections,
      });
      command.current = null;
      setSelected([]);
      setQuantities({});
      setAcknowledged(false);
      setStatus('Receipt confirmation recorded for the selected items.');
      await onRefresh().catch(() =>
        setError(
          'Your confirmation was recorded, but the latest order could not be refreshed. Reload before taking another action.'
        )
      );
    } catch (error) {
      setError(confirmationError(error));
      await onRefresh().catch(() => {});
    } finally {
      submitting.current = false;
      setBusy(false);
    }
  }
  return (
    <section
      className={`${styles.card} ${orderStyles.lifecycle}`}
      aria-label="Confirm item receipt"
    >
      <h2 className="font-bold text-xl">Confirm the items you received</h2>
      <p>
        Confirm only after physically receiving and checking the selected goods. Leave any item
        needing attention unselected and contact the store.
      </p>
      {!reviewAvailable && (
        <p className={styles.notice}>
          Receipt confirmation becomes available after verified pickup or courier-reported delivery.
          Confirm only items you have physically received and checked.
        </p>
      )}
      {data.carrier_delivery_reported && (
        <p className={styles.notice}>
          Your courier marked this order delivered. Confirm received items or report a problem
          below. If you do not respond, the seller may request payment release. Payluk will notify
          you and allow 24 hours to confirm receipt or raise a dispute before releasing payment. The
          courier update alone does not start that period or release payment.
        </p>
      )}
      {data.confirmation_due_at && (
        <p className={styles.caption}>
          Receipt confirmation review due{' '}
          <time dateTime={data.confirmation_due_at}>
            {new Date(data.confirmation_due_at).toLocaleString()}
          </time>
          .
        </p>
      )}
      <form
        className={orderStyles.receiptForm}
        aria-label="Confirm received order items"
        onSubmit={confirm}
      >
        <fieldset disabled={busy || disabled || !eligible}>
          <legend>Select received items</legend>
          {data.items.map((item) => (
            <ReceiptLine
              key={item.id}
              item={item}
              checked={selected.includes(item.id) && remaining(item)}
              disabled={busy || disabled || !eligible}
              quantity={quantities[item.id] ?? item.remaining_quantity}
              onQuantity={(value) => {
                setQuantities((current) => ({ ...current, [item.id]: value }));
                setAcknowledged(false);
                setError('');
                setStatus('');
              }}
              onChange={(checked) => {
                setAcknowledged(false);
                setSelected((current) =>
                  checked ? [...current, item.id] : current.filter((id) => id !== item.id)
                );
                setError('');
                setStatus('');
              }}
            />
          ))}
          {data.items.length === 0 && (
            <p className={styles.caption}>Receipt details are not available for this order yet.</p>
          )}
        </fieldset>
        {reviewAvailable && selectable.length === 0 && data.items.length > 0 && (
          <p role="status">Receipt has been recorded for all items.</p>
        )}
        {eligible && selectable.length > 0 && (
          <>
            <label className={orderStyles.receiptAck}>
              <input
                type="checkbox"
                checked={acknowledged}
                disabled={busy || disabled}
                onChange={(event) => setAcknowledged(event.target.checked)}
              />
              I physically received and checked the selected items, and I am satisfied with those
              items.
            </label>
            <button
              type="submit"
              className={styles.button}
              disabled={busy || disabled || !items.length || !acknowledged}
            >
              {busy ? 'Recording receipt…' : 'Confirm selected item receipt'}
            </button>
          </>
        )}
        {reviewAvailable && !data.confirmation_available && selectable.length > 0 && (
          <p className={styles.notice}>
            Receipt confirmation is not currently available for this order. Review its current
            status before continuing.
          </p>
        )}
      </form>
      <Link href="/messages" className={styles.link}>
        Open your store conversations
      </Link>
      {error && (
        <InlineAlert as="p" role="alert" className={orderStyles.actionError}>
          {error}
        </InlineAlert>
      )}
      {status && <p role="status">{status}</p>}
    </section>
  );
}
