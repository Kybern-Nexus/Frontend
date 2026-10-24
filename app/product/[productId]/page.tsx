import { notFound } from 'next/navigation';
import { backendURL } from '@/lib/server/backend';
import PlatformHeader from '@/components/navigation/PlatformHeader';
import PlatformFooter from '@/components/navigation/PlatformFooter';
import LiveFeedPost from '@/components/feed/LiveFeedPost';
import type { PublicProduct } from '@/hooks/usePublicCatalog';
import Link from 'next/link';
export default async function ProductPage({ params }: { params: Promise<{ productId: string }> }) {
  const { productId } = await params;
  if (!/^[0-9a-f-]{36}$/.test(productId)) notFound();
  const result = await fetch(backendURL(`/api/v1/catalog/products/${productId}`), {
    cache: 'no-store',
  });
  if (result.status === 404) notFound();
  if (!result.ok) throw new Error('Product temporarily unavailable');
  const item: PublicProduct = await result.json();
  return (
    <>
      <PlatformHeader />
      <main className="mx-auto max-w-2xl p-6">
        <h1 className="text-2xl font-bold mb-4">{item.name}</h1>
        <LiveFeedPost
          item={item}
          store={{
            id: item.store.id,
            name: item.store.name,
            initials: item.store.name.slice(0, 2).toUpperCase(),
            location: 'Nigeria',
          }}
        />
        <Link href="/explore" className="underline">
          Explore products
        </Link>
      </main>
      <PlatformFooter />
    </>
  );
}
