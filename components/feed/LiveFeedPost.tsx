'use client';
import { InlineAlert } from '@/components/ui/inline-alert';
import { useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { BagIcon } from '@/components/icon/FeedIcons';
import styles from './feed-post-card.module.css';
import { useQuery } from '@tanstack/react-query';
import api from '@/config/axiosConfig';
import { PublicProduct } from '@/hooks/usePublicCatalog';
import { publicImagePath } from '@/components/media/product-image';
import { AddToCart, BuyNowButton } from '@/components/commerce/cart';
import FeedPostCard from './FeedPostCard';
import type { FeedProduct, FeedStore } from '@/lib/feed';
import { useProductEngagement } from '@/hooks/useProductEngagement';
import { useAuth } from '@/hooks/useAuth';

const MakeOfferModal = dynamic(() => import('@/components/modal/makeOfferModal'));

export default function LiveFeedPost({
  item,
  imagePriority = false,
  store,
  initialSaved,
  onLikeToggle,
  onSaveToggle,
}: {
  item: PublicProduct;
  imagePriority?: boolean;
  store: FeedStore;
  initialLiked?: boolean;
  initialSaved?: boolean;
  onLikeToggle?: (id: string, value: boolean) => void;
  onSaveToggle?: (id: string, value: boolean) => void;
}) {
  const { user } = useAuth();
  const isOwnProduct = Boolean(
    user?.store_id && item.store?.id && String(user.store_id) === String(item.store.id)
  );
  const [negotiating, setNegotiating] = useState(false);
  const cardRef = useRef<HTMLDivElement>(null);
  const [nearViewport, setNearViewport] = useState(false);
  useEffect(() => {
    const node = cardRef.current;
    if (!node) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setNearViewport(true);
          observer.disconnect();
        }
      },
      { rootMargin: '500px' }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  const engagement = useProductEngagement(item.id, nearViewport);
  const orderedVariants =
    item.variants.length > 1
      ? [
          ...item.variants.filter(
            (v) => v.is_default || (item.default_variant_id && v.id === item.default_variant_id)
          ),
          ...item.variants.filter(
            (v) => !(v.is_default || (item.default_variant_id && v.id === item.default_variant_id))
          ),
        ]
      : item.variants;
  const [activeSlideIdx, setActiveSlideIdx] = useState(0);
  const isVariantCarousel = orderedVariants.length > 1;
  const availableVariants = orderedVariants.filter(
    (v) => v.available && v.units.some((u) => u.available !== false)
  );
  const variant = isVariantCarousel
    ? (orderedVariants[Math.min(activeSlideIdx, orderedVariants.length - 1)] ??
      availableVariants[0])
    : availableVariants[0];
  const unit = variant?.units.find((u) => u.available !== false) ?? variant?.units[0];
  const quantity = unit?.minimum_order_quantity ?? unit?.minimum_quantity;
  const directMinor =
    item.quantity_kind === 'count' && (!quantity || quantity === '1')
      ? (variant?.asking_price_minor ?? item.asking_price_minor ?? null)
      : null;
  const needsQuote = nearViewport && Boolean(variant && unit) && directMinor === null;
  const quote = useQuery({
    queryKey: ['feed-quote', item.id, variant?.id, unit?.id, quantity],
    enabled: needsQuote,
    staleTime: 30000,
    retry: false,
    queryFn: async ({ signal }) =>
      (
        await api.get<{ total_minor: number }>(`/api/v1/catalog/products/${item.id}/quote`, {
          signal,
          params: { variant_id: variant?.id, unit_id: unit?.id, quantity: quantity },
        })
      ).data,
  });
  const currentQuote =
    directMinor !== null
      ? { total_minor: directMinor }
      : !quote.isFetching && !quote.isError
        ? quote.data
        : undefined;
  const fallbackImg = item.image_url ? publicImagePath(item.image_url) : null;
  const variantCoverImages = isVariantCarousel
    ? orderedVariants.map((v) => {
        const raw = v.image_url ?? v.images?.[0]?.url ?? item.image_url;
        return (raw ? publicImagePath(raw) : null) || '/assets/product-placeholder.svg';
      })
    : [];
  const variantLabels = isVariantCarousel
    ? orderedVariants.map((v) => {
        const vals = Object.values(v.attributes ?? {}).filter(Boolean);
        return vals.length > 0 ? vals.join(' · ') : '';
      })
    : undefined;
  const sharedProductImages = (item.images ?? [])
    .map((photo) => publicImagePath(photo.url))
    .filter((path): path is string => Boolean(path));
  const galleryImages = variantCoverImages.length > 0 ? variantCoverImages : sharedProductImages;
  const image = galleryImages[0] ?? fallbackImg;
  const selection =
    variant && unit && currentQuote
      ? {
          product_id: item.id,
          variant_id: variant.id,
          unit_id: unit.id,
          quantity: quantity!,
        }
      : undefined;
  const product: FeedProduct = {
    id: item.id,
    name: item.name,
    storeId: item.store.id,
    price: currentQuote ? currentQuote.total_minor / 100 : null,
    totalMinor: currentQuote?.total_minor ?? null,
    category: item.category || 'General',
    image: image || '/assets/product-placeholder.svg',
    images: galleryImages,
    negotiable: item.negotiable,
    description: item.description,
    caption: item.description,
    unit: unit ? `${quantity!} ${unit.name}` : item.base_unit || 'item',
    selection,
    source: item,
  };
  const verifiedStore: FeedStore = {
    ...store,
    verified: Boolean(
      store?.verified ??
      (item.store.verification_state === 'verified' ||
        item.store.is_verified === true ||
        item.store.verified === true)
    ),
  };
  return (
    <div ref={cardRef}>
      <FeedPostCard
        imagePriority={imagePriority}
        product={product}
        store={verifiedStore}
        isOwnProduct={isOwnProduct}
        likeCount={engagement.likeCount}
        engagementBusy={engagement.busy}
        initialLiked={engagement.liked}
        initialSaved={engagement.user ? engagement.saved : initialSaved}
        onSlideChange={isVariantCarousel ? setActiveSlideIdx : undefined}
        variantLabels={variantLabels}
        onLikeToggle={(_id, active) => {
          engagement.change('like', active);
          onLikeToggle?.(item.id, active);
        }}
        onSaveToggle={(_id, active) => {
          if (engagement.user) {
            engagement.change('save', active);
            onSaveToggle?.(item.id, active);
          } else if (onSaveToggle) {
            onSaveToggle(item.id, active);
          } else {
            engagement.change('save', active);
          }
        }}
        onNegotiate={() => {
          if (!isOwnProduct) setNegotiating(true);
        }}
        buyNowAction={
          !isOwnProduct && !item.negotiable && selection ? (
            <BuyNowButton selection={selection} buttonClassName={styles.secondary} />
          ) : undefined
        }
        cartAction={
          isOwnProduct ? null : !variant ? (
            <p role="status">This selection is unavailable.</p>
          ) : item.quantity_kind !== 'count' ||
            item.variants.filter((v) => v.available).length !== 1 ||
            variant?.units.filter((u) => u.available !== false).length !== 1 ? (
            <Link className={styles.primary} href={`/product/${item.id}`}>
              Choose options <BagIcon size={14} className="shrink-0" />
            </Link>
          ) : selection ? (
            <AddToCart selection={selection} appearance="feed" buttonClassName={styles.primary} />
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
      {engagement.error && (
        <InlineAlert as="p" role="alert">
          {engagement.error}
        </InlineAlert>
      )}
      {!isOwnProduct && negotiating && selection && (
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
    </div>
  );
}
