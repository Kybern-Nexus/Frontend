'use client';
import { FormEvent, useState } from 'react';
import StorePicker from '@/components/stores/store-picker';
import Link from 'next/link';
import api from '@/config/axiosConfig';
import ProductImage from '@/components/media/product-image';

type Product = {
  id: string;
  name: string;
  image_url: string | null;
  asking_price_minor: number;
  price_basis_quantity: string;
  base_unit: string;
  store: { id: string; name: string };
};
export default function Explore() {
  const [store, setStore] = useState<{ id: string; name: string } | null>(null);
  const [items, setItems] = useState<Product[]>([]);
  const [message, setMessage] = useState('Search published products across the marketplace.');
  const [busy, setBusy] = useState(false);
  async function search(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const params = new URLSearchParams();
    for (const key of ['q', 'category']) {
      const value = String(data.get(key) ?? '').trim();
      if (value) params.set(key, value);
    }
    if (store) params.set('store_id', store.id);
    setBusy(true);
    setItems([]);
    try {
      const response = await fetch(`/api/v1/search/products?${params}`, { cache: 'no-store' });
      if (!response.ok) throw new Error('Search is unavailable. Please try again shortly.');
      const result = await response.json();
      setItems(result.items);
      setMessage(
        result.items.length
          ? `Results in ${params.has('store_id') ? 'the selected store' : 'the marketplace'}.`
          : 'No matching products yet. Recent changes may take a moment to appear.'
      );
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Search failed.');
    } finally {
      setBusy(false);
    }
  }
  return (
    <main className="mx-auto max-w-5xl space-y-6 p-6">
      <h1 className="text-3xl font-semibold">Explore MartsPlaza</h1>
      <form onSubmit={search} className="flex flex-wrap gap-4">
        <label>
          Search
          <input className="block rounded border p-2" name="q" maxLength={100} />
        </label>
        <StorePicker onChange={setStore} />
        <label>
          Category (optional)
          <input className="block rounded border p-2" name="category" maxLength={100} />
        </label>
        <button
          className="rounded bg-emerald-800 px-5 text-white disabled:opacity-50"
          disabled={busy}
        >
          {busy ? 'Searching…' : 'Search'}
        </button>
      </form>
      <p role="status">{message}</p>
      <Link href="/messages" className="underline">
        Your conversations
      </Link>
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((item) => (
          <article className="space-y-3 rounded border p-4" key={item.id}>
            {item.image_url && <ProductImage source={item.image_url} name={item.name} />}
            <h2 className="text-xl font-semibold">{item.name}</h2>
            <p>{item.store.name}</p>
            <button
              className="underline"
              onClick={async () => {
                try {
                  await api.post('/api/v1/conversations', { store_id: item.store.id });
                  setMessage(
                    `Conversation with ${item.store.name} is ready. Open your messages to continue.`
                  );
                } catch {
                  setMessage('Sign in to message this store, or try again shortly.');
                }
              }}
            >
              Message store
            </button>
            <p>
              {new Intl.NumberFormat('en-NG', { style: 'currency', currency: 'NGN' }).format(
                item.asking_price_minor / 100
              )}{' '}
              per {item.price_basis_quantity} {item.base_unit}
            </p>
          </article>
        ))}
      </div>
    </main>
  );
}
