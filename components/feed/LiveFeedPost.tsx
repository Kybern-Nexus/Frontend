'use client';
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import api from '@/config/axiosConfig';
import { PublicProduct } from '@/hooks/usePublicCatalog';
import { publicImagePath } from '@/components/media/product-image';
import MakeOfferModal from '@/components/modal/makeOfferModal';
import { AddToCart } from '@/components/commerce/cart';
import FeedPostCard from './FeedPostCard';
import type { FeedProduct, FeedStore } from '@/lib/feed';
import { useLocalFinds } from '@/lib/local-finds';

export default function LiveFeedPost({
  item,
  store,
  initialLiked,
  initialSaved,
  onLikeToggle,
  onSaveToggle,
}: {
  item: PublicProduct;
  store: FeedStore;
  initialLiked?: boolean;
  initialSaved?: boolean;
  onLikeToggle?: (id: string, value: boolean) => void;
  onSaveToggle?: (id: string, value: boolean) => void;
}) {
  const [deviceLikes, setDeviceLikes] = useLocalFinds('martsplaza-liked');
  const [deviceSaves, setDeviceSaves] = useLocalFinds('martsplaza-saved');
  const [negotiating, setNegotiating] = useState(false);
  const variant = item.variants.find((v) => v.available && v.units.length);
  const unit = variant?.units[0];
  const quote = useQuery({
    queryKey: ['feed-quote', item.id, variant?.id, unit?.id, unit?.minimum_quantity],
    enabled: Boolean(variant && unit),
    retry: false,
    queryFn: async () =>
      (
        await api.get<{ total_minor: number }>(`/api/v1/catalog/products/${item.id}/quote`, {
          params: { variant_id: variant?.id, unit_id: unit?.id, quantity: unit?.minimum_quantity },
        })
      ).data,
  });
  const image = item.image_url ? publicImagePath(item.image_url) : null;
  const selection =
    variant && unit && quote.data
      ? {
          product_id: item.id,
          variant_id: variant.id,
          unit_id: unit.id,
          quantity: unit.minimum_quantity,
        }
      : undefined;
  const product: FeedProduct = {
    id: item.id,
    name: item.name,
    storeId: item.store.id,
    price: quote.data ? quote.data.total_minor / 100 : null,
    totalMinor: quote.data?.total_minor ?? null,
    category: item.category || 'General',
    image: image || '/assets/product-placeholder.svg',
    images: image ? [image] : [],
    negotiable: item.negotiable,
    description: item.description,
    caption: item.description,
    unit: unit ? `${unit.minimum_quantity} ${unit.name}` : item.base_unit || 'item',
    selection,
    source: item,
  };
  return (
    <>
      <FeedPostCard
        product={product}
        store={store}
        initialLiked={initialLiked ?? deviceLikes.includes(item.id)}
        initialSaved={initialSaved ?? deviceSaves.includes(item.id)}
        onLikeToggle={
          onLikeToggle ??
          ((id, active) =>
            setDeviceLikes((ids) => (active ? [...ids, id] : ids.filter((value) => value !== id))))
        }
        onSaveToggle={
          onSaveToggle ??
          ((id, active) =>
            setDeviceSaves((ids) => (active ? [...ids, id] : ids.filter((value) => value !== id))))
        }
        onNegotiate={() => setNegotiating(true)}
        cartAction={
          selection ? (
            <AddToCart selection={selection} />
          ) : (
            <p role="status">
              {quote.isError
                ? 'Current price could not be loaded.'
                : quote.isPending && variant
                  ? 'Checking current price…'
                  : 'This selection is unavailable.'}
            </p>
          )
        }
      />
      {negotiating && selection && (
        <MakeOfferModal
          closeModal={() => setNegotiating(false)}
          storeId={store.id}
          storeName={store.name}
          productId={item.id}
          variantId={selection.variant_id}
          unitId={selection.unit_id}
          title={item.name}
          price={product.price ?? undefined}
          imageUrl={image || undefined}
          quantity={selection.quantity}
          unitName={unit?.name}
        />
      )}
    </>
  );
}
