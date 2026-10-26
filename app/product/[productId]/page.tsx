import { cache } from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { backendURL } from '@/lib/server/backend';
import ProductDetail, { type ProductDetailData } from '@/components/products/ProductDetail';

type Props = { params: Promise<{ productId: string }> };
const loadProduct = cache(async (productId: string): Promise<ProductDetailData> => {
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(productId))
    notFound();
  const result = await fetch(backendURL(`/api/v1/catalog/products/${productId}`), {
    cache: 'no-store',
    signal: AbortSignal.timeout(10000),
    redirect: 'error',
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
  return {
    title: `${item.name} · ${item.store.name} | MartsPlaza`,
    description,
    openGraph: { title: item.name, description, type: 'website' },
  };
}
export default async function ProductPage({ params }: Props) {
  const item = await loadProduct((await params).productId);
  return <ProductDetail key={item.id} item={item} />;
}
