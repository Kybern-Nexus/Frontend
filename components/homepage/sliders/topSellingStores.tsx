'use client';
import { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import api from '@/config/axiosConfig';
import store1 from '@/assets/Group 1000001893.png';
import store2 from '@/assets/Group 1000001894.png';
import store3 from '@/assets/Group 1000001895.png';
import store4 from '@/assets/Group 1000001896.png';
import store5 from '@/assets/Group 1000001897.png';

type StoreItem = {
  id: string;
  name: string;
  location?: string;
};

const storeIcons = [store1, store2, store3, store4, store5];

export default function TopSellingStores() {
  const [liveStores, setLiveStores] = useState<StoreItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function loadStores() {
      try {
        const res = await api.get<{ items: StoreItem[] }>('/api/v1/catalog/stores', {
          params: { q: 'Mart' },
        });
        let items = res.data?.items || [];
        if (items.length === 0) {
          const fallbackRes = await api.get<{ items: StoreItem[] }>('/api/v1/catalog/stores', {
            params: { q: 'Store' },
          });
          items = fallbackRes.data?.items || [];
        }
        if (active) setLiveStores(items);
      } catch {
        // use fallback if query fails
      } finally {
        if (active) setLoading(false);
      }
    }
    loadStores();
    return () => {
      active = false;
    };
  }, []);

  const fallbackStores = [
    { id: 'sample-1', name: 'Jare Clothing and things' },
    { id: 'sample-2', name: 'Justrite Superstore' },
    { id: 'sample-3', name: 'Obiula Bookstore' },
    { id: 'sample-4', name: 'Salako & Sons' },
    { id: 'sample-5', name: 'Kroger Life Groceries' },
  ];

  const displayStores = liveStores.length > 0 ? liveStores : fallbackStores;

  return (
    <div className="w-full max-w-[651px] mx-auto py-6 jakarta">
      <div className="flex items-center justify-between mx-2 mb-4">
        <h2 className="text-[20px] font-[600] text-(--gray-800) leading-[120%]">
          Active Merchant Stores
        </h2>
        {liveStores.length > 0 && (
          <span className="text-xs bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded font-medium">
            Live from Database · PricePal Enabled
          </span>
        )}
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        {displayStores.map((store, idx) => (
          <Link
            key={store.id}
            href={`/messages?store_id=${store.id}`}
            className="flex items-center gap-3 p-3 bg-white rounded-xl border border-gray-200 hover:border-emerald-700 hover:shadow-md transition-all group"
            title="Click to enter merchant store and negotiate with PricePal"
          >
            <Image
              src={storeIcons[idx % storeIcons.length]}
              alt={store.name}
              width={42}
              height={42}
              className="rounded-full shrink-0"
            />
            <div className="min-w-0">
              <h3 className="text-sm font-semibold text-gray-800 group-hover:text-emerald-800 truncate">
                {store.name}
              </h3>
              <p className="text-[11px] text-emerald-800 font-medium">
                Enter store &amp; negotiate &rarr;
              </p>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
