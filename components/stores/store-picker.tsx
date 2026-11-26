'use client';

import { Select } from '@/components/ui/select';
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import api from '@/config/axiosConfig';

type Store = { id: string; name: string; location: string };
export default function StorePicker({ onChange }: { onChange: (store: Store | null) => void }) {
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState('');
  const search = query.trim();
  const stores = useQuery({
    queryKey: ['store-picker', search],
    enabled: search.length >= 2,
    queryFn: async () =>
      (await api.get<{ items: Store[] }>('/api/v1/catalog/stores', { params: { q: search } })).data
        .items,
  });
  return (
    <div className="grow space-y-2">
      <label className="block">
        Find a store by name
        <input
          className="block w-full rounded border p-2"
          value={query}
          maxLength={100}
          onChange={(event) => {
            setQuery(event.target.value);
            setSelected('');
            onChange(null);
          }}
        />
      </label>
      <label className="block">
        Store
        <Select
          className="block w-full rounded border p-2"
          value={selected}
          disabled={search.length < 2 || stores.isFetching || stores.isError}
          onChange={(event) => {
            setSelected(event.target.value);
            onChange(stores.data?.find((store) => store.id === event.target.value) ?? null);
          }}
        >
          <option value="">Choose a store</option>
          {stores.data?.map((store) => (
            <option key={store.id} value={store.id}>
              {store.name}
              {store.location ? ` · ${store.location}` : ''}
            </option>
          ))}
        </Select>
      </label>
      <p role="status">
        {search.length < 2
          ? 'Enter at least two letters to find a store.'
          : stores.isFetching
            ? 'Finding stores…'
            : stores.isError
              ? 'Could not load stores. Please try again.'
              : stores.data?.length === 0
                ? 'No matching stores. Try another name.'
                : 'Choose a store from the matching results.'}
      </p>
    </div>
  );
}
