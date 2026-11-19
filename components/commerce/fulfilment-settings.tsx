'use client';
import Link from 'next/link';
import { isAxiosError } from 'axios';
import { useState, FormEvent } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, RefreshCw, Truck } from 'lucide-react';
import api from '@/config/axiosConfig';
import { useAuth } from '@/hooks/useAuth';
import { FulfilmentData, feeInput, parseFee } from '@/lib/fulfilment';
import HoursEditor from '@/components/store/hours-editor';
import type { BusinessHours } from '@/lib/store-hours';
import dash from '@/components/seller/MerchantDashboard.module.css';
import ReturnPolicySettings from './return-policy-settings';
import { FieldInfo } from './field-info';

const path = '/api/v1/commerce/fulfilment/merchant';
const inputClass =
  'mt-1.5 block w-full rounded-xl border border-[var(--line)] bg-[var(--paper,#fff)] px-3 py-2 text-sm text-[var(--ink)]';
const fieldsetClass =
  'space-y-4 rounded-xl border border-[var(--line)] bg-[var(--surface)] p-4 sm:p-5';

function SettingsForm({
  data,
  storeLocation,
  onSaved,
}: {
  data: FulfilmentData;
  storeLocation?: string | null;
  onSaved: () => void;
}) {
  const cache = useQueryClient();
  const [hours, setHours] = useState<BusinessHours>(data.business_hours || {});
  const [pickup, setPickup] = useState(data.terms.pickup);
  const [delivery, setDelivery] = useState(data.terms.delivery);
  const [pickupFee, setPickupFee] = useState(feeInput(pickup.fee_minor));
  const [deliveryFee, setDeliveryFee] = useState(feeInput(delivery.fee_minor));
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  const trimmedStoreLocation = storeLocation?.trim() || '';
  const usingStoreAddress =
    Boolean(trimmedStoreLocation) && pickup.address.trim() === trimmedStoreLocation;

  async function submit(event: FormEvent) {
    event.preventDefault();
    setMessage('');
    setBusy(true);
    try {
      await api.put(path, {
        expected_revision: data.revision,
        business_hours: hours,
        expected_business_hours: data.business_hours || {},
        pickup: { ...pickup, fee_minor: parseFee(pickupFee) },
        delivery: { ...delivery, fee_minor: parseFee(deliveryFee) },
      });
      onSaved();
      await cache.invalidateQueries({ queryKey: ['fulfilment-settings'] });
      await cache.invalidateQueries({ queryKey: ['store-fulfilment'] });
    } catch (error) {
      setMessage(
        isAxiosError(error) && typeof error.response?.data?.detail === 'string'
          ? error.response.data.detail
          : 'Could not save. Check the fields, or refresh if these settings changed elsewhere.'
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-6" aria-label="Store fulfilment settings">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--line)] pb-4">
        <div>
          <span className={dash.eyebrow}>Store configuration</span>
          <h2 className="text-lg font-bold text-[var(--ink)]">{data.store_name}</h2>
        </div>
        <span className={dash.pill}>
          {pickup.enabled || delivery.enabled ? 'Options active' : 'Setup needed'}
        </span>
      </div>

      <p className="text-xs leading-relaxed text-[var(--muted)]">
        Fees apply once per store checkout. Leave a fee or timing blank when it needs confirmation.
        Enter zero only when you offer it free.
      </p>

      <HoursEditor hours={hours} onChange={setHours} disabled={busy} />

      <fieldset className={fieldsetClass} disabled={busy}>
        <legend className="inline-flex items-center gap-1.5 px-1 text-sm font-bold text-[var(--ink)]">
          <span>Store pickup</span>
          <FieldInfo
            label="Store pickup"
            description="Allows buyers to collect paid orders directly from your physical store during your open hours."
          />
        </legend>
        <p className="text-xs text-[var(--muted)]">
          Customers can see the collection address when pickup is enabled.
        </p>

        <div className="space-y-2.5">
          <label className="flex items-center gap-2 text-sm text-[var(--ink)]">
            <input
              type="checkbox"
              checked={pickup.enabled}
              onChange={(e) => setPickup({ ...pickup, enabled: e.target.checked })}
            />
            <span>Offer store pickup</span>
            <FieldInfo
              label="Offer store pickup"
              description="Shows Store pickup as a selectable option in the buyer's cart for this store."
            />
          </label>
          <label className="flex items-center gap-2 text-sm text-[var(--ink)]">
            <input
              type="checkbox"
              required={pickup.enabled}
              checked={pickup.physical_location_confirmed}
              onChange={(e) =>
                setPickup({ ...pickup, physical_location_confirmed: e.target.checked })
              }
            />
            <span>I confirm this is a physical location where customers can collect orders</span>
            <FieldInfo
              label="Physical location confirmation"
              description="Required when pickup is enabled to confirm buyers can safely visit this address to collect orders."
            />
          </label>
        </div>

        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label
              htmlFor="pickup-collection-address"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--ink)]"
            >
              <span>Collection address</span>
              <FieldInfo
                label="Collection address"
                description="The exact street address or landmark where buyers will pick up their order (minimum 8 characters)."
              />
            </label>
            {trimmedStoreLocation && (
              <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-[var(--orange)]">
                <input
                  type="checkbox"
                  checked={usingStoreAddress}
                  onChange={(e) => {
                    if (e.target.checked) {
                      setPickup({ ...pickup, address: trimmedStoreLocation });
                    }
                  }}
                />
                <span>Use same address as store address</span>
              </label>
            )}
          </div>
          <input
            id="pickup-collection-address"
            className={inputClass}
            value={pickup.address}
            required={pickup.enabled}
            minLength={8}
            maxLength={500}
            placeholder={trimmedStoreLocation || 'Enter pickup street address and landmark'}
            onChange={(e) => setPickup({ ...pickup, address: e.target.value })}
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <label className="block text-xs font-semibold text-[var(--ink)]">
            <span className="inline-flex items-center gap-1.5">
              <span>Pickup fee (₦)</span>
              <FieldInfo
                label="Pickup fee"
                description="Fee charged once per store checkout for pickup orders. Enter 0 for free pickup, or leave blank if fee needs confirmation."
              />
            </span>
            <input
              className={inputClass}
              type="number"
              min="0"
              step="0.01"
              value={pickupFee}
              placeholder="Needs confirmation"
              onChange={(e) => setPickupFee(e.target.value)}
            />
          </label>
          <label className="block text-xs font-semibold text-[var(--ink)]">
            <span className="inline-flex items-center gap-1.5">
              <span>Ready for pickup within (days)</span>
              <FieldInfo
                label="Ready for pickup within"
                description="Number of days (1–7) after payment confirmation before the order is ready for customer pickup."
              />
            </span>
            <input
              className={inputClass}
              type="number"
              min="1"
              max="7"
              value={pickup.ready_within_days ?? ''}
              placeholder="e.g. 1"
              onChange={(e) =>
                setPickup({
                  ...pickup,
                  ready_within_days: e.target.value ? Number(e.target.value) : null,
                })
              }
            />
          </label>
        </div>

        <label className="block text-xs font-semibold text-[var(--ink)]">
          <span className="inline-flex items-center gap-1.5">
            <span>Pickup instructions</span>
            <FieldInfo
              label="Pickup instructions"
              description="Optional directions shown to buyers (e.g., gate code, floor number, or who to ask for)."
            />
          </span>
          <textarea
            className={inputClass}
            rows={2}
            maxLength={1000}
            placeholder="e.g., Ask for the online orders desk at the main entrance."
            value={pickup.instructions}
            onChange={(e) => setPickup({ ...pickup, instructions: e.target.value })}
          />
        </label>
      </fieldset>

      <fieldset className={fieldsetClass} disabled={busy}>
        <legend className="inline-flex items-center gap-1.5 px-1 text-sm font-bold text-[var(--ink)]">
          <span>Seller delivery</span>
          <FieldInfo
            label="Seller delivery"
            description="Allows buyers to choose delivery arranged directly by your store (separate from MartsPlaza courier delivery)."
          />
        </legend>

        <label className="flex items-center gap-2 text-sm text-[var(--ink)]">
          <input
            type="checkbox"
            checked={delivery.enabled}
            onChange={(e) => setDelivery({ ...delivery, enabled: e.target.checked })}
          />
          <span>Offer seller delivery</span>
          <FieldInfo
            label="Offer seller delivery"
            description="Shows Seller delivery as an option in the buyer's cart when their state is within your coverage."
          />
        </label>

        <label className="block text-xs font-semibold text-[var(--ink)]">
          <span className="inline-flex items-center gap-1.5">
            <span>Delivery coverage</span>
            <FieldInfo
              label="Delivery coverage"
              description="Choose whether your store delivers only to selected Nigerian states or nationwide."
            />
          </span>
          <select
            className={inputClass}
            value={delivery.coverage}
            onChange={(e) =>
              setDelivery({
                ...delivery,
                coverage: e.target.value as 'states' | 'nationwide',
                states: [],
              })
            }
          >
            <option value="states">Selected states</option>
            <option value="nationwide">Nationwide in Nigeria</option>
          </select>
        </label>

        {delivery.coverage === 'states' && (
          <fieldset className="grid max-h-48 grid-cols-2 gap-2 overflow-y-auto rounded-xl border border-[var(--line)] bg-[var(--paper,#fff)] p-3 text-xs text-[var(--ink)] sm:grid-cols-3">
            <legend className="inline-flex items-center gap-1.5 px-1 font-semibold">
              <span>Delivery states</span>
              <FieldInfo
                label="Delivery states"
                description="Select every state your store can deliver to."
              />
            </legend>
            {data.states.map((state) => (
              <label key={state} className="flex items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={delivery.states.includes(state)}
                  onChange={(e) =>
                    setDelivery({
                      ...delivery,
                      states: e.target.checked
                        ? [...delivery.states, state]
                        : delivery.states.filter((s) => s !== state),
                    })
                  }
                />
                <span>{state}</span>
              </label>
            ))}
          </fieldset>
        )}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <label className="block text-xs font-semibold text-[var(--ink)]">
            <span className="inline-flex items-center gap-1.5">
              <span>Delivery fee (₦)</span>
              <FieldInfo
                label="Delivery fee"
                description="Flat delivery fee per store checkout. Enter 0 for free delivery, or leave blank if fee needs confirmation."
              />
            </span>
            <input
              className={inputClass}
              type="number"
              min="0"
              step="0.01"
              value={deliveryFee}
              placeholder="Needs confirmation"
              onChange={(e) => setDeliveryFee(e.target.value)}
            />
          </label>
          <label className="block text-xs font-semibold text-[var(--ink)]">
            <span className="inline-flex items-center gap-1.5">
              <span>Dispatch within (days)</span>
              <FieldInfo
                label="Dispatch within"
                description="How many days (1–7) after payment confirmation it takes your store to hand the order to a rider/courier."
              />
            </span>
            <input
              className={inputClass}
              type="number"
              min="1"
              max="7"
              value={delivery.dispatch_within_days ?? ''}
              placeholder="e.g. 2"
              onChange={(e) =>
                setDelivery({
                  ...delivery,
                  dispatch_within_days: e.target.value ? Number(e.target.value) : null,
                })
              }
            />
          </label>
          <label className="block text-xs font-semibold text-[var(--ink)]">
            <span className="inline-flex items-center gap-1.5">
              <span>Estimated delivery, min (days)</span>
              <FieldInfo
                label="Minimum delivery days"
                description="Earliest expected arrival in days (1–60) after the order has been dispatched."
              />
            </span>
            <input
              className={inputClass}
              type="number"
              min="1"
              max="60"
              value={delivery.estimated_min_days ?? ''}
              placeholder="e.g. 1"
              onChange={(e) =>
                setDelivery({
                  ...delivery,
                  estimated_min_days: e.target.value ? Number(e.target.value) : null,
                })
              }
            />
          </label>
          <label className="block text-xs font-semibold text-[var(--ink)]">
            <span className="inline-flex items-center gap-1.5">
              <span>Estimated delivery, max (days)</span>
              <FieldInfo
                label="Maximum delivery days"
                description="Latest expected arrival in days (1–60) after the order has been dispatched."
              />
            </span>
            <input
              className={inputClass}
              type="number"
              min="1"
              max="60"
              value={delivery.estimated_max_days ?? ''}
              placeholder="e.g. 5"
              onChange={(e) =>
                setDelivery({
                  ...delivery,
                  estimated_max_days: e.target.value ? Number(e.target.value) : null,
                })
              }
            />
          </label>
        </div>

        <label className="block text-xs font-semibold text-[var(--ink)]">
          <span className="inline-flex items-center gap-1.5">
            <span>Delivery instructions</span>
            <FieldInfo
              label="Delivery instructions"
              description="Optional notes shown to buyers (e.g., same-day dispatch cutoff times or rider call notice)."
            />
          </span>
          <textarea
            className={inputClass}
            rows={2}
            maxLength={1000}
            placeholder="e.g., Orders paid before 2pm ship same day."
            value={delivery.instructions}
            onChange={(e) => setDelivery({ ...delivery, instructions: e.target.value })}
          />
        </label>
      </fieldset>

      <p className="text-xs text-[var(--muted)]">
        MartsPlaza delivery is not available yet. These options describe fulfilment arranged by your
        store.
      </p>

      <div className="flex flex-wrap items-center gap-3">
        <button disabled={busy} className={dash.primaryBtn}>
          {busy ? 'Saving…' : 'Save fulfilment settings'}
        </button>
        {message && (
          <p role="status" className="text-xs font-medium text-[var(--orange)]">
            {message}
          </p>
        )}
      </div>
    </form>
  );
}

