'use client';
import HoursSummary from '@/components/store/hours-summary';
import { useState, FormEvent } from 'react';
import { MapPin, Truck } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import axios from 'axios';
import api from '@/config/axiosConfig';
import { useAuth } from '@/hooks/useAuth';
import styles from './checkout.module.css';
import { FulfilmentData, FulfilmentChoice, money } from '@/lib/fulfilment';

type LiveRateOption = {
  option_id: string;
  courier_name: string;
  service_type: string;
  customer_rate_minor: number;
  pickup_estimate: string;
  delivery_estimate: string;
};

type SavedDeliveryAddress = {
  recipient: string;
  phone: string;
  line: string;
  city: string;
  state: string;
};

function addressStorageKey(userId?: string | null) {
  return `martsplaza:delivery-address:${userId || 'guest'}`;
}

function loadSavedAddress(key: string): SavedDeliveryAddress | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<SavedDeliveryAddress>;
    if (
      parsed &&
      typeof parsed.recipient === 'string' &&
      typeof parsed.phone === 'string' &&
      typeof parsed.line === 'string' &&
      typeof parsed.city === 'string' &&
      typeof parsed.state === 'string' &&
      parsed.recipient.trim().length >= 2 &&
      parsed.phone.trim().length >= 7 &&
      parsed.line.trim().length >= 8 &&
      parsed.city.trim().length >= 2 &&
      parsed.state.trim().length >= 2
    ) {
      return {
        recipient: parsed.recipient.trim(),
        phone: parsed.phone.trim(),
        line: parsed.line.trim(),
        city: parsed.city.trim(),
        state: parsed.state.trim(),
      };
    }
    return null;
  } catch {
    return null;
  }
}

function saveAddress(key: string, addr: SavedDeliveryAddress) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(key, JSON.stringify(addr));
  } catch {
    // Ignore storage quota / privacy mode errors
  }
}

function estimateDeliveryHours(estimate: string): number {
  const text = (estimate || '').toLowerCase();
  if (!text) return 72;
  if (text.includes('same day') || text.includes('today')) return 8;
  const hourRange = text.match(/(\d+)\s*[-–to]+\s*(\d+)\s*hour/);
  if (hourRange) return (Number(hourRange[1]) + Number(hourRange[2])) / 2;
  const singleHour = text.match(/(\d+)\s*hour/);
  if (singleHour) return Number(singleHour[1]);
  const dayRange = text.match(/(\d+)\s*[-–to]+\s*(\d+)\s*(?:business\s*)?day/);
  if (dayRange) return ((Number(dayRange[1]) + Number(dayRange[2])) / 2) * 24;
  const singleDay = text.match(/(\d+)\s*(?:business\s*)?day/);
  if (singleDay) return Number(singleDay[1]) * 24;
  return 72;
}

function pickBestRateOption(options: LiveRateOption[]): LiveRateOption {
  if (options.length === 1) return options[0];
  const prices = options.map((o) => o.customer_rate_minor);
  const times = options.map((o) => estimateDeliveryHours(o.delivery_estimate));
  const minPrice = Math.min(...prices);
  const maxPrice = Math.max(...prices);
  const minTime = Math.min(...times);
  const maxTime = Math.max(...times);

  let bestIdx = 0;
  let bestScore = Number.POSITIVE_INFINITY;
  options.forEach((opt, idx) => {
    const priceNorm =
      maxPrice > minPrice ? (opt.customer_rate_minor - minPrice) / (maxPrice - minPrice) : 0;
    const timeNorm = maxTime > minTime ? (times[idx] - minTime) / (maxTime - minTime) : 0;
    const score = 0.6 * priceNorm + 0.4 * timeNorm;
    if (
      score < bestScore ||
      (score === bestScore && opt.customer_rate_minor < options[bestIdx].customer_rate_minor)
    ) {
      bestScore = score;
      bestIdx = idx;
    }
  });
  return options[bestIdx];
}

type Props = {
  storeId: string;
  storeName: string;
  disabled: boolean;
  onReview: (choice: FulfilmentChoice | null) => void;
};

