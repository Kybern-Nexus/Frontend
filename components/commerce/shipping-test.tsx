'use client';

import { FormEvent, useState } from 'react';
import Link from 'next/link';
import axios from 'axios';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import api from '@/config/axiosConfig';
import { useAuth } from '@/hooks/useAuth';
import { money, parseFee } from '@/lib/fulfilment';
import styles from './checkout.module.css';

const root = '/api/v1/commerce/shipping-test';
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
type Overview = {
  enabled: boolean;
  store_name?: string;
  allowed_cities?: string[];
  allowed_states?: string[];
  operations?: Operation[];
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
function Result({ value }: { value?: Operation }) {
  if (!value) return null;
  if (value.state !== 'complete') return <p role="status">{value.message}</p>;
  return (
    <p role="status">
      {value.kind === 'address'
        ? `Validated test address: ${value.result?.formatted_address}`
        : 'Sandbox courier quotes received. No shipment was booked.'}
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
  const title = purpose === 'origin' ? 'Pickup test address' : 'Destination test address';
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
          placeholder={purpose === 'origin' ? 'Store pickup' : 'Test destination'}
        />
      </label>
      <label className="block">
        Street and landmark
        <input name="line" className={field} required minLength={8} maxLength={300} />
      </label>
      <label className="block">
        City
        <select name="city" className={field}>
          {cities.map((city) => (
            <option key={city}>{city}</option>
          ))}
        </select>
      </label>
      <label className="block">
        State
        <select name="state" className={field}>
          {states.map((state) => (
            <option key={state}>{state}</option>
          ))}
        </select>
      </label>
      <label className="block">
        Your test contact phone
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
        {command.isPending ? 'Validating…' : 'Validate test address'}
      </button>
      <Result value={command.data} />
      {command.isError && <p role="alert">{failure(command.error)}</p>}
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
  const { user } = useAuth();
  const [nonce, setNonce] = useState(() => crypto.randomUUID());
  const categories = useQuery({
    queryKey: ['shipping-test-categories', user?.id],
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
      aria-label="Shipping test quote"
      className="space-y-4 rounded-2xl border border-[var(--line)] p-5"
    >
      <h2 className="text-xl font-semibold">Compare test courier options</h2>
      <p className={styles.caption}>
        Use real package measurements. This planning quote is separate from an order and cannot add
        a delivery charge to checkout.
      </p>
      {(['origin', 'destination'] as const).map((purpose) => (
        <label className="block" key={purpose}>
          {purpose === 'origin' ? 'Validated pickup address' : 'Validated destination'}
          <select
            aria-label={purpose === 'origin' ? 'Validated pickup address' : 'Validated destination'}
            name={purpose}
            className={field}
            required
            defaultValue=""
          >
            <option value="" disabled>
              Choose an address
            </option>
            {addresses
              .filter((a) => a.result?.purpose === purpose)
              .map((a) => (
                <option key={a.id} value={a.id}>
                  {a.result?.label} — {a.result?.formatted_address}
                </option>
              ))}
          </select>
        </label>
      ))}
      <label className="block">
        Package category
        <select
          aria-label="Package category"
          name="category"
          className={field}
          required
          defaultValue=""
        >
          <option value="" disabled>
            Choose a category
          </option>
          {categories.data?.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </label>
      {categories.isError && (
        <p role="alert">
          {failure(categories.error)}{' '}
          <button type="button" className={styles.link} onClick={() => void categories.refetch()}>
            Reload categories
          </button>
        </p>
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
        <select name="service_type" className={field}>
          <option value="pickup">Courier collects at the pickup address</option>
          <option value="dropoff">Merchant takes the parcel to a courier station</option>
        </select>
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
        {command.isPending ? 'Checking couriers…' : 'Get test delivery quotes'}
      </button>
      <Result value={command.data} />
      {command.isError && <p role="alert">{failure(command.error)}</p>}
      {command.data && (
        <button
          type="button"
          className={styles.link}
          onClick={() => {
            setNonce(crypto.randomUUID());
            command.reset();
          }}
        >
          Prepare a new test quote
        </button>
      )}
    </form>
  );
}
export default function ShippingTest() {
  const { user, isInitializing } = useAuth();
  const cache = useQueryClient();
  const [consent, setConsent] = useState(false);
  const overview = useQuery({
    queryKey: ['shipping-test', user?.id],
    enabled: Boolean(user) && !isInitializing,
    retry: false,
    gcTime: 0,
    queryFn: async () => (await api.get<Overview>(root)).data,
  });
  const refresh = () => {
    void cache.invalidateQueries({ queryKey: ['shipping-test', user?.id] });
  };
  const addresses =
    overview.data?.operations?.filter(
      (x) => x.kind === 'address' && x.state === 'complete' && !x.expired
    ) ?? [];
  const quotes =
    overview.data?.operations?.filter((x) => x.kind === 'quote' && x.state === 'complete') ?? [];
  return (
    <section
      aria-label="Shipbubble sandbox"
      className="mx-auto max-w-5xl space-y-6 p-6 text-[var(--ink)]"
    >
      <div>
        <span className={styles.eyebrow}>Shipping sandbox</span>
        <h1 className="text-3xl font-bold">Test delivery options</h1>
        <p className={styles.caption}>Shipbubble for {overview.data?.store_name || 'your store'}</p>
      </div>
      <Link className={styles.link} href="/fulfilment">
        Back to delivery and pickup
      </Link>
      {overview.isPending && <p role="status">Loading shipping setup…</p>}
      {overview.isError && <p role="alert">{failure(overview.error)}</p>}
      {overview.data && !overview.data.enabled && (
        <p role="status">
          Shipping sandbox is disabled. Configure it on the backend before testing.
        </p>
      )}
      {overview.data?.enabled && (
        <>
          <div className={styles.notice}>
            Sandbox only. No shipment is booked and no money is released. Test courier prices do not
            establish live Akure availability. Both addresses use your account name and email with
            the contact phone you supply.
          </div>
          <label className="flex items-start gap-3">
            <input
              type="checkbox"
              checked={consent}
              onChange={(e) => setConsent(e.target.checked)}
            />
            <span>
              I have permission to share these test addresses and contact details with the shipping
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
          <section aria-label="Saved test delivery quotes" className="space-y-4">
            <div className="flex items-center justify-between gap-4">
              <h2 className="text-xl font-semibold">Saved courier quotes</h2>
              <button type="button" className={styles.link} onClick={refresh}>
                Refresh preparations
              </button>
            </div>
            {!quotes.length && <p>No test quotes have been accepted yet.</p>}
            {quotes.map((q) => (
              <article key={q.id} className="space-y-3 rounded-2xl border border-[var(--line)] p-5">
                <p className={styles.caption}>
                  {q.expired
                    ? 'Expired — request a fresh quote'
                    : `Test quote expires ${new Date(q.expires_at).toLocaleString()}`}
                </p>
                {!q.result?.options?.length && (
                  <p>No courier options were returned for this test request.</p>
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
                      Test information only. Booking and checkout selection are not enabled.
                    </p>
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
