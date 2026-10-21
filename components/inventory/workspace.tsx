'use client';
import { FormEvent, useRef, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import axios from 'axios';
import api from '@/config/axiosConfig';
import ProductImage from '@/components/media/product-image';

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
  private_minimum_minor: number | null;
  asking_price_override_minor: number | null;
  effective_private_minimum_minor: number | null;
  on_hand_base: string;
  reserved_base: string;
  active: boolean;
  version: number;
  units: Unit[];
};
type Product = {
  image_url: string | null;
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
type Run = (operation: () => Promise<void>) => Promise<void>;
const field = 'block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 mt-1';
const button = 'rounded-lg bg-emerald-800 text-white px-4 py-2 disabled:opacity-50';
const section = 'rounded-xl border border-slate-200 bg-white p-5 space-y-4';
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

export default function InventoryWorkspace() {
  const cache = useQueryClient();
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const query = useQuery({
    queryKey: ['catalog', page],
    queryFn: async () =>
      (
        await api.get<{ items: Product[] }>('/api/v1/catalog/merchant/products', {
          params: { page, size: 20 },
        })
      ).data,
  });
  const products = query.data?.items ?? [];
  const product = products.find((p) => p.id === selected) ?? products[0];
  const run: Run = async (operation) => {
    setBusy(true);
    setMessage('');
    try {
      await operation();
      await cache.invalidateQueries({ queryKey: ['catalog'] });
      setMessage('Saved.');
    } catch (error) {
      const detail = axios.isAxiosError(error) ? error.response?.data?.detail : null;
      setMessage(
        typeof detail === 'string'
          ? detail
          : error instanceof Error && !axios.isAxiosError(error)
            ? error.message
            : 'Could not confirm the change. Retry with the same details.'
      );
    } finally {
      setBusy(false);
    }
  };
  return (
    <main className="min-h-screen bg-slate-50 text-slate-900 px-4 py-8 md:px-10 max-w-6xl mx-auto">
      <header className="mb-8 flex justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold">Products & inventory</h1>
          <p className="mt-2">Manage what you sell and keep your stock accurate.</p>
        </div>
        <Link href="/seller" className="underline">
          Store home
        </Link>
        <button className={button} disabled={busy} onClick={() => void query.refetch()}>
          Refresh inventory
        </button>
      </header>
      {query.isPending && <p role="status">Loading your products…</p>}
      {query.isError && (
        <div role="alert" className={section}>
          <p>Your inventory could not be loaded. Make sure your store is set up and try again.</p>
          <Link href="/create-store" className="underline">
            Set up your store
          </Link>
          <button className={button} onClick={() => void query.refetch()}>
            Retry
          </button>
        </div>
      )}
      {message && (
        <p role="status" aria-live="polite" className="my-4 rounded-lg bg-amber-50 p-3">
          {message}
        </p>
      )}
      {!query.isError && (
        <fieldset disabled={busy} aria-busy={busy} className="space-y-6 min-w-0">
          <form
            className={section}
            onSubmit={(event) => {
              const form = data(event);
              void run(async () => {
                const created = (
                  await api.post<Product>('/api/v1/catalog/merchant/products', {
                    name: value(form, 'name'),
                    category: value(form, 'category'),
                    description: value(form, 'description'),
                    quantity_kind: value(form, 'kind'),
                    base_unit: value(form, 'base'),
                    price_basis_quantity: value(form, 'basis'),
                    asking_price_minor: minor(value(form, 'price')),
                    private_minimum_minor: value(form, 'minimum')
                      ? minor(value(form, 'minimum'))
                      : null,
                    negotiable: form.has('negotiable'),
                  })
                ).data;
                setSelected(created.id);
                setPage(1);
              });
            }}
          >
            <h2 className="text-xl font-semibold">New product</h2>
            <div className="grid md:grid-cols-3 gap-4">
              <Input label="Product name" name="name" required />
              <Input label="Category" name="category" required />
              <Input label="Description" name="description" />
              <label className="text-sm font-medium">
                Stock type
                <select aria-label="Stock type" name="kind" className={field}>
                  <option value="count">Whole items (clothes, shoes and more)</option>
                  <option value="measure">Measured stock (weight or volume)</option>
                </select>
              </label>
              <Input label="Base stock unit" name="base" initial="item" required />
              <Input label="Price is for this many base units" name="basis" initial="1" required />
              <Input label="Asking price (₦)" name="price" required />
              <Input label="Private minimum price (₦)" name="minimum" />
            </div>
            <label className="flex gap-2">
              <input type="checkbox" name="negotiable" />
              Allow customers to negotiate
            </label>
            <p className="text-sm text-slate-600">
              The minimum stays private. Negotiable products require one before publication. New
              products start as drafts.
            </p>
            <button className={button}>Create draft</button>
          </form>
          {products.length > 0 && (
            <>
              <label className="block font-medium">
                Choose a product
                <select
                  className={field}
                  value={product?.id}
                  onChange={(event) => setSelected(event.target.value)}
                >
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} · {p.state}
                    </option>
                  ))}
                </select>
              </label>
              <div className="flex gap-3">
                <button
                  className={button}
                  disabled={page === 1}
                  onClick={() => setPage((p) => p - 1)}
                >
                  Previous products
                </button>
                <button
                  className={button}
                  disabled={products.length < 20}
                  onClick={() => setPage((p) => p + 1)}
                >
                  Next products
                </button>
              </div>
            </>
          )}
          {product && <ProductControls key={product.id} product={product} run={run} />}
          {busy && <p role="status">Saving…</p>}
        </fieldset>
      )}
    </main>
  );
}