export default function FulfilmentSettings() {
  const { user, isInitializing } = useAuth();
  const [savedMessage, setSavedMessage] = useState('');
  const data = useQuery({
    queryKey: ['fulfilment-settings', user?.id],
    enabled: !!user && !isInitializing,
    queryFn: async () => (await api.get<FulfilmentData>(path)).data,
    retry: false,
    gcTime: 0,
  });
  const ownedStore = useQuery({
    queryKey: ['fulfilment-owned-store', user?.id],
    enabled: !!user && !isInitializing,
    queryFn: async () => {
      try {
        return (await api.get<{ data?: { location?: string | null } }>('/api/v1/store/store')).data
          ?.data;
      } catch {
        return null;
      }
    },
    retry: false,
  });

  return (
    <div className={dash.container}>
      <div className="mb-4">
        <Link
          href="/seller"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--muted)] transition hover:text-[var(--orange)]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to merchant dashboard</span>
        </Link>
      </div>

      <div className={dash.dashboardTop}>
        <div>
          <span className={dash.eyebrow}>Fulfilment &amp; store hours</span>
          <h1 className={dash.dashboardTitle}>Delivery and pickup</h1>
          <p className={dash.subheading}>
            Configure opening hours, store pickup, seller delivery, and return policy terms.
          </p>
        </div>
        <div className={dash.headerActions}>
          <button
            type="button"
            className={dash.btnSecondarySmall}
            onClick={() => void data.refetch()}
          >
            <RefreshCw className="mr-1.5 inline h-3.5 w-3.5" />
            Refresh settings
          </button>
          <Link href="/fulfilment/shipping" className={dash.storefrontLink}>
            <Truck className="mr-1.5 inline h-3.5 w-3.5" />
            Courier delivery options
          </Link>
        </div>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-[1fr_320px]">
        <div className="space-y-6">
          <section className={dash.card}>
            {savedMessage && (
              <p role="status" className="mb-4 text-sm font-semibold text-emerald-700">
                {savedMessage}
              </p>
            )}
            {data.isPending && (
              <p role="status" className="text-sm text-[var(--muted)]">
                Loading fulfilment settings…
              </p>
            )}
            {data.isError && (
              <p role="alert" className="text-sm font-medium text-red-700">
                Could not load your store’s fulfilment settings.
              </p>
            )}
            {data.data && (
              <SettingsForm
                key={data.data.revision}
                data={data.data}
                storeLocation={ownedStore.data?.location}
                onSaved={() => setSavedMessage('Fulfilment settings saved.')}
              />
            )}
          </section>

          {user && (
            <section className={dash.card}>
              <ReturnPolicySettings principal={user.id} />
            </section>
          )}
        </div>

        <aside className="space-y-4">
          <div className={dash.card}>
            <h3 className="mb-2 text-sm font-bold text-[var(--ink)]">Checkout readiness</h3>
            <p className="mb-3 text-xs leading-relaxed text-[var(--muted)]">
              Buyers must choose Store pickup or Seller delivery in their cart before they can place
              an order. Enable at least one option and set your opening hours.
            </p>
            <Link href="/inventory" className={dash.storefrontLink}>
              Manage inventory →
            </Link>
          </div>

          <div className={dash.card}>
            <h3 className="mb-2 text-sm font-bold text-[var(--ink)]">Courier delivery quotes</h3>
            <p className="mb-3 text-xs leading-relaxed text-[var(--muted)]">
              Validate pickup and destination addresses and preview Shipbubble courier rates
              nationwide.
            </p>
            <Link href="/fulfilment/shipping" className={dash.storefrontLink}>
              Open courier delivery →
            </Link>
          </div>
        </aside>
      </div>
    </div>
  );
}
