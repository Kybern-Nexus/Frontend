'use client';
import { useState } from 'react';
import Link from 'next/link';
import PlatformHeader from '@/components/navigation/PlatformHeader';
import PlatformFooter from '@/components/navigation/PlatformFooter';
import SocialFeed from '@/components/feed/SocialFeed';
export default function Storefront({
  store,
}: {
  store: {
    id: string;
    store_name: string;
    description?: string;
    location: string;
    accepting_orders: boolean;
  };
}) {
  const [query, setQuery] = useState('');
  return (
    <>
      <PlatformHeader
        storeContext={{ id: store.id, name: store.store_name }}
        currentSearch={query}
        onSearch={setQuery}
      />
      <section className="mx-auto max-w-6xl p-6">
        <h1 className="text-3xl font-bold">{store.store_name}</h1>
        <p>{store.description}</p>
        <p>{store.location}</p>
        {!store.accepting_orders && <p>This store is not accepting orders right now.</p>}
        <Link href="/explore" className="underline">
          Explore other stores
        </Link>
      </section>
      <SocialFeed initialQuery={query} onQueryChange={setQuery} storeId={store.id} />
      <PlatformFooter />
    </>
  );
}
