'use client';
import HoursSummary from '@/components/store/hours-summary';
import { useState, FormEvent } from 'react';
import { MapPin, Truck } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import api from '@/config/axiosConfig';
import styles from './checkout.module.css';
import { FulfilmentData, FulfilmentChoice, money } from '@/lib/fulfilment';

type Props = {
  storeId: string;
  storeName: string;
  disabled: boolean;
  onReview: (choice: FulfilmentChoice | null) => void;
};
function PickerForm({
  storeName,
  disabled,
  onReview,
  data,
}: Omit<Props, 'storeId'> & { data: FulfilmentData }) {
  const [method, setMethod] = useState<'' | 'pickup' | 'delivery'>('');
  const selected = data && method ? data.terms[method] : null;
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!data) return;
    if (!method) {
      onReview(null);
      return;
    }
    const fields = new FormData(event.currentTarget);
    onReview({
      method,
      expected_settings_revision: data.revision,
      expected_fee_minor: data.terms[method].fee_minor,
      ...(method === 'delivery'
        ? {
            address: {
              recipient: String(fields.get('recipient')),
              phone: String(fields.get('phone')),
              line: String(fields.get('line')),
              city: String(fields.get('city')),
              state: String(fields.get('state')),
              country: 'NG' as const,
            },
          }
        : {}),
    });
  }
  return (
    <form
      className={styles.form}
      onSubmit={submit}
      aria-label={`Checkout options from ${storeName}`}
    >
      <label>
        Fulfilment for {storeName}
        <select
          aria-label={`Fulfilment for ${storeName}`}

          value={method}
          onChange={(e) => setMethod(e.target.value as typeof method)}
        >
          <option value="">Confirm fulfilment later</option>
          {data?.terms.pickup.enabled && <option value="pickup">Store pickup</option>}
          {data?.terms.delivery.enabled && <option value="delivery">Seller delivery</option>}
        </select>
      </label>
      {selected && (
        <div className="rounded-xl border border-[var(--line)] bg-[var(--surface)] p-4 space-y-2.5 text-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--muted)]">
              <Truck className="h-3.5 w-3.5 text-[var(--orange)]" aria-hidden="true" />
              Fulfilment fee
            </span>
            <strong className="text-sm font-bold text-[var(--ink)]">
              {selected.fee_minor === null
                ? 'Needs confirmation'
                : selected.fee_minor === 0
                  ? 'Free (₦0.00)'
                  : money(selected.fee_minor)}
            </strong>
          </div>
          {method === 'pickup' && data && (
            <>
              <div className="flex items-start gap-2 text-xs leading-relaxed text-[var(--ink)]">
                <MapPin
                  className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--orange)]"
                  aria-hidden="true"
                />
                <span>Collect from {data.terms.pickup.address}</span>
              </div>
              <p className="text-xs text-[var(--muted)]">
                {data.terms.pickup.ready_within_days === null
                  ? 'Pickup timing needs confirmation.'
                  : `Seller prepares pickup within ${data.terms.pickup.ready_within_days} days.`}
              </p>
            </>
          )}
          {selected.instructions && (
            <p className="text-xs leading-relaxed text-[var(--muted)]">{selected.instructions}</p>
          )}
        </div>
      )}
      {method === 'pickup' && data && (
        <HoursSummary hours={data.business_hours} timeZone={data.hours_timezone} />
      )}
      {method === 'delivery' && data && (
        <fieldset>
          <legend>Recipient address in Nigeria</legend>
          <label>
            Recipient name
            <input
              name="recipient"

              required
              minLength={2}
              maxLength={100}
              autoComplete="shipping name"
            />
          </label>
          <label>
            Recipient phone
            <input
              name="phone"

              required
              pattern="\+?[0-9]{7,15}"
              type="tel"
              autoComplete="shipping tel"
            />
          </label>
          <label>
            Delivery address
            <input
              name="line"

              required
              minLength={8}
              maxLength={300}
              autoComplete="shipping street-address"
            />
          </label>
          <label>
            City
            <input
              name="city"

              required
              minLength={2}
              maxLength={100}
              autoComplete="shipping address-level2"
            />
          </label>
          <label>
            State
            <select name="state" required defaultValue="">
              <option value="" disabled>
                Choose state
              </option>
              {(data.terms.delivery.coverage === 'nationwide'
                ? data.states
                : data.terms.delivery.states
              ).map((state) => (
                <option key={state} value={state}>
                  {state}
                </option>
              ))}
            </select>
          </label>
          <p>
            {data.terms.delivery.dispatch_within_days === null
              ? 'Dispatch timing needs confirmation.'
              : `Seller dispatches within ${data.terms.delivery.dispatch_within_days} days.`}
          </p>
          <p>
            {data.terms.delivery.estimated_min_days === null
              ? 'Delivery timing needs confirmation.'
              : `Seller estimates delivery ${data.terms.delivery.estimated_min_days}–${data.terms.delivery.estimated_max_days} days after dispatch.`}
          </p>
        </fieldset>
      )}
      <button
        type="submit"
        className={styles.button}
        disabled={disabled || !data?.accepting_orders || !!(selected && !selected.enabled)}
      >
        Review checkout from {storeName}
      </button>
    </form>
  );
}

export default function FulfilmentPicker(props: Props) {
  const options = useQuery({
    queryKey: ['store-fulfilment', props.storeId],
    queryFn: async () =>
      (await api.get<FulfilmentData>(`/api/v1/commerce/fulfilment/stores/${props.storeId}`)).data,
    retry: false,
  });
  return (
    <div>
      {options.isPending && <p role="status">Loading fulfilment options…</p>}
      {options.isError && (
        <p role="alert">
          Could not load fulfilment options.{' '}
          <button type="button" className={styles.link} onClick={() => void options.refetch()}>
            Try again
          </button>
        </p>
      )}
      {options.data && (
        <PickerForm
          {...props}
          data={options.data}
          key={`${options.data.revision}:${options.data.accepting_orders}`}
          disabled={props.disabled || options.isFetching || options.isError}
        />
      )}
      <p className={`${styles.caption} mt-3`}>
        If these options change, please choose fulfilment again.
      </p>
    </div>
  );
}
