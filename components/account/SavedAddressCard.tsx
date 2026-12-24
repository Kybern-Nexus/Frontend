'use client';

import { useState, type FormEvent } from 'react';
import { useQuery } from '@tanstack/react-query';
import { MapPin, CheckCircle2 } from 'lucide-react';
import api from '@/config/axiosConfig';
import { useAuth } from '@/hooks/useAuth';
import { InlineAlert } from '@/components/ui/inline-alert';

export interface SavedDeliveryAddress {
  recipient: string;
  phone: string;
  line: string;
  landmark?: string;
  city: string;
  state: string;
  country: 'NG';
}

const STORAGE_KEY = 'martsplaza_saved_address_v1';

const NIGERIAN_STATES = [
  'Abia',
  'Adamawa',
  'Akwa Ibom',
  'Anambra',
  'Bauchi',
  'Bayelsa',
  'Benue',
  'Borno',
  'Cross River',
  'Delta',
  'Ebonyi',
  'Edo',
  'Ekiti',
  'Enugu',
  'FCT',
  'Gombe',
  'Imo',
  'Jigawa',
  'Kaduna',
  'Kano',
  'Katsina',
  'Kebbi',
  'Kogi',
  'Kwara',
  'Lagos',
  'Nasarawa',
  'Niger',
  'Ogun',
  'Ondo',
  'Osun',
  'Oyo',
  'Plateau',
  'Rivers',
  'Sokoto',
  'Taraba',
  'Yobe',
  'Zamfara',
];

export function readLocalSavedDeliveryAddress(userId?: string): SavedDeliveryAddress | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(`${STORAGE_KEY}:${userId || 'guest'}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<SavedDeliveryAddress>;
    if (!parsed.line && !parsed.city && !parsed.state) return null;
    return {
      recipient: parsed.recipient ?? '',
      phone: parsed.phone ?? '',
      line: parsed.line ?? '',
      landmark: parsed.landmark ?? '',
      city: parsed.city ?? '',
      state: parsed.state ?? '',
      country: 'NG',
    };
  } catch {
    return null;
  }
}

function AddressFormInner({
  userId,
  initial,
}: {
  userId: string;
  initial: Partial<SavedDeliveryAddress> | null;
}) {
  const [recipient, setRecipient] = useState(initial?.recipient ?? '');
  const [phone, setPhone] = useState(initial?.phone ?? '');
  const [line, setLine] = useState(initial?.line ?? '');
  const [landmark, setLandmark] = useState(initial?.landmark ?? '');
  const [city, setCity] = useState(initial?.city ?? '');
  const [stateName, setStateName] = useState(initial?.state ?? '');
  const [savedNotice, setSavedNotice] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  function handleSave(e: FormEvent) {
    e.preventDefault();
    setErrorMsg('');
    setSavedNotice('');
    if (
      !recipient.trim() ||
      !phone.trim() ||
      line.trim().length < 5 ||
      !city.trim() ||
      !stateName.trim()
    ) {
      setErrorMsg('Please complete recipient name, phone, street address, city, and state.');
      return;
    }
    const payload: SavedDeliveryAddress = {
      recipient: recipient.trim(),
      phone: phone.trim(),
      line: line.trim(),
      landmark: landmark.trim() || undefined,
      city: city.trim(),
      state: stateName.trim(),
      country: 'NG',
    };
    try {
      window.localStorage.setItem(`${STORAGE_KEY}:${userId}`, JSON.stringify(payload));
      void api.put('/api/v1/commerce/fulfilment/saved-address', payload).catch(() => {});
      setSavedNotice('Delivery address saved. Checkout will pre-fill these details automatically.');
    } catch {
      setErrorMsg('Could not save address on this browser.');
    }
  }

  const inputClass =
    'mt-1 block w-full rounded-xl border border-[var(--line)] bg-[var(--paper,#fff)] px-3 py-2 text-sm text-[var(--ink)]';

  return (
    <form onSubmit={handleSave} className="space-y-4">
      <div className="flex items-center gap-2">
        <MapPin className="h-4 w-4 text-[var(--orange)]" aria-hidden="true" />
        <h2 className="text-base font-bold text-[var(--ink)]">Saved delivery address</h2>
      </div>
      <p className="text-xs text-[var(--muted)]">
        Separate street, city, and state so courier quotes calculate accurately at checkout.
      </p>

      {errorMsg && (
        <InlineAlert as="p" role="alert">
          {errorMsg}
        </InlineAlert>
      )}
      {savedNotice && (
        <InlineAlert as="p" variant="success" role="status">
          <span className="inline-flex items-center gap-1.5">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            {savedNotice}
          </span>
        </InlineAlert>
      )}

      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block text-xs font-semibold text-[var(--ink)]">
          Recipient full name
          <input
            className={inputClass}
            required
            value={recipient}
            onChange={(e) => setRecipient(e.target.value)}
            placeholder="e.g. Ada Obi"
          />
        </label>
        <label className="block text-xs font-semibold text-[var(--ink)]">
          Recipient phone
          <input
            className={inputClass}
            required
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="e.g. 08031234567"
          />
        </label>
        <label className="block text-xs font-semibold text-[var(--ink)] sm:col-span-2">
          Street, road, or estate
          <input
            className={inputClass}
            required
            minLength={5}
            value={line}
            onChange={(e) => setLine(e.target.value)}
            placeholder="e.g. 24 Admiralty Way, Lekki Phase 1"
          />
        </label>
        <label className="block text-xs font-semibold text-[var(--ink)] sm:col-span-2">
          Shop, flat, or landmark (optional)
          <input
            className={inputClass}
            value={landmark}
            onChange={(e) => setLandmark(e.target.value)}
            placeholder="e.g. Opposite Total filling station"
          />
        </label>
        <label className="block text-xs font-semibold text-[var(--ink)]">
          City / Area
          <input
            className={inputClass}
            required
            value={city}
            onChange={(e) => setCity(e.target.value)}
            placeholder="e.g. Lagos"
          />
        </label>
        <label className="block text-xs font-semibold text-[var(--ink)]">
          State
          <select
            className={inputClass}
            required
            value={stateName}
            onChange={(e) => setStateName(e.target.value)}
          >
            <option value="">Select Nigerian state</option>
            {NIGERIAN_STATES.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>
        </label>
      </div>

      <button
        type="submit"
        className="inline-flex items-center justify-center rounded-xl bg-[var(--orange)] px-4 py-2.5 text-xs font-bold text-white transition hover:opacity-95 cursor-pointer"
      >
        Save delivery address
      </button>
    </form>
  );
}

export default function SavedAddressCard() {
  const { user } = useAuth();
  const savedQuery = useQuery({
    queryKey: ['buyer-saved-address', user?.id],
    queryFn: async () =>
      (
        await api.get<{ address?: Partial<SavedDeliveryAddress> | null }>(
          '/api/v1/commerce/fulfilment/saved-address'
        )
      ).data,
    enabled: Boolean(user),
    retry: false,
  });

  if (!user) return null;
  const local = readLocalSavedDeliveryAddress(user.id);
  const initial = local ?? savedQuery.data?.address ?? null;
  const formKey = `${user.id}:${local ? 'local' : savedQuery.dataUpdatedAt}`;

  return <AddressFormInner key={formKey} userId={user.id} initial={initial} />;
}
