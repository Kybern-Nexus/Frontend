'use client';

import { InlineAlert } from '@/components/ui/inline-alert';
import { SkeletonBar } from '@/components/ui/loading-skeletons';
import { useState, type FormEvent } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { isAxiosError } from 'axios';
import api from '@/config/axiosConfig';
import dash from '@/components/seller/MerchantDashboard.module.css';
import CustomSelect from '../ui/customSelect';

type Origin = {
  recipient: string;
  phone: string;
  line: string;
  city: string;
  state: string;
  country: 'NG';
};
type Pack = {
  capacity: string;
  tare_weight_kg: string;
  dimensions_cm: { length: string; width: string; height: string };
};
type Profile = {
  id: string;
  name: string;
  category_id: number;
  quantity_kind: 'count' | 'measure';
  base_unit: string;
  content_weight_kg_per_base: string;
  packs: Pack[];
};
type Variant = {
  variant_id: string;
  name: string;
  quantity_kind: 'count' | 'measure';
  base_unit: string;
};
type Data = {
  revision: number;
  origin: Origin | null;
  profiles: Profile[];
  assignments: { variant_id: string; profile_id: string }[];
  variants: Variant[];
};
const path = '/api/v1/commerce/shipping/settings';
const input =
  'mt-1 block w-full rounded-xl border border-[var(--line)] bg-[var(--paper,#fff)] px-3 py-2 text-sm text-[var(--ink)]';
const newPack = (): Pack => ({
  capacity: '1',
  tare_weight_kg: '',
  dimensions_cm: { length: '', width: '', height: '' },
});

