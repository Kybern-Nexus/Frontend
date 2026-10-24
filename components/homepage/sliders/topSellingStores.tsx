'use client';
import Link from 'next/link';
import { usePublicCatalog } from '@/hooks/usePublicCatalog';

export default function TopSellingStores() {
  const catalog = usePublicCatalog();
  const stores = [
    ...new Map(catalog.data?.map((product) => [product.store.id, product.store])).values(),
  ];
  if (!stores.length) return null;
  return (
    <section className="w-full max-w-[651px] mx-auto py-6 jakarta">
      <h2 className="text-xl font-semibold mb-4">Meet the stores</h2>
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        {stores.map((store) => (
          <Link
            key={store.id}
            href={`/messages?store_id=${store.id}`}
            className="p-3 bg-white rounded-xl border border-gray-200 hover:border-emerald-700"
          >
            <h3 className="font-semibold">{store.name}</h3>
            <p className="text-xs text-emerald-800">Chat with this store &rarr;</p>
          </Link>
        ))}
      </div>
    </section>
  );
}
