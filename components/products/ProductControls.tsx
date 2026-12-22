'use client';

import { InlineAlert } from '@/components/ui/inline-alert';
import { FormEvent, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import Image from 'next/image';
import axios from 'axios';
import api from '@/config/axiosConfig';
import { available } from '@/lib/merchant-catalog';
import { variationName, codeHelp } from '@/lib/listing';
import ProductImage from '@/components/media/product-image';
import { MAX_PRODUCT_PHOTOS } from '@/lib/product-media';
import CustomSelect from '../ui/customSelect';

type Unit = {
  id: string;
  name: string;
  description: string;
  base_units_per_unit: string;
  minimum_quantity: string;
  increment: string;
  active: boolean;
};
type Variant = {
  id: string;
  sku: string;
  attributes: Record<string, string>;
  asking_price_minor: number;
  image_url?: string | null;
  images?: { id: string; url: string; variant_id?: string | null }[];
  is_default?: boolean;
  private_minimum_minor: number | null;
  asking_price_override_minor: number | null;
  effective_private_minimum_minor: number | null;
  on_hand_base: string;
  reserved_base: string;
  active: boolean;
  version: number;
  units: Unit[];
};
export type Product = {
  description: string;
  image_url: string | null;
  images?: { id: string; url: string; variant_id?: string | null }[];
  default_variant_id?: string | null;
  price_range_minor?: [number, number] | null;
  id: string;
  name: string;
  category: string;
  state: 'draft' | 'published' | 'archived';
  base_unit: string;
  quantity_kind: string;
  price_basis_quantity: string;
  asking_price_minor: number;
  private_minimum_minor: number | null;
  negotiable: boolean;
  version: number;
  variants: Variant[];
};
type Movement = {
  id: string;
  kind: string;
  quantity: string;
  delta_base: string;
  balance_after: string;
  reason: string;
  external_total_minor: number | null;
  created_at: string;
};

export type Run = (operation: () => Promise<void>) => Promise<void>;
const field =
  'block w-full rounded-lg border border-[var(--line)] bg-[var(--surface)] px-3 py-2 mt-1';
const button =
  'rounded-lg bg-[var(--action-bg)] text-[var(--action-text)] px-4 py-2 disabled:opacity-50';
const section = 'rounded-xl border border-[var(--line)] bg-[var(--surface)] p-5 space-y-4';
const value = (data: FormData, name: string) => String(data.get(name) ?? '').trim();
function minor(input: string): number {
  if (!/^\d+(\.\d{1,2})?$/.test(input))
    throw new Error('Enter a price with at most two decimal places.');
  const [whole, fraction = ''] = input.split('.');
  const amount = BigInt(whole) * BigInt(100) + BigInt(fraction.padEnd(2, '0'));
  if (amount > BigInt(Number.MAX_SAFE_INTEGER))
    throw new Error('This price exceeds the supported range.');
  return Number(amount);
}
function money(amount: number | null): string {
  if (amount === null) return '';
  const number = BigInt(amount);
  return `${number / BigInt(100)}.${String(number % BigInt(100)).padStart(2, '0')}`;
}
function Input({
  label,
  name,
  initial = '',
  required = false,
}: {
  label: string;
  name: string;
  initial?: string;
  required?: boolean;
}) {
  return (
    <label className="block text-sm font-medium">
      {label}
      <input className={field} name={name} defaultValue={initial} required={required} />
    </label>
  );
}
function data(event: FormEvent<HTMLFormElement>) {
  event.preventDefault();
  return new FormData(event.currentTarget);
}

function ProductPhotos({ product: p, run }: { product: Product; run: Run }) {
  const [uploadProgress, setUploadProgress] = useState<string | null>(null);
  const [uploadNotice, setUploadNotice] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const photos = p.images ?? [];
  const remainingSlots = Math.max(0, MAX_PRODUCT_PHOTOS - photos.length);

  function arrange(order: typeof photos) {
    void run(async () => {
      await api.patch(`/api/v1/media/merchant/products/${p.id}/gallery`, {
        expected_version: p.version,
        asset_ids: order.map((photo) => photo.id),
        cover_id: order[0]?.id ?? null,
      });
    });
  }

  function uploadFiles(rawFiles: File[]) {
    if (!rawFiles.length || remainingSlots <= 0) return;
    setUploadNotice(null);

    const validFiles: File[] = [];
    const skipped: string[] = [];
    for (const file of rawFiles) {
      if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
        skipped.push(`${file.name} (unsupported format)`);
        continue;
      }
      if (file.size > 8 * 1024 * 1024) {
        skipped.push(`${file.name} (over 8 MiB)`);
        continue;
      }
      validFiles.push(file);
    }

    const batch = validFiles.slice(0, remainingSlots);
    if (validFiles.length > remainingSlots) {
      skipped.push(
        `${validFiles.length - remainingSlots} extra file(s) skipped (max ${MAX_PRODUCT_PHOTOS} photos)`
      );
    }
    if (skipped.length > 0) {
      setUploadNotice(skipped.join('; '));
    }
    if (!batch.length) return;

    void run(async () => {
      let version = p.version;
      try {
        for (let i = 0; i < batch.length; i += 1) {
          setUploadProgress(`Uploading photo ${i + 1} of ${batch.length}…`);
          const payload = new FormData();
          payload.append('file', batch[i]);
          payload.append('command_id', crypto.randomUUID());
          payload.append('expected_version', String(version));
          await api.post(`/api/v1/media/merchant/products/${p.id}`, payload);
          version += 1;
        }
        if (fileInputRef.current) fileInputRef.current.value = '';
      } finally {
        setUploadProgress(null);
      }
    });
  }
  return (
    <section className="space-y-3" aria-label="Product photo gallery">
      <h3 className="font-semibold">Product photos</h3>
      <p className="text-sm">
        Up to {MAX_PRODUCT_PHOTOS} photos. The first photo is the cover. Photos become public when
        the product is published.
      </p>
      <p className="text-sm">
        {photos.length} of {MAX_PRODUCT_PHOTOS} photos.
      </p>
      {photos.length >= MAX_PRODUCT_PHOTOS && (
        <p role="status" className="text-sm">
          Photo limit reached. Remove a photo before adding another.
        </p>
      )}
      {p.image_url && p.state === 'published' && (
        <ProductImage source={p.image_url} name={p.name} />
      )}
      <ol className="flex flex-wrap gap-3">
        {photos.map((photo, index) => (
          <li
            key={photo.id}
            className="rounded border border-[var(--line)] p-3 space-y-2 max-w-full"
          >
            <Image
              src={`/api/v1/media/merchant/products/${p.id}/photos/${photo.id}/320.webp`}
              alt={`Photo ${index + 1} of ${p.name}`}
              width={96}
              height={96}
              unoptimized
              className="object-contain w-24 h-24"
            />
            <p className="font-semibold">
              Photo {index + 1}
              {index === 0 ? ' · Cover' : ''}
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                className={button}
                aria-label={`Move photo ${index + 1} earlier`}
                disabled={index === 0}
                onClick={() => {
                  const order = [...photos];
                  [order[index - 1], order[index]] = [order[index], order[index - 1]];
                  arrange(order);
                }}
              >
                Earlier
              </button>
              <button
                type="button"
                className={button}
                aria-label={`Move photo ${index + 1} later`}
                disabled={index === photos.length - 1}
                onClick={() => {
                  const order = [...photos];
                  [order[index], order[index + 1]] = [order[index + 1], order[index]];
                  arrange(order);
                }}
              >
                Later
              </button>
              {index > 0 && (
                <button
                  type="button"
                  className={button}
                  aria-label={`Make photo ${index + 1} cover`}
                  onClick={() => arrange([photo, ...photos.filter((item) => item.id !== photo.id)])}
                >
                  Make cover
                </button>
              )}
              <button
                type="button"
                className={button}
                aria-label={`Remove photo ${index + 1}`}
                onClick={() =>
                  void run(async () => {
                    await api.delete(`/api/v1/media/merchant/products/${p.id}/photos/${photo.id}`, {
                      params: { expected_version: p.version },
                    });
                  })
                }
              >
                Remove
              </button>
            </div>
          </li>
        ))}
      </ol>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          const files = fileInputRef.current?.files ? Array.from(fileInputRef.current.files) : [];
          uploadFiles(files);
        }}
        className="space-y-2"
      >
        <label className="block">
          Product photos — select multiple at once or add one by one (JPEG, PNG or WebP; up to 8 MiB
          each, {remainingSlots} slot{remainingSlots === 1 ? '' : 's'} left)
          <input
            ref={fileInputRef}
            className={field}
            type="file"
            name="file"
            multiple
            accept="image/jpeg,image/png,image/webp"
            required
            disabled={remainingSlots <= 0 || Boolean(uploadProgress)}
          />
        </label>
        {uploadNotice && (
          <p role="status" className="text-sm">
            {uploadNotice}
          </p>
        )}
        <button className={button} disabled={remainingSlots <= 0 || Boolean(uploadProgress)}>
          {uploadProgress ?? 'Upload selected photos'}
        </button>
      </form>
    </section>
  );
}

