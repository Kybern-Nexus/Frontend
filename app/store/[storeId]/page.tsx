import { cache } from 'react';
import { storeStructuredData, serializeStructuredData, storeShareImage } from '@/lib/store-seo';
import type { Metadata } from 'next';
import { publicURL, indexingEnabled } from '@/lib/server/site';
import { notFound, permanentRedirect } from 'next/navigation';
import { backendURL } from '@/lib/server/backend';
import { storePath, storeSlug } from '@/lib/store-url';
import Storefront, { type StoreData } from '@/components/store/Storefront';
type Props = {
  params: Promise<{ storeId: string }>;
  searchParams: Promise<{ q?: string | string[] }>;
};
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const loadStore = cache(async (storeId: string): Promise<StoreData> => {
  if (!UUID_PATTERN.test(storeId) && !/^[a-z0-9-]+$/i.test(storeId)) notFound();
  const result = await fetch(backendURL(`/api/v1/store/public/${encodeURIComponent(storeId)}`), {
    cache: 'no-store',
    redirect: 'manual',
    signal: AbortSignal.timeout(10000),
  });
  if (result.status === 404) notFound();
  if (!result.ok) throw new Error('Store temporarily unavailable');
  return result.json();
});
export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const store = await loadStore((await params).storeId);
  const { q } = await searchParams;
  const filtered = (Array.isArray(q) ? q : [q]).some((value) => Boolean(value?.trim()));
  const description =
    store.description?.replace(/\s+/g, ' ').trim().slice(0, 160) ||
    `Explore products from ${store.store_name}${store.location ? ` in ${store.location}` : ''} on MartsPlaza.`;
  const canonical = publicURL(storePath(store));
  const image = storeShareImage(store.logo_url, publicURL('/'));
  return {
    title: `${store.store_name} | MartsPlaza`,
    description,
    alternates: { canonical },
    robots: { index: indexingEnabled() && !filtered, follow: indexingEnabled() },
    openGraph: {
      title: store.store_name,
      description,
      type: 'website',
      url: canonical,
      ...(image ? { images: [{ url: image, alt: store.store_name }] } : {}),
    },
    twitter: {
      card: 'summary',
      title: store.store_name,
      description,
      ...(image ? { images: [image] } : {}),
    },
  };
}
export default async function StorePage({ params, searchParams }: Props) {
  const { storeId } = await params;
  const store = await loadStore(storeId);
  const { q } = await searchParams;
  const query = typeof q === 'string' ? q : (q?.[0] ?? '');
  const slug = storeSlug(store);
  if (UUID_PATTERN.test(storeId) && slug && slug !== storeId) {
    permanentRedirect(`${storePath(store)}${query ? `?q=${encodeURIComponent(query)}` : ''}`);
  }
  const canonical = publicURL(storePath(store));
  const marketplace = publicURL('/');
  return (
    <>
      {canonical && marketplace && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: serializeStructuredData(
              storeStructuredData(
                store,
                canonical,
                marketplace,
                storeShareImage(store.logo_url, marketplace)
              )
            ),
          }}
        />
      )}
      <Storefront key={`${store.id}:${query}`} store={store} initialQuery={query} />
    </>
  );
}
