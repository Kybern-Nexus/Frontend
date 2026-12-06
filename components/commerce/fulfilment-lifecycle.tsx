'use client';
import { InlineAlert } from '@/components/ui/inline-alert';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { isAxiosError } from 'axios';
import api from '@/config/axiosConfig';
import HoursSummary from '@/components/store/hours-summary';
import styles from './checkout.module.css';
import formStyles from './merchant-orders.module.css';
import orderStyles from './orders.module.css';
import type { CancellationSummary } from './paid-cancellation';

export type FulfilmentTracking = {
  pickup_hours?: {
    state: 'open' | 'closed' | 'unknown';
    timezone: string;
    business_hours: import('@/lib/store-hours').BusinessHours;
  };
  state: 'preparing' | 'packed' | 'dispatched';
  method: 'pickup' | 'delivery';
  collection_source?: 'carrier_reported' | 'merchant_reported' | null;
  courier_booking?: {
    state: 'not_booked' | 'partly_booked' | 'booked' | 'cancelled' | 'review';
    required_parcels: number | null;
    booked_parcels: number | null;
    can_book: boolean;
    can_record_collection: boolean;
    parcels: {
      number: number;
      courier_name: string;
      courier_status: string;
      tracking_reference: string | null;
      state: string;
      waybill_path?: string | null;
      contents?: { name: string; quantity: number; weight_kg: string }[];
    }[];
  };
  revision: number;
  scope_version?: string;
  packing_revision?: number;
  packing_scope_changed?: boolean;
  dispatch_waiting_for_decision?: boolean;
  dispatch_waiting_for_refund?: boolean;
  eligible_items?: {
    item_id: string;
    product_name: string;
    variant_name: string;
    unit_name: string;
    quantity: string;
    original_quantity: string;
  }[];
  lifecycle_revision: number;
  action_due_at: string;
  effective_due_at: string;
  deadline_missed: boolean;
  payment_blocked: boolean;
  handover_verified: boolean;
  carrier_delivery_reported?: boolean;
  carrier_delivered_at?: string | null;
  handover_at: string | null;
  ready_notice_pending: boolean;
  pickup_ready_at: string | null;
  pickup_ready_notified: boolean;
  collection_deadline: string | null;
  collection_reminder_due: boolean;
  confirmation_due_at: string | null;
  release_clock_started: boolean;
  cancellation_requested: boolean;
  refund_execution_pending: boolean;
  cancellation_summary?: CancellationSummary;
  extension: {
    until: string;
    reason: string;
    status: 'pending' | 'accepted' | 'declined' | 'expired';
  } | null;
  actions: string[];
  buyer_actions: string[];
  timeline: {
    kind: string;
    source?: string;
    occurred_at: string;
    carrier?: string;
    tracking_reference?: string;
    until?: string;
  }[];
};
const base = '/api/v1/commerce/fulfilments';
function failure(error: unknown) {
  return isAxiosError(error) && typeof error.response?.data?.detail === 'string'
    ? error.response.data.detail
    : 'The result could not be confirmed. Refresh this order before retrying.';
}
function DateLabel({ value }: { value: string }) {
  return <time dateTime={value}>{new Date(value).toLocaleString()}</time>;
}
export function fulfilmentEventLabel(kind: string, source?: string) {
  if (kind === 'dispatched' && source === 'carrier_reported') return 'Courier reports collection';
  return (
    (
      {
        payment_confirmed: 'Payment confirmed · preparing',
        packed: 'Seller packed your items',
        dispatched: 'Seller recorded courier collection',
        ready: 'Ready for collection',
        notice: 'Buyer acknowledged collection notice',
        extension_proposed: 'New deadline proposed',
        extension_accepted: 'Buyer accepted the new deadline',
        extension_declined: 'Buyer declined the new deadline',
        cancel_requested: 'Cancellation and refund review requested',
        handover_verified: 'Physical handover verified',
        carrier_delivered: 'Courier marked delivered',
      } as { [kind: string]: string }
    )[kind] ?? 'Fulfilment activity recorded'
  );
}
export function LifecycleStatus({
  tracking,
  merchant = false,
}: {
  tracking: FulfilmentTracking;
  merchant?: boolean;
}) {
  return (
    <div className={orderStyles.lifecycle}>
      {tracking.method === 'pickup' && tracking.pickup_hours && (
        <>
          <HoursSummary
            hours={tracking.pickup_hours.business_hours}
            timeZone={tracking.pickup_hours.timezone}
          />
          {tracking.pickup_hours.state !== 'open' && !tracking.handover_verified && (
            <p role="status" className={styles.notice}>
              Pickup is currently{' '}
              {tracking.pickup_hours.state === 'closed'
                ? 'closed'
                : 'unavailable until opening hours are configured'}
              . Collection codes are available only during listed opening hours.
            </p>
          )}
        </>
      )}
      {tracking.method === 'delivery' && tracking.courier_booking && (
        <section className={styles.notice} aria-label="Courier booking and collection">
          <strong>
            {tracking.courier_booking.state === 'cancelled'
              ? 'Courier booking canceled'
              : tracking.courier_booking.state === 'booked'
                ? 'Courier booked'
                : tracking.courier_booking.state === 'partly_booked'
                  ? 'Courier booking in progress'
                  : tracking.courier_booking.state === 'review'
                    ? 'Courier booking needs review'
                    : 'Courier not yet booked'}
          </strong>
          <p>
            {tracking.courier_booking.state === 'cancelled'
              ? 'The courier bookings are canceled. Refund processing is tracked separately.'
              : tracking.state === 'dispatched'
                ? tracking.collection_source === 'carrier_reported'
                  ? 'Courier tracking reports collection has started. Check each parcel’s progress below.'
                  : 'The seller recorded handing the parcels to the courier.'
                : 'A courier booking does not confirm that the parcels have been collected.'}
          </p>
          <ul>
            {tracking.courier_booking.parcels.map((parcel) => (
              <li key={parcel.number}>
                Parcel {parcel.number} · {parcel.courier_name}: {parcel.courier_status}
                {parcel.tracking_reference ? ` · Tracking: ${parcel.tracking_reference}` : ''}
                {parcel.contents && parcel.contents.length > 0 && (
                  <ul aria-label={`Parcel ${parcel.number} contents`}>
                    {parcel.contents.map((content, index) => (
                      <li key={index}>
                        {content.name} · {content.quantity} package(s) · {content.weight_kg} kg each
                      </li>
                    ))}
                  </ul>
                )}
                {merchant &&
                  parcel.waybill_path?.startsWith('/api/v1/commerce/shipping/bookings/') && (
                    <a
                      className={styles.link}
                      href={parcel.waybill_path}
                      target="_blank"
                      rel="noopener noreferrer"
                      referrerPolicy="no-referrer"
                    >
                      Open waybill for parcel {parcel.number}
                    </a>
                  )}
              </li>
            ))}
          </ul>
          {!merchant && !tracking.handover_verified && (
            <p>
              Courier delivery and your receipt confirmation are separate. Once the courier marks
              delivery complete, confirm the items you received or report a problem from this order.
            </p>
          )}
        </section>
      )}
      {tracking.dispatch_waiting_for_refund && (
        <p role="status" className={styles.notice}>
          Handover is paused while an affected-item refund is being resolved. Review the final
          quantities before sending the goods.
        </p>
      )}
      {tracking.eligible_items?.some((item) => item.quantity !== item.original_quantity) && (
        <section aria-label="Current shipment quantities" className={styles.notice}>
          <strong>Current shipment quantities</strong>
          <ul>
            {tracking.eligible_items.map((item) => (
              <li key={item.item_id}>
                {item.product_name} · {item.variant_name}: {item.quantity} {item.unit_name} included
                (originally {item.original_quantity}).
              </li>
            ))}
          </ul>
          <p>
            Canceled and refunded quantities are excluded. If a seller-response request is still
            open, it must finish before dispatch or pickup handover.
          </p>
        </section>
      )}

      {tracking.pickup_ready_at && (
        <p>
          <strong>Ready for collection:</strong> <DateLabel value={tracking.pickup_ready_at} />
        </p>
      )}
      {tracking.method === 'pickup' &&
        tracking.pickup_ready_at &&
        !tracking.pickup_ready_notified &&
        !tracking.cancellation_requested && (
          <p className={styles.notice}>
            The collection clock has not started. Buyer acknowledgement of the readiness notice is
            still needed.
          </p>
        )}
      {tracking.collection_reminder_due && tracking.collection_deadline && (
        <p role="status" className={styles.notice}>
          <strong>Collection reminder</strong>:{' '}
          {merchant ? 'the buyer is due to collect by ' : 'collect your order by '}
          <DateLabel value={tracking.collection_deadline} />.{' '}
          {merchant
            ? 'Follow up with the buyer about collection arrangements.'
            : 'Contact the store if you need to discuss collection arrangements.'}
        </p>
      )}
      {tracking.collection_deadline && (
        <p>
          <strong>Collect by:</strong> <DateLabel value={tracking.collection_deadline} />
        </p>
      )}
      {!tracking.collection_deadline &&
        !tracking.pickup_ready_at &&
        tracking.effective_due_at !== tracking.action_due_at && (
          <p>
            <strong>Agreed deadline:</strong> <DateLabel value={tracking.effective_due_at} />
          </p>
        )}
      {tracking.extension && (
        <div className={styles.notice}>
          <strong>
            {tracking.extension.status === 'pending'
              ? 'New deadline awaiting buyer decision'
              : tracking.extension.status === 'accepted'
                ? 'Buyer accepted the new deadline'
                : tracking.extension.status === 'expired'
                  ? 'The proposed deadline has expired'
                  : 'Buyer declined the new deadline'}
          </strong>
          <p>
            Proposed deadline: <DateLabel value={tracking.extension.until} />
          </p>
          <p>{tracking.extension.reason}</p>
        </div>
      )}
      {tracking.cancellation_requested && (
        <p role="status" className={styles.notice}>
          Cancellation requested.{' '}
          {tracking.refund_execution_pending
            ? 'Refund execution is pending; money has not been confirmed returned.'
            : 'Review this order’s refund status before taking further action.'}
        </p>
      )}
      {tracking.handover_verified && (
        <div className={styles.notice}>
          <strong>Physical handover verified</strong>
          {tracking.handover_at && (
            <p>
              <DateLabel value={tracking.handover_at} />
            </p>
          )}
          {tracking.confirmation_due_at && (
            <p>
              Receipt confirmation review due: <DateLabel value={tracking.confirmation_due_at} />
            </p>
          )}
          <p>
            Handover records physical receipt of the goods. Product quality, disputes and payment
            release are separate.
          </p>
        </div>
      )}
    </div>
  );
}
function useCommand(
  role: 'merchant' | 'buyer',
  orderId: string,
  revision: number,
  onRefresh: () => Promise<void>,
  scopeVersion?: string
) {
  const pending = useRef(false);
  const command = useRef<{ signature: string; clientId: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [status, setStatus] = useState('');
  async function run(action: string, fields: object = {}) {
    if (pending.current) return false;
    pending.current = true;
    setBusy(true);
    setError('');
    setStatus('');
    const signature = JSON.stringify([action, revision, scopeVersion, fields]);
    if (command.current?.signature !== signature)
      command.current = { signature, clientId: crypto.randomUUID() };
    try {
      await api.post(`${base}/${role}/${orderId}/${action}`, {
        client_id: command.current.clientId,
        expected_revision: revision,
        expected_scope_version: scopeVersion,
        ...fields,
      });
      command.current = null;
      setStatus('Fulfilment activity recorded.');
      await onRefresh().catch(() =>
        setError(
          'Activity was recorded, but the latest order could not be refreshed. Reload before taking another action.'
        )
      );
      return true;
    } catch (error) {
      setError(failure(error));
      await onRefresh().catch(() => {});
      return false;
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }
  return { run, busy, error, status, setError };
}
export function BuyerLifecycle({
  orderId,
  tracking,
  onRefresh,
  disabled = false,
}: {
  orderId: string;
  tracking: FulfilmentTracking;
  onRefresh: () => Promise<void>;
  disabled?: boolean;
}) {
  const action = useCommand(
    'buyer',
    orderId,
    tracking.lifecycle_revision,
    onRefresh,
    tracking.scope_version
  );
  const storageKey = `mp_handover_code:${orderId}`;
  const [cancelConfirmed, setCancelConfirmed] = useState(false);
  const [storedSecret, setSecret] = useState<{
    code: string;
    expires_at: string;
    scopeVersion?: string;
    packingRevision?: number;
  } | null>(() => {
    if (typeof window === 'undefined') return null;
    try {
      const raw = window.sessionStorage.getItem(storageKey);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (
        !parsed?.code ||
        !parsed?.expires_at ||
        new Date(parsed.expires_at).getTime() <= Date.now()
      ) {
        window.sessionStorage.removeItem(storageKey);
        return null;
      }
      return parsed;
    } catch {
      return null;
    }
  });
  const secret = tracking.handover_verified ? null : storedSecret;
  const [revealed, setRevealed] = useState(true);
  const [issued, setIssued] = useState(() => Boolean(secret));
  const [issuing, setIssuing] = useState(false);
  const issuePending = useRef(false);
  const codeCommand = useRef<{
    revision: number;
    clientId: string;
    scopeVersion?: string;
    packingRevision?: number;
  } | null>(null);
  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (tracking.handover_verified) {
      window.sessionStorage.removeItem(storageKey);
      return;
    }
    if (secret) {
      window.sessionStorage.setItem(storageKey, JSON.stringify(secret));
    } else {
      window.sessionStorage.removeItem(storageKey);
    }
  }, [secret, storageKey, tracking.handover_verified]);
  useEffect(() => {
    if (!storedSecret) return;
    const timer = window.setTimeout(
      () => setSecret(null),
      tracking.handover_verified
        ? 0
        : Math.max(0, new Date(storedSecret.expires_at).getTime() - Date.now())
    );
    return () => window.clearTimeout(timer);
  }, [storedSecret, tracking.handover_verified]);
  async function issue() {
    if (issuePending.current) return;
    issuePending.current = true;
    setIssuing(true);
    action.setError('');
    setSecret(null);
    if (
      codeCommand.current?.revision !== tracking.lifecycle_revision ||
      codeCommand.current?.scopeVersion !== tracking.scope_version ||
      codeCommand.current?.packingRevision !== tracking.packing_revision
    )
      codeCommand.current = {
        revision: tracking.lifecycle_revision,
        scopeVersion: tracking.scope_version,
        packingRevision: tracking.packing_revision,
        clientId: crypto.randomUUID(),
      };
    try {
      const result = (
        await api.post<{ code: string; expires_at: string }>(`${base}/buyer/${orderId}/code`, {
          client_id: codeCommand.current.clientId,
          expected_revision: tracking.lifecycle_revision,
          expected_scope_version: tracking.scope_version,
        })
      ).data;
      setSecret({
        ...result,
        scopeVersion: tracking.scope_version,
        packingRevision: tracking.packing_revision,
      });
      setRevealed(true);
      setIssued(true);
      codeCommand.current = null;
      await onRefresh();
    } catch (error) {
      action.setError(failure(error));
      await onRefresh().catch(() => {});
    } finally {
      issuePending.current = false;
      setIssuing(false);
    }
  }
  const busy = action.busy || issuing || disabled;
  const actions = tracking.buyer_actions ?? [];
  return (
    <section
      className={`${styles.card} ${orderStyles.lifecycle}`}
      aria-label="Your fulfilment actions"
    >
      <h2 className="font-bold text-xl">Receiving your order</h2>
      <LifecycleStatus tracking={tracking} />
      {actions.includes('notice') && (
        <div className={styles.check}>
          <h3 className="font-semibold">Your order is ready to collect</h3>
          <p>
            Read the collection location and arrangements above. Acknowledging this notice starts
            your seven-day collection window.
          </p>
          <button
            type="button"
            className={styles.button}
            disabled={busy}
            onClick={() => void action.run('notice')}
          >
            I have seen the collection notice
          </button>
        </div>
      )}
      {actions.includes('accept_extension') && tracking.extension && (
        <div className={styles.check}>
          <p>
            Choose whether to accept the proposed deadline. The existing deadline remains in place
            until you agree.
          </p>
          <div className={orderStyles.actionRow}>
            <button
              type="button"
              className={styles.button}
              disabled={busy}
              onClick={() => void action.run('extension', { accept: true })}
            >
              Accept new deadline
            </button>
            <button
              type="button"
              className={`${styles.button} ${styles.secondary}`}
              disabled={busy}
              onClick={() => void action.run('extension', { accept: false })}
            >
              Decline new deadline
            </button>
          </div>
        </div>
      )}
      {actions.includes('cancel') && (
        <div className={styles.check}>
          <label className={formStyles.ack}>
            <input
              type="checkbox"
              checked={cancelConfirmed}
              onChange={(event) => setCancelConfirmed(event.target.checked)}
              disabled={busy}
            />
            Request cancellation for this overdue order.
          </label>
          <button
            type="button"
            className={`${styles.button} ${styles.secondary}`}
            disabled={busy || !cancelConfirmed}
            onClick={() => void action.run('cancel')}
          >
            Request cancellation and refund review
          </button>
          <p className={styles.caption}>
            This requests cancellation and refund handling. It does not confirm money has been
            returned.
          </p>
        </div>
      )}
      {tracking.method === 'pickup' && actions.includes('code') && (
        <section className={styles.check} aria-label="Private handover code">
          <h3 className="font-semibold">Your handover code</h3>
          <p>
            Share this only as all the ordered goods are physically handed to you. The code confirms
            physical receipt, not product quality or payment release.
          </p>
          {secret &&
          secret.scopeVersion === tracking.scope_version &&
          secret.packingRevision === tracking.packing_revision ? (
            revealed ? (
              <>
                <output className={orderStyles.handoverCode} aria-label="Your handover code">
                  {secret.code.slice(0, 4)} {secret.code.slice(4)}
                </output>
                <p className={styles.caption}>
                  Code expires <DateLabel value={secret.expires_at} />.
                </p>
                <button type="button" className={styles.link} onClick={() => setRevealed(false)}>
                  Hide handover code
                </button>
              </>
            ) : (
              <>
                <p className={styles.caption}>
                  Code is hidden. Expires <DateLabel value={secret.expires_at} />.
                </p>
                <div className={orderStyles.actionRow}>
                  <button type="button" className={styles.button} onClick={() => setRevealed(true)}>
                    Reveal handover code
                  </button>
                  <button
                    type="button"
                    className={`${styles.button} ${styles.secondary}`}
                    disabled={busy}
                    onClick={() => void issue()}
                  >
                    {issuing ? 'Getting your code…' : 'Issue a new handover code'}
                  </button>
                </div>
              </>
            )
          ) : (
            <button
              type="button"
              className={styles.button}
              disabled={busy}
              onClick={() => void issue()}
            >
              {issuing
                ? 'Getting your code…'
                : issued
                  ? 'Issue a new handover code'
                  : 'Get handover code'}
            </button>
          )}
          <p className={styles.caption}>
            A new code replaces the previous one. Codes are private and expire after fifteen
            minutes; requests are limited.
          </p>
        </section>
      )}
      {!actions.length && !tracking.cancellation_requested && !tracking.handover_verified && (
        <p className={styles.caption}>You’ll see the next action here when this order is ready.</p>
      )}
      {action.error && (
        <InlineAlert as="p" role="alert" className={orderStyles.actionError}>
          {action.error}
        </InlineAlert>
      )}
      {action.status && <p role="status">{action.status}</p>}
    </section>
  );
}
export function MerchantLifecycle({
  orderId,
  tracking,
  onRefresh,
  disabled = false,
}: {
  orderId: string;
  tracking: FulfilmentTracking;
  onRefresh: () => Promise<void>;
  disabled?: boolean;
}) {
  const action = useCommand(
    'merchant',
    orderId,
    tracking.lifecycle_revision,
    onRefresh,
    tracking.scope_version
  );
  const busy = action.busy || disabled;
  const [cancelConfirmed, setCancelConfirmed] = useState(false);
  async function extension(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    const date = new Date(String(fields.get('until')));
    if (!Number.isFinite(date.getTime())) {
      action.setError('Choose a valid proposed date and time.');
      return;
    }
    await action.run('extension', {
      until: date.toISOString(),
      reason: String(fields.get('reason')).trim(),
    });
  }
  async function handover(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const fields = new FormData(form);
    const code = String(fields.get('code')).replace(/\s/g, '');
    if (!/^\d{8}$/.test(code)) {
      action.setError('Enter the buyer’s eight-digit handover code.');
      return;
    }
    if (await action.run('handover', { code })) form.reset();
  }
  const actions = tracking.actions ?? [];
  return (
    <section
      className={`${styles.card} ${orderStyles.lifecycle}`}
      aria-label="Pickup and handover actions"
    >
      <h2 className="font-bold text-xl">Collection and handover</h2>
      <LifecycleStatus tracking={tracking} merchant />
      {actions.includes('ready') && (
        <div className={styles.check}>
          <p>
            The packed goods are ready at the collection location. Marking ready creates a durable
            collection notice; the collection clock starts when the buyer acknowledges that notice.
          </p>
          <button
            type="button"
            className={styles.button}
            disabled={busy}
            onClick={() => void action.run('ready')}
          >
            Mark ready for collection
          </button>
        </div>
      )}
      {actions.includes('extension') && (
        <form className={formStyles.form} aria-label="Propose a new deadline" onSubmit={extension}>
          <h3 className="font-semibold">Agree a new deadline</h3>
          <p>
            The promised time has passed. Propose a new date within seven days; the buyer must
            accept it before the deadline changes.
          </p>
          <label>
            Proposed date and time
            <input type="datetime-local" name="until" required disabled={busy} />
          </label>
          <p className={styles.caption}>Enter the time in your device’s local timezone.</p>
          <label>
            Reason for the new deadline
            <textarea name="reason" required minLength={3} maxLength={500} disabled={busy} />
          </label>
          <button className={styles.button} disabled={busy}>
            Propose new deadline
          </button>
        </form>
      )}
      {actions.includes('cancel') && (
        <div className={styles.check}>
          <label className={formStyles.ack}>
            <input
              type="checkbox"
              checked={cancelConfirmed}
              onChange={(event) => setCancelConfirmed(event.target.checked)}
              disabled={busy}
            />
            Request cancellation after the missed collection deadline.
          </label>
          <button
            type="button"
            className={`${styles.button} ${styles.secondary}`}
            disabled={busy || !cancelConfirmed}
            onClick={() => void action.run('cancel')}
          >
            Request cancellation and refund review
          </button>
          <p className={styles.caption}>
            A cancellation request pauses fulfilment and requests refund handling. It does not
            confirm the buyer has received a refund.
          </p>
        </div>
      )}
      {tracking.method === 'pickup' && actions.includes('handover') && (
        <form className={formStyles.form} onSubmit={handover} aria-label="Verify physical handover">
          <h3 className="font-semibold">Confirm physical handover</h3>
          <p>
            Ask for the buyer’s code only while all ordered goods are physically handed to them.
          </p>
          <label>
            Buyer handover code
            <input
              name="code"
              type="text"
              inputMode="numeric"
              autoComplete="off"
              required
              pattern="[0-9 ]{8,12}"
              maxLength={12}
              disabled={busy}
            />
          </label>
          <label className={formStyles.ack}>
            <input name="physical" type="checkbox" required disabled={busy} />I am physically
            handing all the ordered goods to the buyer.
          </label>
          <button className={styles.button} disabled={busy}>
            Verify handover
          </button>
          <p className={styles.caption}>
            Code attempts are limited. Verification records physical receipt; quality, disputes and
            payment release remain separate.
          </p>
        </form>
      )}
      {action.error && (
        <InlineAlert as="p" role="alert" className={orderStyles.actionError}>
          {action.error}
        </InlineAlert>
      )}
      {action.status && <p role="status">{action.status}</p>}
    </section>
  );
}