export default function ProductControls({ product: p, run }: { product: Product; run: Run }) {
  return (
    <div className="space-y-6">
      <section className={section}>
        <h2 className="text-xl font-semibold">{p.name}</h2>
        <Link href={`/add-product?id=${p.id}`} className="underline">
          Edit product listing, options and available quantity
        </Link>
        <form
          className="space-y-3"
          onSubmit={(event) => {
            const form = data(event);
            void run(async () => {
              await api.patch(`/api/v1/catalog/merchant/products/${p.id}`, {
                expected_version: p.version,
                name: value(form, 'name'),
                category: value(form, 'category'),
                description: value(form, 'description'),
              });
            });
          }}
        >
          <h3 className="font-semibold">Product details</h3>
          <Input label="Product name" name="name" initial={p.name} required />
          <Input label="Category" name="category" initial={p.category} required />
          <Input label="Description" name="description" initial={p.description} />
          <button className={button}>Save product details</button>
        </form>
        <Link href={`/selling-preferences?product_id=${p.id}`} className="underline">
          Product selling preferences
        </Link>
        <ProductPhotos product={p} run={run} />
        <p>
          Status: <strong>{p.state}</strong> · Prices are per {p.price_basis_quantity} {p.base_unit}
          .
        </p>
        <form
          className="space-y-4"
          onSubmit={(event) => {
            const form = data(event);
            void run(async () => {
              await api.patch(`/api/v1/catalog/merchant/products/${p.id}`, {
                expected_version: p.version,
                asking_price_minor: minor(value(form, 'price')),
                private_minimum_minor: value(form, 'minimum')
                  ? minor(value(form, 'minimum'))
                  : null,
                negotiable: form.has('negotiable'),
              });
            });
          }}
        >
          <div className="grid md:grid-cols-2 gap-4">
            <Input
              label="Asking price (₦)"
              name="price"
              initial={money(p.asking_price_minor)}
              required
            />
            <Input
              label="Private minimum price (₦)"
              name="minimum"
              initial={money(p.private_minimum_minor)}
            />
          </div>
          <label className="flex gap-2">
            <input type="checkbox" name="negotiable" defaultChecked={p.negotiable} />
            Allow negotiation
          </label>
          <button className={button}>Save pricing</button>
        </form>
        <div className="flex flex-wrap gap-3">
          {(['published', 'draft', 'archived'] as const)
            .filter((state) => state !== p.state)
            .map((state) => (
              <button
                key={state}
                className={button}
                onClick={() =>
                  void run(async () => {
                    await api.patch(`/api/v1/catalog/merchant/products/${p.id}`, {
                      expected_version: p.version,
                      state,
                    });
                  })
                }
              >
                {state === 'published'
                  ? 'Publish product'
                  : state === 'draft'
                    ? 'Move to draft'
                    : 'Archive product'}
              </button>
            ))}
        </div>
        <p className="text-sm text-slate-600">
          Publishing checks every active variant and its minimum. Unavailable stock cannot be quoted
          or preordered.
        </p>
      </section>
      <details className={section}>
        <summary>Advanced variation controls</summary>
        <form
          className={section}
          onSubmit={(event) => {
            const form = data(event);
            void run(async () => {
              await api.post(`/api/v1/catalog/merchant/products/${p.id}/variants`, {
                sku: value(form, 'sku') || undefined,
                attributes: Object.fromEntries(
                  [
                    ['size', value(form, 'size')],
                    ['colour', value(form, 'colour')],
                    ['grade', value(form, 'grade')],
                  ].filter(([, v]) => v)
                ),
                asking_price_minor: value(form, 'price') ? minor(value(form, 'price')) : null,
                private_minimum_minor: value(form, 'minimum')
                  ? minor(value(form, 'minimum'))
                  : null,
                units: [
                  {
                    name: p.base_unit,
                    base_units_per_unit: '1',
                    minimum_quantity: value(form, 'minqty'),
                    increment: value(form, 'increment'),
                  },
                ],
              });
            });
          }}
        >
          <h3 className="text-lg font-semibold">Add a product variation</h3>
          <div className="grid md:grid-cols-3 gap-4">
            <details className="md:col-span-3">
              <summary>Advanced Settings</summary>
              <Input label="Product Code (Optional)" name="sku" />
              <p className="text-sm">{codeHelp}</p>
            </details>
            <Input label="Size (optional)" name="size" />
            <Input label="Colour (optional)" name="colour" />
            <Input label="Grade / variety (optional)" name="grade" />
            <Input label="Selling Price (₦, optional override)" name="price" />
            <Input label="Lowest selling price (₦, optional override)" name="minimum" />
            <Input label={`Minimum quantity (${p.base_unit})`} name="minqty" initial="1" required />
            <Input
              label={`Allowed increment (${p.base_unit})`}
              name="increment"
              initial="1"
              required
            />
          </div>
          <p className="text-sm text-slate-600">
            Blank prices use the product defaults. New options start out of stock. Add your
            available quantity using stock management below.
          </p>
          <button className={button}>Add product variation</button>
        </form>
      </details>
      {p.variants.map((variant) => (
        <VariantControls key={variant.id} product={p} variant={variant} run={run} />
      ))}
    </div>
  );
}