function ProductControls({ product: p, run }: { product: Product; run: Run }) {
  return (
    <div className="space-y-6">
      <section className={section}>
        <h2 className="text-xl font-semibold">{p.name}</h2>
        <Link href={`/selling-preferences?product_id=${p.id}`} className="underline">
          Product selling preferences
        </Link>
        {p.image_url && p.state === 'published' && (
          <ProductImage source={p.image_url} name={p.name} />
        )}
        <form
          onSubmit={(event) => {
            const payload = data(event);
            void run(async () => {
              await api.post(`/api/v1/media/merchant/products/${p.id}`, payload);
            });
          }}
          className="space-y-2"
        >
          <label className="block">
            Product photo (JPEG, PNG or WebP; up to 8 MiB)
            <input
              className={field}
              type="file"
              name="file"
              accept="image/jpeg,image/png,image/webp"
              required
            />
          </label>
          <button className={button}>Upload photo</button>
          <p className="text-sm">Images become public when the product is published.</p>
        </form>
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
      <form
        className={section}
        onSubmit={(event) => {
          const form = data(event);
          void run(async () => {
            await api.post(`/api/v1/catalog/merchant/products/${p.id}/variants`, {
              sku: value(form, 'sku'),
              attributes: Object.fromEntries(
                [
                  ['size', value(form, 'size')],
                  ['colour', value(form, 'colour')],
                  ['grade', value(form, 'grade')],
                ].filter(([, v]) => v)
              ),
              asking_price_minor: value(form, 'price') ? minor(value(form, 'price')) : null,
              private_minimum_minor: value(form, 'minimum') ? minor(value(form, 'minimum')) : null,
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
        <h3 className="text-lg font-semibold">Add a variant</h3>
        <div className="grid md:grid-cols-3 gap-4">
          <Input label="SKU / variant name" name="sku" required />
          <Input label="Size (optional)" name="size" />
          <Input label="Colour (optional)" name="colour" />
          <Input label="Grade / variety (optional)" name="grade" />
          <Input label="Variant asking price (₦, optional)" name="price" />
          <Input label="Variant minimum price (₦, optional)" name="minimum" />
          <Input label={`Minimum quantity (${p.base_unit})`} name="minqty" initial="1" required />
          <Input
            label={`Allowed increment (${p.base_unit})`}
            name="increment"
            initial="1"
            required
          />
        </div>
        <p className="text-sm text-slate-600">
          Blank prices inherit the product defaults. Variants start with zero stock; record a
          restock below.
        </p>
        <button className={button}>Add variant</button>
      </form>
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
          <h3 className="text-xl font-semibold">{v.sku}</h3>
          <p>
            {Object.entries(v.attributes)
              .map(([key, val]) => `${key}: ${val}`)
              .join(' · ')}
          </p>
          <p>
            Stock:{' '}
            <strong>
              {v.on_hand_base} {p.base_unit}
            </strong>{' '}
            · Reserved: {v.reserved_base} {p.base_unit}
          </p>
          <p>
            Asking price: ₦{money(v.asking_price_minor)} · Private minimum:{' '}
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
          {v.active ? 'Disable variant' : 'Enable variant'}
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
            <select aria-label="Change type" name="kind" className={field}>
              <option value="restock">Restock</option>
              <option value="external_sale">Sale outside MartsPlaza</option>
              <option value="damage">Damage or loss</option>
              <option value="correction">Correction (+ or −)</option>
            </select>
          </label>
          <label>
            Unit
            <select aria-label="Unit" name="unit" className={field}>
              {v.units
                .filter((unit) => unit.active)
                .map((unit) => (
                  <option key={unit.id} value={unit.id}>
                    {unit.name}
                  </option>
                ))}
            </select>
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
          <p role="alert">Could not load stock history.</p>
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