function PickerForm({
  storeId,
  storeName,
  disabled,
  onReview,
  data,
}: Props & { data: FulfilmentData }) {
  const { user } = useAuth();
  const storageKey = addressStorageKey(user?.id);
  const [savedAddress, setSavedAddress] = useState<SavedDeliveryAddress | null>(() =>
    loadSavedAddress(storageKey)
  );
  const [editingAddress, setEditingAddress] = useState<boolean>(
    () => !loadSavedAddress(storageKey)
  );

  const defaultName = user?.first_name ? `${user.first_name} ${user.last_name || ''}`.trim() : '';
  const [recipient, setRecipient] = useState(savedAddress?.recipient ?? defaultName);
  const [phone, setPhone] = useState(savedAddress?.phone ?? '');
  const [line, setLine] = useState(savedAddress?.line ?? '');
  const [city, setCity] = useState(savedAddress?.city ?? '');
  const [stateValue, setStateValue] = useState(savedAddress?.state ?? '');

  const [method, setMethod] = useState<'pickup' | 'delivery'>('delivery');
  const [loadingRates, setLoadingRates] = useState(false);
  const [ratesError, setRatesError] = useState('');
  const selected = data ? data.terms[method] : null;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!data) return;

    if (method === 'pickup') {
      onReview({
        method: 'pickup',
        expected_settings_revision: data.revision,
        expected_fee_minor: data.terms.pickup.fee_minor,
      });
      return;
    }

    const activeAddress: SavedDeliveryAddress =
      !editingAddress && savedAddress
        ? savedAddress
        : {
            recipient: recipient.trim(),
            phone: phone.trim(),
            line: line.trim(),
            city: city.trim(),
            state: stateValue.trim(),
          };

    if (
      activeAddress.recipient.length < 2 ||
      activeAddress.phone.length < 7 ||
      activeAddress.line.length < 8 ||
      activeAddress.city.length < 2 ||
      !activeAddress.state
    ) {
      setRatesError('Please fill in all recipient delivery address fields.');
      return;
    }

    setLoadingRates(true);
    setRatesError('');
    try {
      const res = await api.post<{
        id: string;
        state: string;
        message?: string;
        result?: { options?: LiveRateOption[] };
      }>(
        '/api/v1/commerce/shipping/checkout-rates',
        {
          client_id: crypto.randomUUID(),
          store_id: storeId,
          address: { ...activeAddress, country: 'NG' },
        },
        { timeout: 30000 }
      );
      const opts = res.data.result?.options ?? [];
      if (res.data.state !== 'complete' || !opts.length) {
        setRatesError(
          res.data.message || 'No live delivery options were returned for this address.'
        );
        return;
      }

      const bestRate = pickBestRateOption(opts);
      saveAddress(storageKey, activeAddress);
      setSavedAddress(activeAddress);
      setEditingAddress(false);

      onReview({
        method: 'delivery',
        expected_settings_revision: data.revision,
        expected_fee_minor: bestRate.customer_rate_minor,
        address: {
          ...activeAddress,
          country: 'NG' as const,
        },
        shipping_quote_id: res.data.id,
        shipping_option_id: bestRate.option_id,
      });
    } catch (err) {
      const detail = axios.isAxiosError(err) ? err.response?.data?.detail : null;
      setRatesError(
        typeof detail === 'string'
          ? detail
          : 'Could not calculate delivery cost right now. Please try again.'
      );
    } finally {
      setLoadingRates(false);
    }
  }

  return (
    <form
      className={styles.form}
      onSubmit={(e) => void submit(e)}
      aria-label={`Checkout options from ${storeName}`}
    >
      <label>
        Fulfilment for {storeName}
        <select
          aria-label={`Fulfilment for ${storeName}`}
          value={method}
          onChange={(e) => {
            setMethod(e.target.value as typeof method);
            setRatesError('');
          }}
        >
          <option value="delivery">MartsPlaza delivery</option>
          {data?.terms.pickup.enabled && <option value="pickup">Store pickup</option>}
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
              {method === 'delivery'
                ? 'Calculated on checkout review'
                : selected.fee_minor === null
                  ? 'Needs confirmation'
                  : selected.fee_minor === 0
                    ? 'Free (₦0.00)'
                    : money(selected.fee_minor)}
            </strong>
          </div>
          {method === 'delivery' && (
            <p className="text-xs leading-relaxed text-[var(--muted)]">
              We automatically select the best delivery option for your address based on speed and
              price, and show the exact fee on your checkout review.
            </p>
          )}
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
          <div className="flex items-center justify-between gap-2">
            <legend>Delivery address in Nigeria</legend>
            {savedAddress && !editingAddress && (
              <button
                type="button"
                className={styles.link}
                onClick={() => {
                  setRecipient(savedAddress.recipient);
                  setPhone(savedAddress.phone);
                  setLine(savedAddress.line);
                  setCity(savedAddress.city);
                  setStateValue(savedAddress.state);
                  setEditingAddress(true);
                  setRatesError('');
                }}
              >
                Change address
              </button>
            )}
            {savedAddress && editingAddress && (
              <button
                type="button"
                className={styles.link}
                onClick={() => {
                  setEditingAddress(false);
                  setRatesError('');
                }}
              >
                Use saved address
              </button>
            )}
          </div>

          {savedAddress && !editingAddress ? (
            <div className="rounded-xl border border-[var(--line)] bg-[var(--surface)] p-3.5 text-xs space-y-1">
              <p className="font-bold text-[var(--ink)]">{savedAddress.recipient}</p>
              <p className="text-[var(--muted)]">{savedAddress.phone}</p>
              <p className="text-[var(--ink)]">{savedAddress.line}</p>
              <p className="text-[var(--muted)]">
                {savedAddress.city}, {savedAddress.state}
              </p>
            </div>
          ) : (
            <>
              <label>
                Recipient name
                <input
                  name="recipient"
                  value={recipient}
                  onChange={(e) => setRecipient(e.target.value)}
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
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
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
                  value={line}
                  onChange={(e) => setLine(e.target.value)}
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
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  required
                  minLength={2}
                  maxLength={100}
                  autoComplete="shipping address-level2"
                />
              </label>
              <label>
                State
                <select
                  name="state"
                  required
                  value={stateValue}
                  onChange={(e) => setStateValue(e.target.value)}
                >
                  <option value="" disabled>
                    Choose state
                  </option>
                  {data.states.map((state) => (
                    <option key={state} value={state}>
                      {state}
                    </option>
                  ))}
                </select>
              </label>
            </>
          )}

          {ratesError && (
            <p role="alert" className="text-xs text-red-600 pt-1">
              {ratesError}
            </p>
          )}
        </fieldset>
      )}

      <button
        type="submit"
        className={styles.button}
        disabled={
          disabled ||
          loadingRates ||
          !data?.accepting_orders ||
          (method === 'pickup' && !data.terms.pickup.enabled)
        }
      >
        {loadingRates ? 'Calculating best delivery…' : `Review checkout from ${storeName}`}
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
          storeId={props.storeId}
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