function VariantControls({
  product: p,
  variant: v,
  run,
}: {
  product: Product;
  variant: Variant;
  run: Run;
}) {
  const [selectedUnit, setSelectedUnit] = useState('');
  const [kind, setKind] = useState('restock');
  const [historyPage, setHistoryPage] = useState(1);
  const history = useQuery({
    queryKey: ['catalog', 'history', v.id, historyPage],
    queryFn: async () =>
      (
        await api.get<{ items: Movement[] }>(
          `/api/v1/catalog/merchant/variants/${v.id}/movements`,
          { params: { page: historyPage, size: 20 } }
        )
      ).data,
  });
  const pending = useRef<{ key: string; body: Record<string, unknown> } | null>(null);
  return (
    <section className={section}>
      <div className="flex justify-between gap-4">
        <div>
          <h3 className="text-xl font-semibold">{variationName(v.attributes)}</h3>
          <p>
            {Object.entries(v.attributes)
              .map(([key, val]) => `${key}: ${val}`)
              .join(' · ')}
          </p>
          <p>
            Available Quantity:{' '}
            <strong>
              {available(v.on_hand_base, v.reserved_base)} {p.base_unit}
            </strong>{' '}
            · Held for orders: {v.reserved_base} {p.base_unit}
          </p>
          <p>
            Selling Price: ₦{money(v.asking_price_minor)} · Private minimum:{' '}
            {v.effective_private_minimum_minor === null
              ? 'Not set'
              : `₦${money(v.effective_private_minimum_minor)}`}
          </p>
        </div>
        <button
          className={button}
          onClick={() =>
            void run(async () => {
              await api.patch(`/api/v1/catalog/merchant/variants/${v.id}`, {
                expected_version: v.version,
                active: !v.active,
              });
            })
          }
        >
          {v.active ? 'Hide product variation' : 'Restore product variation'}
        </button>
      </div>
      <div className="text-sm space-y-1">
        {v.units.map((unit) => (
          <p key={unit.id}>
            {unit.name}: {unit.base_units_per_unit} {p.base_unit} each; minimum{' '}
            {unit.minimum_quantity}, increment {unit.increment}
            {unit.description ? ` · ${unit.description}` : ''} ·{' '}
            {unit.active ? 'Active' : 'Disabled'}{' '}
            <button
              type="button"
              className="underline"
              onClick={() =>
                void run(async () => {
                  await api.patch(`/api/v1/catalog/merchant/units/${unit.id}`, {
                    expected_variant_version: v.version,
                    active: !unit.active,
                  });
                })
              }
            >
              {unit.active ? 'Disable measure' : 'Enable measure'}
            </button>
          </p>
        ))}
      </div>
      <form
        className="space-y-3"
        onSubmit={(event) => {
          const form = data(event);
          void run(async () => {
            await api.post(`/api/v1/catalog/merchant/variants/${v.id}/units`, {
              name: value(form, 'name'),
              description: value(form, 'description'),
              base_units_per_unit: value(form, 'factor'),
              minimum_quantity: value(form, 'minqty'),
              increment: value(form, 'increment'),
            });
          });
        }}
      >
        <h4 className="font-semibold">Add a selling measure</h4>
        <div className="grid md:grid-cols-3 gap-3">
          <Input label="Measure name (e.g. cup)" name="name" required />
          <Input label="Explain the size" name="description" required />
          <Input label={`Base ${p.base_unit} per measure`} name="factor" required />
          <Input label="Minimum quantity" name="minqty" initial="1" required />
          <Input label="Allowed increment" name="increment" initial="1" required />
        </div>
        <p className="text-sm text-slate-600">
          Measures draw from the same stock. Supply your measured conversion; MartsPlaza will not
          guess it. To correct a conversion, add a distinctly named measure.
        </p>
        <button className={button}>Add measure</button>
      </form>
      <form
        className="space-y-3 border-t pt-4"
        onSubmit={(event) => {
          const form = data(event);
          void run(async () => {
            const details = {
              unit_id: value(form, 'unit'),
              kind: value(form, 'kind'),
              quantity: value(form, 'quantity'),
              reason: value(form, 'reason'),
              external_total_minor: value(form, 'amount') ? minor(value(form, 'amount')) : null,
            };
            const key = JSON.stringify(details);
            if (!pending.current || pending.current.key !== key)
              pending.current = {
                key,
                body: { ...details, command_id: crypto.randomUUID(), expected_version: v.version },
              };
            try {
              await api.post(
                `/api/v1/catalog/merchant/variants/${v.id}/movements`,
                pending.current.body
              );
              pending.current = null;
            } catch (error) {
              if (
                axios.isAxiosError(error) &&
                error.response &&
                error.response.status >= 400 &&
                error.response.status < 500
              )
                pending.current = null;
              throw error;
            }
          });
        }}
      >
        <h4 className="font-semibold">Record a stock change</h4>
        <div className="grid md:grid-cols-3 gap-3">
          <label>
            Change type
            <CustomSelect
              label="Change type"
              name="kind"
              value={kind}
              options={[
                { value: 'restock', label: 'Restock' },
                { value: 'external_sale', label: 'Sale outside MartsPlaza' },
                { value: 'damage', label: 'Damage or loss' },
                { value: 'correction', label: 'Correction (+ or −)' },
              ]}
              onChange={(value) => setKind(value)}
            />
          </label>
          <label>
            Unit
            <CustomSelect
              label="Unit"
              name="unit"
              value={selectedUnit}
              options={v.units
                .filter((unit) => unit.active)
                .map((unit) => ({
                  value: unit.id,
                  label: unit.name,
                }))}
              onChange={(value) => setSelectedUnit(value)}
            />
          </label>
          <Input label="Quantity" name="quantity" required />
          <Input label="Reason / reference" name="reason" required />
          <Input label="External sale total (₦, optional)" name="amount" />
        </div>
        <p className="text-sm text-slate-600">
          External sales reduce stock without a MartsPlaza payment or commission. Record corrections
          instead of changing past entries.
        </p>
        <button className={button}>Record change</button>
      </form>
      <div className="border-t pt-4">
        <h4 className="font-semibold">Stock history</h4>
        {history.isPending ? (
          <p>Loading history…</p>
        ) : history.isError ? (
          <InlineAlert as="p" role="alert">
            Could not load stock history.
          </InlineAlert>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead>
                <tr>
                  {['Date', 'Change', 'Base change', 'Balance', 'Reason'].map((label) => (
                    <th className="p-2" key={label}>
                      {label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {history.data?.items.map((row) => (
                  <tr className="border-t" key={row.id}>
                    <td className="p-2">{new Date(row.created_at).toLocaleString()}</td>
                    <td className="p-2">{row.kind.replaceAll('_', ' ')}</td>
                    <td className="p-2">
                      {row.delta_base} {p.base_unit}
                    </td>
                    <td className="p-2">
                      {row.balance_after} {p.base_unit}
                    </td>
                    <td className="p-2">{row.reason}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <div className="flex gap-3 mt-3">
          <button
            className={button}
            disabled={historyPage === 1}
            onClick={() => setHistoryPage((page) => page - 1)}
          >
            Previous history
          </button>
          <button
            className={button}
            disabled={(history.data?.items.length ?? 0) < 20}
            onClick={() => setHistoryPage((page) => page + 1)}
          >
            Next history
          </button>
        </div>
      </div>
    </section>
  );
}
