'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ArrowRight, MapPin, Search, Store as StoreIcon } from 'lucide-react';
import api from '@/config/axiosConfig';
import { SkeletonBar } from '@/components/ui/loading-skeletons';

export type PickerStore = { id: string; name: string; location: string };

export default function StorePicker({
  disabled = false,
  onSelectStore,
}: {
  disabled?: boolean;
  onSelectStore: (store: PickerStore) => void;
}) {
  const [query, setQuery] = useState('');
  const search = query.trim();
  const serverSearch = search.length >= 2 ? search : '';

  const stores = useQuery({
    queryKey: ['store-picker', serverSearch],
    queryFn: async () =>
      (
        await api.get<{ items: PickerStore[] }>('/api/v1/catalog/stores', {
          params: serverSearch ? { q: serverSearch, size: 12 } : { size: 8 },
        })
      ).data.items,
    staleTime: 15_000,
  });

  const items =
    search.length === 1
      ? (stores.data ?? []).filter((store) =>
          store.name.toLowerCase().includes(search.toLowerCase())
        )
      : (stores.data ?? []);

  return (
    <div className="space-y-4">
      <div className="relative">
        <Search
          className="w-4 h-4 text-[var(--muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
          aria-hidden="true"
        />
        <input
          type="search"
          autoFocus
          value={query}
          maxLength={100}
          disabled={disabled}
          placeholder="Type a store name…"
          aria-label="Find a store by name"
          onChange={(event) => setQuery(event.target.value)}
          className="w-full rounded-xl border border-[var(--line)] bg-[var(--paper)] pl-10 pr-4 py-2.5 text-sm text-[var(--ink)] placeholder:text-[var(--muted)] focus:outline-none focus:border-[var(--orange)] transition-colors"
        />
      </div>

      <div className="max-h-72 overflow-y-auto space-y-1.5 pr-0.5" role="region" aria-live="polite">
        {stores.isLoading || stores.isFetching ? (
          <div className="space-y-2 py-1" role="status" aria-label="Finding stores">
            <SkeletonBar className="h-14 w-full rounded-xl" />
            <SkeletonBar className="h-14 w-full rounded-xl" />
            <SkeletonBar className="h-14 w-full rounded-xl" />
          </div>
        ) : stores.isError ? (
          <p className="text-xs text-red-500 py-6 text-center">
            Could not load stores. Please try again.
          </p>
        ) : items.length === 0 ? (
          <div className="py-8 text-center space-y-1.5">
            <StoreIcon className="w-7 h-7 text-[var(--muted)] opacity-40 mx-auto" />
            <p className="text-xs font-semibold text-[var(--ink)]">No matching stores found</p>
            <p className="text-[11px] text-[var(--muted)]">
              Try a different store name or clear your search.
            </p>
          </div>
        ) : (
          items.map((store) => {
            const initials = store.name ? store.name.slice(0, 2).toUpperCase() : 'ST';
            return (
              <button
                key={store.id}
                type="button"
                disabled={disabled}
                onClick={() => onSelectStore(store)}
                className="w-full flex items-center justify-between gap-3 p-3 rounded-xl border border-[var(--line)] bg-[var(--paper)] hover:border-[var(--orange)] hover:bg-[var(--peach)]/40 transition-colors text-left cursor-pointer disabled:opacity-50"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="w-9 h-9 rounded-full bg-[var(--peach)] text-[var(--orange)] text-xs font-bold flex items-center justify-center shrink-0 border border-[var(--line)]">
                    {initials}
                  </span>
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-[var(--ink)] truncate">{store.name}</div>
                    {store.location && (
                      <div className="text-[11px] text-[var(--muted)] flex items-center gap-1 truncate mt-0.5">
                        <MapPin className="w-3 h-3 shrink-0" aria-hidden="true" />
                        <span className="truncate">{store.location}</span>
                      </div>
                    )}
                  </div>
                </div>
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--orange)] shrink-0">
                  Chat <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </span>
              </button>
            );
          })
        )}
      </div>
    </div>
  );
}
