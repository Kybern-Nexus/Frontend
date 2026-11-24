import { cache } from 'react';
import { serializeStructuredData, storeShareImage } from '@/lib/store-seo';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { backendURL } from '@/lib/server/backend';
import { publicURL } from '@/lib/server/site';
import ProductDetail, { type ProductDetailData } from '@/components/products/ProductDetail';

type Props = { params: Promise<{ productId: string }> };
const loadProduct = cache(async (productId: string): Promise<ProductDetailData> => {
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(productId))
    notFound();
  const result = await fetch(backendURL(`/api/v1/catalog/products/${productId}`), {
    cache: 'no-store',
    signal: AbortSignal.timeout(10000),
    redirect: 'manual',
  });
  if (result.status === 404) notFound();
  if (!result.ok) throw new Error('Product temporarily unavailable');
  return result.json();
});
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const item = await loadProduct((await params).productId);
  const description = item.description
    ? item.description.slice(0, 160)
    : `Explore ${item.name} from ${item.store.name} on MartsPlaza.`;
  const image = storeShareImage(item.image_url ?? undefined, publicURL('/'));
  return {
    title: `${item.name} · ${item.store.name} | MartsPlaza`,
    description,
    alternates: { canonical: publicURL(`/product/${item.id}`) },
    openGraph: {
      title: item.name,
      description,
      type: 'website',
      ...(image ? { images: [{ url: image, alt: item.name }] } : {}),
      url: publicURL(`/product/${item.id}`),
    },
    twitter: {
      card: image ? 'summary_large_image' : 'summary',
      title: item.name,
      description,
      ...(image ? { images: [image] } : {}),
    },
  };
}
export default async function ProductPage({ params }: Props) {
  const item = await loadProduct((await params).productId);
  const canonical = publicURL(`/product/${item.id}`);
  const image = storeShareImage(item.image_url ?? undefined, publicURL('/'));
  return (
    <>
      {canonical && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: serializeStructuredData({
              '@context': 'https://schema.org',
              '@type': 'Product',
              name: item.name,
              description: item.description,
              category: item.category,
              url: canonical,
              ...(image ? { image: [image] } : {}),
              // Quotes depend on variants, measures and negotiation. Do not invent one offer.
            }),
          }}
        />
      )}
      <ProductDetail key={item.id} item={item} />
    </>
  );
}
