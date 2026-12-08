'use client';

import { pollingInterval } from '@/lib/query-polling';

import { InlineAlert } from '@/components/ui/inline-alert';
import { FormEvent, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import axios from 'axios';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import api from '@/config/axiosConfig';
import { useAuth } from '@/hooks/useAuth';
import { money, parseFee } from '@/lib/fulfilment';
import styles from './checkout.module.css';
import CustomSelect from '../ui/customSelect';

const root = '/api/v1/commerce/shipping';
const field =
  'block w-full rounded-lg border border-[var(--line)] bg-[var(--surface)] p-3 text-[var(--ink)]';
type Rate = {
  option_id: string;
  courier_name: string;
  service_type: string;
  customer_rate_minor: number;
  wallet_debit_minor: number;
  vat_minor: number;
  pickup_estimate: string;
  delivery_estimate: string;
  station_address?: string;
};
type Operation = {
  id: string;
  label?: string;
  kind: string;
  state: string;
  expired: boolean;
  expires_at: string;
  created_at: string;
  message?: string;
  result?: { purpose?: string; label?: string; formatted_address?: string; options?: Rate[] };
};
type Booking = {
  id: string;
  quote_id: string;
  option_id: string;
  state: string;
  message: string;
  courier_name: string;
  wallet_debit_minor: number;
  can_refresh: boolean;
  courier_status?: string;
  tracking?: { state: string; last_lookup_at?: string | null };
};
type Overview = {
  enabled: boolean;
  store_name?: string;
  environment?: 'sandbox' | 'live';
  allowed_cities?: string[];
  allowed_states?: string[];
  operations?: Operation[];
  booking_available?: boolean;
  bookings?: Booking[];
};
function failure(error: unknown) {
  if (axios.isAxiosError(error)) {
    const detail = error.response?.data?.detail;
    if (typeof detail === 'string') return detail;
    if (Array.isArray(detail))
      return 'Check the required fields and use valid contact and package details.';
  }
  return error instanceof Error
    ? error.message
    : 'The shipping provider could not be checked. Review saved preparations before trying again.';
}
function BookingControl({
  quote,
  rate,
  known,
  enabled,
  orderId,
  refresh,
}: {
  quote: Operation;
  rate: Rate;
  known?: Booking;
  enabled: boolean;
  orderId?: string | null;
  refresh: () => void;
}) {
  const [approved, setApproved] = useState(false);
  const [nonce] = useState(() => crypto.randomUUID());
  const action = useMutation({
    mutationFn: async () =>
      (
        await api.post<Booking>(
          `${root}/quotes/${quote.id}/book`,
          {
            client_id: nonce,
            option_id: rate.option_id,
            acknowledged: approved,
            expected_wallet_debit_minor: rate.wallet_debit_minor,
            ...(orderId ? { order_id: orderId } : {}),
          },
          { timeout: 30000 }
        )
      ).data,
    onSuccess: refresh,
  });
  const booking = action.data ?? known;
  const recovery = useMutation({
    mutationFn: async () =>
      (await api.post<Booking>(`${root}/bookings/${booking?.id}/refresh`, {}, { timeout: 30000 }))
        .data,
    onSuccess: refresh,
  });
  const current = known ?? recovery.data ?? booking;
  if (known && known.option_id !== rate.option_id)
    return (
      <p className={styles.caption}>
        This quote already has a booking with {known.courier_name}. Review that shipment before
        continuing.
      </p>
    );
  if (current)
    return (
      <div className="space-y-3">
        <p role="status">{current.message}</p>
        {current.courier_status && (
          <p className={styles.caption}>Courier status: {current.courier_status}</p>
        )}
        <p className={styles.caption}>
          Courier: {current.courier_name} · Agreed shipping charge:{' '}
          {money(current.wallet_debit_minor)}
        </p>
        {current.can_refresh && (
          <button
            type="button"
            className={styles.button}
            disabled={recovery.isPending}
            onClick={() => recovery.mutate()}
          >
            {recovery.isPending ? 'Checking shipment…' : 'Refresh shipment'}
          </button>
        )}
        {recovery.isError && (
          <InlineAlert as="p" role="alert">
            {failure(recovery.error)}
          </InlineAlert>
        )}
      </div>
    );
  if (!enabled) return <p className={styles.caption}>Courier booking is unavailable.</p>;
  return (
    <div className="space-y-3">
      <label className="flex items-start gap-3">
        <input
          type="checkbox"
          checked={approved}
          onChange={(e) => setApproved(e.target.checked)}
          disabled={quote.expired || action.isPending}
        />
        <span>
          I authorize {money(rate.wallet_debit_minor)} to be charged to the shipping wallet to book{' '}
          {rate.courier_name}.
        </span>
      </label>
      <button
        type="button"
        className={styles.button}
        disabled={!approved || quote.expired || action.isPending}
        onClick={() => action.mutate()}
      >
        {action.isPending
          ? 'Booking shipment…'
          : action.isError
            ? 'Check or resume booking'
            : 'Book shipment'}
      </button>
      {action.isError && (
        <InlineAlert as="p" role="alert">
          {failure(action.error)} Check or resume this same booking. Do not request a new quote
          until the result is confirmed.
        </InlineAlert>
      )}
      <p className={styles.caption}>
        Booking confirms a courier request. It does not confirm pickup or buyer receipt.
      </p>
    </div>
  );
}
function BookingHistory({ value, refresh }: { value: Booking; refresh: () => void }) {
  const check = useMutation({
    mutationFn: async () =>
      (await api.post<Booking>(`${root}/bookings/${value.id}/refresh`, {}, { timeout: 30000 }))
        .data,
    onSuccess: refresh,
  });
  return (
    <article className={styles.check}>
      <h3>{value.courier_name}</h3>
      <p>{value.message}</p>
      {value.courier_status && (
        <p className={styles.caption}>Courier status: {value.courier_status}</p>
      )}
      {value.tracking && (
        <p className={styles.caption}>
          {value.tracking.state === 'disabled'
            ? 'Automatic courier updates are disabled.'
            : value.tracking.last_lookup_at
              ? `Last automatic courier lookup: ${new Date(value.tracking.last_lookup_at).toLocaleString()}`
              : 'Awaiting automatic courier lookup.'}
          {['stale', 'delayed'].includes(value.tracking.state) &&
            ' Updates are delayed; refresh or contact support.'}
        </p>
      )}
      <p className={styles.caption}>Agreed shipping charge: {money(value.wallet_debit_minor)}</p>
      {value.can_refresh && (
        <button
          type="button"
          className={styles.button}
          disabled={check.isPending}
          onClick={() => check.mutate()}
        >
          {check.isPending ? 'Checking shipment…' : 'Refresh shipment'}
        </button>
      )}
      {check.isError && (
        <InlineAlert as="p" role="alert">
          {failure(check.error)}
        </InlineAlert>
      )}
    </article>
  );
}
function Result({ value }: { value?: Operation }) {
  if (!value) return null;
  if (value.state !== 'complete') return <p role="status">{value.message}</p>;
  return (
    <p role="status">
      {value.kind === 'address'
        ? `Validated address: ${value.result?.formatted_address}`
        : 'Courier quotes received. No shipment was booked.'}
    </p>
  );
}
function AddressForm({
  purpose,
  consent,
  refresh,
  cities,
  states,
}: {
  purpose: 'origin' | 'destination';
  consent: boolean;
  refresh: () => void;
  cities: string[];
  states: string[];
}) {
  const [selectedCity, setSelectedCity] = useState('');
  const [selectedState, setSelectedState] = useState('');
  const [nonce, setNonce] = useState(() => crypto.randomUUID());
  const command = useMutation({
    mutationFn: async (data: FormData) =>
      (
        await api.post<Operation>(
          `${root}/addresses`,
          {
            client_id: nonce,
            acknowledged: consent,
            purpose,
            label: data.get('label'),
            line: data.get('line'),
            city: data.get('city'),
            state: data.get('state'),
            phone: data.get('phone'),
            country: 'NG',
          },
          { timeout: 30000 }
        )
      ).data,
    onSuccess: refresh,
  });
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    command.mutate(new FormData(event.currentTarget));
  }
  const title = purpose === 'origin' ? 'Pickup address' : 'Destination address';

  return (
    <form
      onSubmit={submit}
      aria-label={title}
      className="space-y-3 rounded-2xl border border-[var(--line)] p-5"
    >
      <h2 className="text-xl font-semibold">{title}</h2>
      <label className="block">
        Address label
        <input
          name="label"
          className={field}
          required
          minLength={2}
          maxLength={80}
          placeholder={purpose === 'origin' ? 'Store pickup' : 'Customer destination'}
        />
      </label>
      <label className="block">
        Street and landmark
        <input name="line" className={field} required minLength={8} maxLength={300} />
      </label>
      <label className="block">
        City
        {cities.length > 0 && !cities.includes('*') ? (
          <CustomSelect
            label="City"
            name="city"
            value={selectedCity}
            options={cities.map((city) => ({
              value: city,
              label: city,
            }))}
            onChange={setSelectedCity}
            required
          />
        ) : (
          <input
            name="city"
            className={field}
            required
            minLength={2}
            maxLength={100}
            autoComplete="address-level2"
            placeholder="City or local government area"
          />
        )}
      </label>
      <label className="block">
        State
        {states.length > 0 && !states.includes('*') ? (
          <CustomSelect
            label="State"
            name="state"
            value={selectedState}
            options={states.map((state) => ({
              value: state,
              label: state,
            }))}
            onChange={(value) => setSelectedState(value)}
            required
          />
        ) : (
          <input
            name="state"
            className={field}
            required
            minLength={2}
            maxLength={100}
            autoComplete="address-level1"
            placeholder="State or FCT"
          />
        )}
      </label>
      <label className="block">
        Contact phone
        <input
          name="phone"
          className={field}
          type="tel"
          autoComplete="tel"
          required
          placeholder="080… or +234…"
        />
      </label>
      <button
        type="submit"
        className={styles.button}
        disabled={!consent || command.isPending || Boolean(command.data)}
      >
        {command.isPending ? 'Validating…' : 'Validate address'}
      </button>
      <Result value={command.data} />
      {command.isError && (
        <InlineAlert as="p" role="alert">
          {failure(command.error)}
        </InlineAlert>
      )}
      {command.data && (
        <button
          type="button"
          className={styles.link}
          onClick={() => {
            setNonce(crypto.randomUUID());
            command.reset();
          }}
        >
          Start a different address validation (may use credits)
        </button>
      )}
    </form>
  );
}
function QuoteForm({
  addresses,
  consent,
  refresh,
}: {
  addresses: Operation[];
  consent: boolean;
  refresh: () => void;
}) {
  const [serviceType, setServiceType] = useState('pickup');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [selectedAddress, setSelectedAddress] = useState('');
  const { user } = useAuth();
  const [nonce, setNonce] = useState(() => crypto.randomUUID());
  const categories = useQuery({
    queryKey: ['shipping-categories', user?.id],
    retry: false,
    staleTime: 120000,
    queryFn: async () =>
      (
        await api.get<{ categories: { id: number; name: string }[] }>(`${root}/categories`, {
          timeout: 30000,
        })
      ).data.categories,
  });
  const command = useMutation({
    mutationFn: async (data: FormData) => {
      return (
        await api.post<Operation>(
          `${root}/quotes`,
          {
            client_id: nonce,
            acknowledged: consent,
            origin_id: data.get('origin'),
            destination_id: data.get('destination'),
            category_id: Number(data.get('category')),
            pickup_date: data.get('pickup_date'),
            service_type: data.get('service_type'),
            package_items: [
              {
                name: data.get('item'),
                description: data.get('description'),
                unit_weight_kg: data.get('weight'),
                unit_amount_minor: parseFee(String(data.get('value'))),
                quantity: Number(data.get('quantity')),
              },
            ],
            dimensions_cm: {
              length: data.get('length'),
              width: data.get('width'),
              height: data.get('height'),
            },
          },
          { timeout: 30000 }
        )
      ).data;
    },
    onSuccess: refresh,
  });
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    command.mutate(new FormData(event.currentTarget));
  }
  return (
    <form
      onSubmit={submit}
      aria-label="Shipping quote"
      className="space-y-4 rounded-2xl border border-[var(--line)] p-5"
    >
      <h2 className="text-xl font-semibold">Compare courier options</h2>
      <p className={styles.caption}>
        Use real package measurements. This planning quote is separate from an order and cannot add
        a delivery charge to checkout.
      </p>
      {(['origin', 'destination'] as const).map((purpose) => (
        <label className="block" key={purpose}>
          {purpose === 'origin' ? 'Validated pickup address' : 'Validated destination'}
          <CustomSelect
            label={purpose === 'origin' ? 'Validated pickup address' : 'Validated destination'}
            name={purpose}
            value={selectedAddress}
            required
            options={[
              {
                value: '',
                label: 'Choose an address',
              },
              ...addresses
                .filter((a) => a.result?.purpose === purpose)
                .map((a) => ({
                  value: a.id,
                  label: `${a.result?.label} — ${a.result?.formatted_address}`,
                })),
            ]}
            onChange={(value) => setSelectedAddress(value)}
          />
        </label>
      ))}
      <label className="block">
        Package category
        <CustomSelect
          label="Package category"
          name="category"
          value={selectedCategory}
          required
          options={[
            { value: '', label: 'Choose a category' },
            ...(categories.data?.map((c) => ({
              value: c.id,
              label: c.name,
            })) || []),
          ]}
          onChange={(value) => setSelectedCategory(value)}
        />
      </label>
      {categories.isError && (
        <InlineAlert as="p" role="alert">
          {failure(categories.error)}{' '}
          <button type="button" className={styles.link} onClick={() => void categories.refetch()}>
            Reload categories
          </button>
        </InlineAlert>
      )}
      <label className="block">
        Pickup date
        <input name="pickup_date" className={field} type="date" required />
      </label>
      <p className={styles.caption}>
        Choose a date within seven days. After 6pm WAT, choose tomorrow or later.
      </p>
      <label className="block">
        Courier service
        <CustomSelect
          label="Service Type"
          name="service_type"
          value={serviceType}
          options={[
            {
              value: 'pickup',
              label: 'Courier collects at the pickup address',
            },
            {
              value: 'dropoff',
              label: 'Merchant takes the parcel to a courier station',
            },
          ]}
          onChange={setServiceType}
          required
        />
      </label>
      <label className="block">
        Item name
        <input name="item" className={field} required minLength={2} maxLength={100} />
      </label>
      <label className="block">
        Description
        <input name="description" className={field} required minLength={2} maxLength={300} />
      </label>
      <div className="grid gap-3 sm:grid-cols-3">
        <label>
          Unit weight (kg)
          <input
            name="weight"
            className={field}
            type="number"
            min="0.001"
            max="1000"
            step="0.001"
            required
          />
        </label>
        <label>
          Unit value (₦)
          <input name="value" className={field} type="number" min="0.01" step="0.01" required />
        </label>
        <label>
          Quantity
          <input
            name="quantity"
            className={field}
            type="number"
            min="1"
            max="1000"
            step="1"
            defaultValue="1"
            required
          />
        </label>
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        {['length', 'width', 'height'].map((d) => (
          <label key={d}>
            {d[0].toUpperCase() + d.slice(1)} (cm)
            <input
              name={d}
              className={field}
              type="number"
              min="0.001"
              max="1000"
              step="0.001"
              required
            />
          </label>
        ))}
      </div>
      <button
        type="submit"
        className={styles.button}
        disabled={
          !consent || command.isPending || Boolean(command.data) || !categories.data?.length
        }
      >
        {command.isPending ? 'Checking couriers…' : 'Get delivery quotes'}
      </button>
      <Result value={command.data} />
      {command.isError && (
        <InlineAlert as="p" role="alert">
          {failure(command.error)}
        </InlineAlert>
      )}
      {command.data && (
        <button
          type="button"
          className={styles.link}
          onClick={() => {
            setNonce(crypto.randomUUID());
            command.reset();
          }}
        >
          Prepare a new quote
        </button>
      )}
    </form>
  );
}
export default function ShippingTest() {
  const [selectedCity, setSelectedCity] = useState('');
  const { user, isInitializing } = useAuth();
  const searchParams = useSearchParams();
  const orderId = searchParams?.get('order_id') || null;
  const cache = useQueryClient();
  const [consent, setConsent] = useState(false);
  const overview = useQuery({
    queryKey: ['shipping', user?.id],
    refetchInterval: pollingInterval(30000),
    enabled: Boolean(user) && !isInitializing,
    retry: false,
    gcTime: 0,
    queryFn: async () => (await api.get<Overview>(root)).data,
  });
  const prefill = useQuery({
    queryKey: ['shipping-order-prefill', user?.id, orderId],
    enabled: Boolean(user) && !isInitializing && Boolean(orderId),
    retry: false,
    queryFn: async () =>
      (
        await api.get<{
          order_id: string;
          order_reference: string;
          recipient_address: {
            label: string;
            phone: string;
            line: string;
            city: string;
            state: string;
          };
          store_address: string;
          package_items: {
            name: string;
            description: string;
            unit_amount_minor: number;
            quantity: number;
          }[];
          booking: Booking | null;
        }>(`${root}/orders/${orderId}/prefill`)
      ).data,
  });
  const refresh = () => {
    void cache.invalidateQueries({ queryKey: ['shipping', user?.id] });
    if (orderId) {
      void cache.invalidateQueries({ queryKey: ['shipping-order-prefill', user?.id, orderId] });
    }
  };
  const addresses =
    overview.data?.operations?.filter(
      (x) => x.kind === 'address' && x.state === 'complete' && !x.expired
    ) ?? [];
  const quotes =
    overview.data?.operations?.filter((x) => x.kind === 'quote' && x.state === 'complete') ?? [];
  return (
    <section
      aria-label="Courier delivery"
      className="mx-auto max-w-5xl space-y-6 p-6 text-[var(--ink)]"
    >
      <div>
        <span className={styles.eyebrow}>Courier delivery</span>
        <h1 className="text-3xl font-bold">Delivery options</h1>
        <p className={styles.caption}>Shipbubble for {overview.data?.store_name || 'your store'}</p>
      </div>
      <Link className={styles.link} href={orderId ? `/seller/orders` : '/fulfilment'}>
        {orderId ? 'Back to seller orders' : 'Back to delivery and pickup'}
      </Link>
      {prefill.data && (
        <div className={styles.notice} role="status">
          <strong>Saved delivery plan for Order {prefill.data.order_reference}</strong>
          <p className="text-sm">
            Destination: {prefill.data.recipient_address.label} ·{' '}
            {prefill.data.recipient_address.line}, {prefill.data.recipient_address.city},{' '}
            {prefill.data.recipient_address.state} ({prefill.data.recipient_address.phone})
          </p>
          {prefill.data.package_items[0] && (
            <p className="text-sm">
              Item: {prefill.data.package_items[0].name} · Value:{' '}
              {money(prefill.data.package_items[0].unit_amount_minor)}
            </p>
          )}
          {prefill.data.booking && (
            <p className="text-sm font-semibold">
              Linked booking: {prefill.data.booking.courier_name} ·{' '}
              {prefill.data.booking.courier_status}
            </p>
          )}
        </div>
      )}
      {overview.isPending && <p role="status">Loading shipping setup…</p>}
      {overview.isError && (
        <InlineAlert as="p" role="alert">
          {failure(overview.error)}
        </InlineAlert>
      )}
      {overview.data && !overview.data.enabled && (
        <p role="status">
          Courier delivery is disabled. Configure it on the backend before continuing.
        </p>
      )}
      {orderId && (
        <p className={styles.notice}>
          Your paid order’s collection address, quantities and packing details are saved. Book its
          courier from{' '}
          <Link className={styles.link} href="/seller/orders">
            seller orders
          </Link>{' '}
          so every parcel uses that plan and the buyer’s delivery fee stays fixed.
        </p>
      )}
      {overview.data?.enabled && !orderId && (
        <>
          <div className={styles.notice}>
            {overview.data.environment === 'sandbox' &&
              'Test mode: courier results are simulated. '}
            Delivery options are available across Nigeria, subject to courier serviceability for the
            route and package. Both addresses use your account name and email with the contact phone
            you supply. Store-order delivery uses saved packing profiles and is booked from seller
            orders.
          </div>
          <label className="flex items-start gap-3">
            <input
              type="checkbox"
              checked={consent}
              onChange={(e) => setConsent(e.target.checked)}
            />
            <span>
              I have permission to share these addresses and contact details with the shipping
              provider. I understand address validation may consume provider credits.
            </span>
          </label>
          <div className="grid gap-5 md:grid-cols-2">
            <AddressForm
              purpose="origin"
              consent={consent}
              refresh={refresh}
              cities={overview.data.allowed_cities ?? []}
              states={overview.data.allowed_states ?? []}
            />
            <AddressForm
              purpose="destination"
              consent={consent}
              refresh={refresh}
              cities={overview.data.allowed_cities ?? []}
              states={overview.data.allowed_states ?? []}
            />
          </div>
          <QuoteForm addresses={addresses} consent={consent} refresh={refresh} />
          <section aria-label="Preparations needing attention" className="space-y-3">
            {overview.data.operations
              ?.filter((op) => op.state !== 'complete')
              .map((op) => (
                <div className={styles.notice} key={op.id}>
                  <strong>
                    {op.label || (op.kind === 'address' ? 'Address validation' : 'Package quote')}
                  </strong>
                  <p>
                    {op.message} Created {new Date(op.created_at).toLocaleString()}.
                  </p>
                </div>
              ))}
          </section>
          {!!overview.data?.bookings?.length && (
            <section aria-label="Your courier bookings" className="space-y-4">
              <h2 className="text-xl font-semibold">Your courier bookings</h2>
              {overview.data.bookings.map((value) => (
                <BookingHistory key={value.id} value={value} refresh={refresh} />
              ))}
            </section>
          )}
          <section aria-label="Saved delivery quotes" className="space-y-4">
            <div className="flex items-center justify-between gap-4">
              <h2 className="text-xl font-semibold">Saved courier quotes</h2>
              <button type="button" className={styles.link} onClick={refresh}>
                Refresh preparations
              </button>
            </div>
            {!quotes.length && <p>No quotes have been accepted yet.</p>}
            {quotes.map((q) => (
              <article key={q.id} className="space-y-3 rounded-2xl border border-[var(--line)] p-5">
                <p className={styles.caption}>
                  {q.expired
                    ? 'Expired — request a fresh quote'
                    : `Quote expires ${new Date(q.expires_at).toLocaleString()}`}
                </p>
                {!q.result?.options?.length && (
                  <p>No courier options were returned for this request.</p>
                )}
                {q.result?.options?.map((r) => (
                  <section key={r.option_id} className={styles.check}>
                    <h3>{r.courier_name}</h3>
                    <p>
                      {r.service_type === 'pickup'
                        ? 'Courier pickup'
                        : 'Merchant dropoff at courier station'}
                    </p>
                    <p>
                      Listed delivery rate: <strong>{money(r.customer_rate_minor)}</strong>
                    </p>
                    <p className={styles.caption}>
                      Shipping-wallet debit: {money(r.wallet_debit_minor)} · returned VAT:{' '}
                      {money(r.vat_minor)}
                    </p>
                    <p className={styles.caption}>
                      Pickup estimate: {r.pickup_estimate} · Delivery estimate:{' '}
                      {r.delivery_estimate}
                    </p>
                    {r.station_address && (
                      <p className={styles.caption}>Dropoff station: {r.station_address}</p>
                    )}
                    <p className={styles.caption}>
                      Standalone quote. Store checkout uses saved packing profiles.
                    </p>
                    <BookingControl
                      quote={q}
                      rate={r}
                      enabled={Boolean(overview.data?.booking_available)}
                      orderId={orderId}
                      known={overview.data?.bookings?.find((b) => b.quote_id === q.id)}
                      refresh={refresh}
                    />
                  </section>
                ))}
              </article>
            ))}
          </section>
        </>
      )}
    </section>
  );
}