function ShippingForm({
  data,
  categories,
  onStatus,
}: {
  data: Data;
  categories: { id: number; name: string }[];
  onStatus: (message: string) => void;
}) {
  const cache = useQueryClient();
  const [origin, setOrigin] = useState<Origin>(
    data.origin ?? { recipient: '', phone: '', line: '', city: '', state: '', country: 'NG' }
  );
  const [profiles, setProfiles] = useState(data.profiles);
  const [assignments, setAssignments] = useState(data.assignments);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const bases = [
    ...new Map(
      data.variants.map((v) => [
        `${v.quantity_kind}:${v.base_unit}`,
        { quantity_kind: v.quantity_kind, base_unit: v.base_unit },
      ])
    ).values(),
  ];
  function change(index: number, value: Profile) {
    setProfiles(profiles.map((p, i) => (i === index ? value : p)));
  }
  function addProfile() {
    const basis = bases[0];
    if (!basis) return;
    setProfiles([
      ...profiles,
      {
        id: crypto.randomUUID(),
        name: '',
        category_id: 0,
        ...basis,
        content_weight_kg_per_base: '',
        packs: [newPack()],
      },
    ]);
  }
  async function save(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setMessage('');
    try {
      await api.put(path, { expected_revision: data.revision, origin, profiles, assignments });
      onStatus('Shipping profiles saved. New delivery quotes will use these details.');
      await cache.invalidateQueries({ queryKey: ['shipping-settings'] });
    } catch (error) {
      setMessage(
        isAxiosError(error) && typeof error.response?.data?.detail === 'string'
          ? error.response.data.detail
          : 'Check the shipping fields. If another session saved changes, refresh before saving.'
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <form
      onSubmit={(e) => void save(e)}
      onChange={() => onStatus('')}
      className="space-y-5"
      aria-label="Shipping profiles"
    >
      <h2 className="text-lg font-bold">Collection address and packing</h2>
      <p className="text-sm text-[var(--muted)]">
        Confirm where couriers collect orders, even if you do not offer customer pickup. Delivery
        needs a saved packing profile for every selected product. Products can still be published
        without one.
      </p>
      <fieldset className="grid gap-3 sm:grid-cols-2">
        <legend className="mb-2 font-semibold">Courier collection contact</legend>
        {(
          [
            ['recipient', 'Contact name'],
            ['phone', 'Nigerian phone number'],
            ['line', 'Street address and landmark'],
            ['city', 'City'],
            ['state', 'State'],
          ] as const
        ).map(([key, label]) => (
          <label key={key} className="text-sm">
            {label}
            <input
              className={input}
              required
              value={origin[key]}
              minLength={key === 'line' ? 8 : 2}
              maxLength={key === 'line' ? 300 : 100}
              type={key === 'phone' ? 'tel' : 'text'}
              onChange={(e) => setOrigin({ ...origin, [key]: e.target.value })}
            />
          </label>
        ))}
      </fieldset>
      <p className="text-sm text-[var(--muted)]">
        Use measured packed dimensions. Content weight is per base unit; tare is the empty packaging
        weight. Larger orders split automatically into these packs. Different product selections
        ship separately.
      </p>
      {profiles.map((p, i) => (
        <fieldset key={p.id} className="space-y-3 rounded-xl border border-[var(--line)] p-4">
          <legend className="px-1 font-semibold">{p.name || 'New packing profile'}</legend>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="text-sm">
              Profile name
              <input
                className={input}
                required
                minLength={2}
                maxLength={80}
                value={p.name}
                onChange={(e) => change(i, { ...p, name: e.target.value })}
              />
            </label>
            <label className="text-sm">
              Shipping category
              <CustomSelect
                label="Shipping category"
                value={p.category_id || ''}
                required
                options={[
                  ...(!categories.some((c) => c.id === p.category_id) && p.category_id > 0
                    ? [
                        {
                          value: p.category_id,
                          label: 'Category needs updating',
                        },
                      ]
                    : []),
                  ...categories.map((c) => ({
                    value: c.id,
                    label: c.name,
                  })),
                ]}
                onChange={(value) => change(i, { ...p, category_id: Number(value) })}
              />
            </label>
            <label className="text-sm">
              Product base unit
              <CustomSelect
                label="Product base unit"
                value={`${p.quantity_kind}:${p.base_unit}`}
                options={bases.map((b) => ({
                  value: `${b.quantity_kind}:${b.base_unit}`,
                  label: `${b.base_unit} (${
                    b.quantity_kind === 'count' ? 'counted items' : 'measured quantity'
                  })`,
                }))}
                onChange={(value) => {
                  const basis = bases.find((b) => `${b.quantity_kind}:${b.base_unit}` === value);

                  if (basis) {
                    change(i, { ...p, ...basis });
                  }
                }}
              />
            </label>
            <label className="text-sm">
              Content weight (kg) per {p.base_unit}
              <input
                className={input}
                type="number"
                required
                min="0.000001"
                max="1000"
                step="0.000001"
                value={p.content_weight_kg_per_base}
                onChange={(e) => change(i, { ...p, content_weight_kg_per_base: e.target.value })}
              />
            </label>
          </div>
          {p.packs.map((pack, j) => (
            <div key={j} className="rounded-xl border border-[var(--line)] p-3">
              <p className="mb-2 text-sm font-semibold">Pack {j + 1}</p>
              <div className="grid gap-3 sm:grid-cols-3">
                <label className="text-sm">
                  Capacity ({p.base_unit})
                  <input
                    className={input}
                    required
                    type="number"
                    min={p.quantity_kind === 'count' ? '1' : '0.000001'}
                    step={p.quantity_kind === 'count' ? '1' : '0.000001'}
                    value={pack.capacity}
                    onChange={(e) =>
                      change(i, {
                        ...p,
                        packs: p.packs.map((x, n) =>
                          n === j ? { ...x, capacity: e.target.value } : x
                        ),
                      })
                    }
                  />
                </label>
                <label className="text-sm">
                  Empty packaging (kg)
                  <input
                    className={input}
                    required
                    type="number"
                    min="0"
                    max="100"
                    step="0.001"
                    value={pack.tare_weight_kg}
                    onChange={(e) =>
                      change(i, {
                        ...p,
                        packs: p.packs.map((x, n) =>
                          n === j ? { ...x, tare_weight_kg: e.target.value } : x
                        ),
                      })
                    }
                  />
                </label>
                {(['length', 'width', 'height'] as const).map((d) => (
                  <label key={d} className="text-sm">
                    {d[0].toUpperCase() + d.slice(1)} (cm)
                    <input
                      className={input}
                      required
                      type="number"
                      min="0.001"
                      max="1000"
                      step="0.001"
                      value={pack.dimensions_cm[d]}
                      onChange={(e) =>
                        change(i, {
                          ...p,
                          packs: p.packs.map((x, n) =>
                            n === j
                              ? { ...x, dimensions_cm: { ...x.dimensions_cm, [d]: e.target.value } }
                              : x
                          ),
                        })
                      }
                    />
                  </label>
                ))}
              </div>
              {p.packs.length > 1 && (
                <button
                  type="button"
                  className="mt-2 text-sm underline"
                  onClick={() => change(i, { ...p, packs: p.packs.filter((_, n) => n !== j) })}
                >
                  Remove pack
                </button>
              )}
            </div>
          ))}
          <div className="flex flex-wrap gap-4">
            <button
              type="button"
              className="text-sm underline"
              disabled={p.packs.length >= 12}
              onClick={() => change(i, { ...p, packs: [...p.packs, newPack()] })}
            >
              Add another pack size
            </button>
            <button
              type="button"
              className="text-sm underline"
              onClick={() => {
                setProfiles(profiles.filter((x) => x.id !== p.id));
                setAssignments(assignments.filter((a) => a.profile_id !== p.id));
              }}
            >
              Remove profile
            </button>
          </div>
        </fieldset>
      ))}
      <button
        type="button"
        className={dash.btnSecondarySmall}
        disabled={!bases.length || profiles.length >= 100 || !categories.length}
        onClick={addProfile}
      >
        Add packing profile
      </button>
      {!bases.length && (
        <p className="text-sm text-[var(--muted)]">
          Create a product and variant in inventory first.
        </p>
      )}
      {!!data.variants.length && (
        <fieldset className="space-y-3">
          <legend className="mb-2 font-semibold">Assign profiles to products</legend>
          {data.variants.map((v) => (
            <label key={v.variant_id} className="block text-sm">
              {v.name}
              <CustomSelect
                label={v.name}
                value={assignments.find((a) => a.variant_id === v.variant_id)?.profile_id ?? ''}
                options={[
                  {
                    value: '',
                    label: 'Delivery not configured',
                  },
                  ...profiles
                    .filter(
                      (p) => p.quantity_kind === v.quantity_kind && p.base_unit === v.base_unit
                    )
                    .map((p) => ({
                      value: String(p.id),
                      label: p.name || 'Unnamed profile',
                    })),
                ]}
                onChange={(value) =>
                  setAssignments([
                    ...assignments.filter((a) => a.variant_id !== v.variant_id),
                    ...(value ? [{ variant_id: v.variant_id, profile_id: String(value) }] : []),
                  ])
                }
              />
            </label>
          ))}
        </fieldset>
      )}
      <button className={dash.primaryBtn} disabled={busy}>
        {busy ? 'Saving…' : 'Save shipping profiles'}
      </button>
      {message && (
        <p role="status" className="text-sm">
          {message}
        </p>
      )}
    </form>
  );
}

export default function ShippingSettings({ principal }: { principal: string }) {
  const [status, setStatus] = useState('');
  const data = useQuery({
    queryKey: ['shipping-settings', principal],
    queryFn: async () => (await api.get<Data>(path)).data,
    retry: false,
    gcTime: 0,
  });
  const categories = useQuery({
    queryKey: ['shipping-categories', principal],
    queryFn: async () =>
      (
        await api.get<{ categories: { id: number; name: string }[] }>(
          '/api/v1/commerce/shipping/categories'
        )
      ).data.categories,
    retry: false,
  });
  if (data.isPending) {
    return (
      <div className="space-y-3 py-2" role="status" aria-label="Loading shipping profiles">
        <SkeletonBar className="h-10 w-full rounded-xl" />
        <SkeletonBar className="h-10 w-full rounded-xl" />
      </div>
    );
  }
  if (!data.data)
    return (
      <InlineAlert as="p" role="alert">
        Could not load shipping profiles.{' '}
        <button type="button" onClick={() => void data.refetch()}>
          Retry
        </button>
      </InlineAlert>
    );
  return (
    <>
      {categories.isError && (
        <InlineAlert as="p" role="alert" className="mb-3 text-sm">
          Shipping categories are temporarily unavailable.{' '}
          <button type="button" className="underline" onClick={() => void categories.refetch()}>
            Retry categories
          </button>
        </InlineAlert>
      )}
      <ShippingForm
        key={data.data.revision}
        data={data.data}
        categories={categories.data ?? []}
        onStatus={setStatus}
      />
      {status && (
        <p role="status" className="mt-3 text-sm">
          {status}
        </p>
      )}
    </>
  );
}
