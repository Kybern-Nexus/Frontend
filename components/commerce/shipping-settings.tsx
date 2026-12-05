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
  const [bulkProfileId, setBulkProfileId] = useState('');

  function applyBulkToUnassigned() {
    if (!bulkProfileId) return;
    const target = profiles.find((p) => p.id === bulkProfileId);
    if (!target) return;
    const assigned = new Set(assignments.map((a) => a.variant_id));
    const additions = data.variants
      .filter(
        (v) =>
          !assigned.has(v.variant_id) &&
          v.quantity_kind === target.quantity_kind &&
          v.base_unit === target.base_unit
      )
      .map((v) => ({ variant_id: v.variant_id, profile_id: target.id }));
    if (additions.length) {
      setAssignments([...assignments, ...additions]);
    }
    setBulkProfileId('');
  }

  return (
    <form
      onSubmit={(e) => void save(e)}
      onChange={() => onStatus('')}
      className="space-y-6"
      aria-label="Shipping profiles"
    >
      {/* Card 1: Collection address */}
      <section className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-5 space-y-4">
        <div>
          <h2 className="text-base font-bold text-[var(--ink)]">Collection address</h2>
          <p className="text-xs text-[var(--muted)] mt-0.5">
            Where couriers pick up packed orders. Required for MartsPlaza delivery.
          </p>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          {(
            [
              ['recipient', 'Contact name'],
              ['phone', 'Nigerian phone number'],
              ['line', 'Street address and landmark'],
              ['city', 'City'],
              ['state', 'State'],
            ] as const
          ).map(([key, label]) => (
            <label
              key={key}
              className={`block text-xs font-semibold text-[var(--ink)] ${
                key === 'line' ? 'sm:col-span-2' : ''
              }`}
            >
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
        </div>
      </section>

      {/* Card 2: Packing profiles (optional) */}
      <section className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-[var(--ink)]">Packing profiles</h2>
            <p className="text-xs text-[var(--muted)] mt-0.5">
              Optional. Unassigned products automatically use a standard parcel size.
            </p>
          </div>
          <button
            type="button"
            className={dash.btnSecondarySmall}
            disabled={!bases.length || profiles.length >= 100 || !categories.length}
            onClick={addProfile}
          >
            + Add packing profile
          </button>
        </div>

        {!bases.length && (
          <p className="text-xs text-[var(--muted)]">
            Create a product and variant in inventory first to add custom packing profiles.
          </p>
        )}

        {profiles.map((p, i) => (
          <div
            key={p.id}
            className="space-y-4 rounded-xl border border-[var(--line)] bg-[var(--paper,#fff)] p-4"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-bold text-[var(--ink)]">
                {p.name || 'New packing profile'}
              </span>
              <button
                type="button"
                className="text-xs font-semibold text-red-600 hover:underline"
                onClick={() => {
                  setProfiles(profiles.filter((x) => x.id !== p.id));
                  setAssignments(assignments.filter((a) => a.profile_id !== p.id));
                }}
              >
                Remove profile
              </button>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block text-xs font-semibold text-[var(--ink)]">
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

              <label className="block text-xs font-semibold text-[var(--ink)]">
                Shipping category
                <div className="mt-1">
                  <CustomSelect
                    aria-label="Shipping category"
                    value={p.category_id || ''}
                    required
                    options={[
                      { value: '', label: 'Select a category' },
                      ...(!categories.some((c) => c.id === p.category_id) && p.category_id > 0
                        ? [{ value: p.category_id, label: 'Category needs updating' }]
                        : []),
                      ...categories.map((c) => ({ value: c.id, label: c.name })),
                    ]}
                    onChange={(value) => change(i, { ...p, category_id: Number(value) })}
                  />
                </div>
              </label>

              <label className="block text-xs font-semibold text-[var(--ink)]">
                Product base unit
                <div className="mt-1">
                  <CustomSelect
                    aria-label="Product base unit"
                    value={`${p.quantity_kind}:${p.base_unit}`}
                    options={bases.map((b) => ({
                      value: `${b.quantity_kind}:${b.base_unit}`,
                      label: `${b.base_unit} (${
                        b.quantity_kind === 'count' ? 'counted items' : 'measured quantity'
                      })`,
                    }))}
                    onChange={(value) => {
                      const basis = bases.find(
                        (b) => `${b.quantity_kind}:${b.base_unit}` === value
                      );
                      if (basis) {
                        change(i, { ...p, ...basis });
                      }
                    }}
                  />
                </div>
              </label>

              <label className="block text-xs font-semibold text-[var(--ink)]">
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

            <div className="space-y-2.5">
              {p.packs.map((pack, j) => (
                <div
                  key={j}
                  className="rounded-xl border border-[var(--line)] bg-[var(--surface)] p-3 space-y-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[var(--ink)]">Pack {j + 1}</span>
                    {p.packs.length > 1 && (
                      <button
                        type="button"
                        className="text-xs font-semibold text-[var(--muted)] hover:text-red-600 hover:underline"
                        onClick={() =>
                          change(i, { ...p, packs: p.packs.filter((_, n) => n !== j) })
                        }
                      >
                        Remove pack
                      </button>
                    )}
                  </div>
                  <div className="grid gap-3 grid-cols-2 sm:grid-cols-5">
                    <label className="block text-xs text-[var(--ink)]">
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
                    <label className="block text-xs text-[var(--ink)]">
                      Empty box (kg)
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
                      <label key={d} className="block text-xs text-[var(--ink)]">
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
                                  ? {
                                      ...x,
                                      dimensions_cm: { ...x.dimensions_cm, [d]: e.target.value },
                                    }
                                  : x
                              ),
                            })
                          }
                        />
                      </label>
                    ))}
                  </div>
                </div>
              ))}
              <button
                type="button"
                className="text-xs font-semibold text-[var(--orange)] hover:underline"
                disabled={p.packs.length >= 12}
                onClick={() => change(i, { ...p, packs: [...p.packs, newPack()] })}
              >
                + Add another pack size
              </button>
            </div>
          </div>
        ))}
      </section>

      {/* Card 3: Product assignments (optional) */}
      {!!data.variants.length && (
        <section className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-5 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-[var(--ink)]">Product overrides</h2>
              <p className="text-xs text-[var(--muted)] mt-0.5">
                Leave on standard parcel unless a product needs a specific profile.
              </p>
            </div>
            {profiles.length > 0 && (
              <div className="flex items-center gap-2 min-w-[240px]">
                <div className="flex-1">
                  <CustomSelect
                    aria-label="Bulk assign profile"
                    value={bulkProfileId}
                    options={[
                      { value: '', label: 'Apply profile to unassigned…' },
                      ...profiles.map((p) => ({
                        value: String(p.id),
                        label: p.name || 'Unnamed profile',
                      })),
                    ]}
                    onChange={(value) => setBulkProfileId(value)}
                  />
                </div>
                <button
                  type="button"
                  className={dash.btnSecondarySmall}
                  disabled={!bulkProfileId}
                  onClick={applyBulkToUnassigned}
                >
                  Apply
                </button>
              </div>
            )}
          </div>

          <div className="divide-y divide-[var(--line)] rounded-xl border border-[var(--line)] bg-[var(--paper,#fff)]">
            {data.variants.map((v) => (
              <div
                key={v.variant_id}
                className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 px-3.5 py-2.5"
              >
                <span className="text-xs font-semibold text-[var(--ink)] sm:w-1/2 truncate">
                  {v.name}
                </span>
                <div className="sm:w-1/2">
                  <CustomSelect
                    aria-label={v.name}
                    value={assignments.find((a) => a.variant_id === v.variant_id)?.profile_id ?? ''}
                    options={[
                      { value: '', label: 'Standard parcel (automatic)' },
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
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      <div className="flex flex-wrap items-center gap-4">
        <button className={dash.primaryBtn} disabled={busy}>
          {busy ? 'Saving…' : 'Save shipping settings'}
        </button>
        {message && (
          <p role="status" className="text-xs font-medium text-[var(--ink)]">
            {message}
          </p>
        )}
      </div>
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
