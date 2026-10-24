'use client';
import { useState, FormEvent } from 'react';
import { useQuery } from '@tanstack/react-query';
import api from '@/config/axiosConfig';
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
    <form className="space-y-3" onSubmit={submit} aria-label={`Checkout options from ${storeName}`}>
      <label className="block">
        Fulfilment for {storeName}
        <select
          aria-label={`Fulfilment for ${storeName}`}
          className="ml-2 border p-2"
          value={method}
          onChange={(e) => setMethod(e.target.value as typeof method)}
        >
          <option value="">Confirm fulfilment later</option>
          {data?.terms.pickup.enabled && <option value="pickup">Store pickup</option>}
          {data?.terms.delivery.enabled && <option value="delivery">Seller delivery</option>}
        </select>
      </label>
      {selected && (
        <>
          <p>
            {selected.fee_minor === null
              ? 'Fee needs confirmation'
              : `Fulfilment fee: ${money(selected.fee_minor)}`}
          </p>
          {selected.instructions && <p>{selected.instructions}</p>}
        </>
      )}
      {method === 'pickup' && data && (
        <>
          <p>Collect from {data.terms.pickup.address}</p>
          <p>
            {data.terms.pickup.ready_within_days === null
              ? 'Pickup timing needs confirmation.'
              : `Seller prepares pickup within ${data.terms.pickup.ready_within_days} days.`}
          </p>
        </>
      )}
      {method === 'delivery' && data && (
        <fieldset className="space-y-2">
          <legend>Recipient address in Nigeria</legend>
          <label className="block">
            Recipient name
            <input
              name="recipient"
              className="block w-full border p-2"
              required
              minLength={2}
              maxLength={100}
              autoComplete="shipping name"
            />
          </label>
          <label className="block">
            Recipient phone
            <input
              name="phone"
              className="block border p-2"
              required
              pattern="\+?[0-9]{7,15}"
              type="tel"
              autoComplete="shipping tel"
            />
          </label>
          <label className="block">
            Delivery address
            <input
              name="line"
              className="block w-full border p-2"
              required
              minLength={8}
              maxLength={300}
              autoComplete="shipping street-address"
            />
          </label>
          <label className="block">
            City
            <input
              name="city"
              className="block border p-2"
              required
              minLength={2}
              maxLength={100}
              autoComplete="shipping address-level2"
            />
          </label>
          <label className="block">
            State
            <select name="state" className="block border p-2" required defaultValue="">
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
        className="rounded bg-emerald-800 p-2 text-white"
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
          <button type="button" className="underline" onClick={() => void options.refetch()}>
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
      <p>If these options change, please choose fulfilment again.</p>
    </div>
  );
}
