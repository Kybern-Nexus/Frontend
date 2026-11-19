'use client';
import Link from 'next/link';
import { isAxiosError } from 'axios';
import { useState, FormEvent } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import api from '@/config/axiosConfig';
import { useAuth } from '@/hooks/useAuth';
import { FulfilmentData, feeInput, parseFee } from '@/lib/fulfilment';
import HoursEditor from '@/components/store/hours-editor';
import type { BusinessHours } from '@/lib/store-hours';
import ReturnPolicySettings from './return-policy-settings';

const path = '/api/v1/commerce/fulfilment/merchant';
function SettingsForm({ data, onSaved }: { data: FulfilmentData; onSaved: () => void }) {
  const cache = useQueryClient();
  const [hours, setHours] = useState<BusinessHours>(data.business_hours || {});
  const [pickup, setPickup] = useState(data.terms.pickup);
  const [delivery, setDelivery] = useState(data.terms.delivery);
  const [pickupFee, setPickupFee] = useState(feeInput(pickup.fee_minor));
  const [deliveryFee, setDeliveryFee] = useState(feeInput(delivery.fee_minor));
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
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
    <form onSubmit={submit} className="space-y-5" aria-label="Store fulfilment settings">
      <h2 className="text-xl font-semibold">{data.store_name}</h2>
      <p>
        Fees apply once per store checkout. Leave a fee or timing blank when it needs confirmation.
        Enter zero only when you offer it free.
      </p>
      <HoursEditor hours={hours} onChange={setHours} disabled={busy} />
      <fieldset className="space-y-3 rounded border p-4" disabled={busy}>
        <legend>Store pickup</legend>
        <p>Customers can see the collection address when pickup is enabled.</p>
        <label className="block">
          <input
            type="checkbox"
            checked={pickup.enabled}
            onChange={(e) => setPickup({ ...pickup, enabled: e.target.checked })}
          />{' '}
          Offer store pickup
        </label>
        <label className="block">
          <input
            type="checkbox"
            required={pickup.enabled}
            checked={pickup.physical_location_confirmed}
            onChange={(e) =>
              setPickup({ ...pickup, physical_location_confirmed: e.target.checked })
            }
          />{' '}
          I confirm this is a physical location where customers can collect orders
        </label>
        <label className="block">
          Collection address
          <input
            className="block w-full border p-2"
            value={pickup.address}
            required={pickup.enabled}
            minLength={8}
            maxLength={500}
            onChange={(e) => setPickup({ ...pickup, address: e.target.value })}
          />
        </label>
        <label className="block">
          Pickup fee (₦)
          <input
            className="block border p-2"
            type="number"
            min="0"
            step="0.01"
            value={pickupFee}
            placeholder="Needs confirmation"
            onChange={(e) => setPickupFee(e.target.value)}
          />
        </label>
        <label className="block">
          Ready for pickup within (days)
          <input
            className="block border p-2"
            type="number"
            min="1"
            max="7"
            value={pickup.ready_within_days ?? ''}
            onChange={(e) =>
              setPickup({
                ...pickup,
                ready_within_days: e.target.value ? Number(e.target.value) : null,
              })
            }
          />
        </label>
        <label className="block">
          Pickup instructions
          <textarea
            className="block w-full border p-2"
            maxLength={1000}
            value={pickup.instructions}
            onChange={(e) => setPickup({ ...pickup, instructions: e.target.value })}
          />
        </label>
      </fieldset>
      <fieldset className="space-y-3 rounded border p-4" disabled={busy}>
        <legend>Seller delivery</legend>
        <label className="block">
          <input
            type="checkbox"
            checked={delivery.enabled}
            onChange={(e) => setDelivery({ ...delivery, enabled: e.target.checked })}
          />{' '}
          Offer seller delivery
        </label>
        <label className="block">
          Delivery coverage
          <select
            className="block border p-2"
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
          <fieldset className="grid max-h-48 grid-cols-2 gap-2 overflow-y-auto border p-2">
            <legend>Delivery states</legend>
            {data.states.map((state) => (
              <label key={state}>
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
                />{' '}
                {state}
              </label>
            ))}
          </fieldset>
        )}
        <label className="block">
          Delivery fee (₦)
          <input
            className="block border p-2"
            type="number"
            min="0"
            step="0.01"
            value={deliveryFee}
            placeholder="Needs confirmation"
            onChange={(e) => setDeliveryFee(e.target.value)}
          />
        </label>
        <label className="block">
          Dispatch within (days)
          <input
            className="block border p-2"
            type="number"
            min="1"
            max="7"
            value={delivery.dispatch_within_days ?? ''}
            onChange={(e) =>
              setDelivery({
                ...delivery,
                dispatch_within_days: e.target.value ? Number(e.target.value) : null,
              })
            }
          />
        </label>
        <label className="block">
          Estimated delivery after dispatch, from (days)
          <input
            className="block border p-2"
            type="number"
            min="1"
            max="60"
            value={delivery.estimated_min_days ?? ''}
            onChange={(e) =>
              setDelivery({
                ...delivery,
                estimated_min_days: e.target.value ? Number(e.target.value) : null,
              })
            }
          />
        </label>
        <label className="block">
          Estimated delivery after dispatch, to (days)
          <input
            className="block border p-2"
            type="number"
            min="1"
            max="60"
            value={delivery.estimated_max_days ?? ''}
            onChange={(e) =>
              setDelivery({
                ...delivery,
                estimated_max_days: e.target.value ? Number(e.target.value) : null,
              })
            }
          />
        </label>
        <label className="block">
          Delivery instructions
          <textarea
            className="block w-full border p-2"
            maxLength={1000}
            value={delivery.instructions}
            onChange={(e) => setDelivery({ ...delivery, instructions: e.target.value })}
          />
        </label>
      </fieldset>
      <p>
        MartsPlaza delivery is not available yet. These options describe fulfilment arranged by your
        store.
      </p>
      <button disabled={busy} className="rounded bg-emerald-800 p-2 text-white">
        Save fulfilment settings
      </button>
      <p role="status">{message}</p>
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
  return (
    <section className="mx-auto max-w-3xl space-y-5 p-6">
      <h1 className="text-3xl font-bold">Delivery and pickup</h1>
      <Link href="/inventory" className="underline">
        Inventory
      </Link>
      {data.isPending && <p role="status">Loading fulfilment settings…</p>}
      {data.isError && <p role="alert">Could not load your store’s fulfilment settings.</p>}
      <button className="underline" onClick={() => void data.refetch()}>
        Refresh settings
      </button>
      <Link href="/fulfilment/shipping-test" className="underline">
        Test Shipbubble delivery options
      </Link>
      <p role="status">{savedMessage}</p>
      {data.data && (
        <SettingsForm
          key={data.data.revision}
          data={data.data}
          onSaved={() => setSavedMessage('Fulfilment settings saved.')}
        />
      )}
      {user && <ReturnPolicySettings principal={user.id} />}
    </section>
  );
}
