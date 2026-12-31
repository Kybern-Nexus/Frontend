'use client';

import { InlineAlert } from '@/components/ui/inline-alert';
import { PublicReviews } from '@/components/reviews/reviews';
import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { isAxiosError } from 'axios';
import {
  ArrowRight,
  Bookmark,
  ChevronRight,
  Package,
  Pencil,
  ShieldCheck,
  Store,
  X,
  ZoomIn,
} from 'lucide-react';
import { ChatIcon } from '@/components/icon/FeedIcons';
import { useAuth } from '@/hooks/useAuth';
import api from '@/config/axiosConfig';
import PlatformHeader from '@/components/navigation/PlatformHeader';
import PlatformFooter from '@/components/navigation/PlatformFooter';
import { publicImagePath, publicImageLoader } from '@/components/media/product-image';
import { AddToCart, BuyNowButton } from '@/components/commerce/cart';
import { storePath } from '@/lib/store-url';
import { ProductGridSkeleton } from '@/components/ui/loading-skeletons';
import MakeOfferModal from '@/components/modal/makeOfferModal';
import { money } from '@/lib/fulfilment';
import { useLocalFinds } from '@/lib/local-finds';
import { useProductEngagement } from '@/hooks/useProductEngagement';
import { useDiscoveryPreferences } from '@/lib/discovery-preferences';
import styles from './ProductDetail.module.css';
import type { PublicProduct } from '@/hooks/usePublicCatalog';
import CustomSelect from '../ui/customSelect';

type Variant = PublicProduct['variants'][number];
type SellingUnit = Variant['units'][number];
export type ProductDetailData = PublicProduct;
type Quote = { total_minor: number; quantity: string; base_quantity: string };
const optionName = (variant: Variant) =>
  Object.values(variant.attributes).join(' · ') || 'Standard';
const firstUnit = (variant?: Variant) =>
  variant?.units.find((unit) => unit.available !== false) ?? variant?.units[0];
const firstQuantity = (unit?: SellingUnit) =>
  unit?.minimum_order_quantity ?? unit?.minimum_quantity ?? '1';
function ManagedPhoto({
  source,
  name,
  large = false,
  priority = false,
  onError,
}: {
  source: string;
  name: string;
  large?: boolean;
  priority?: boolean;
  onError?: () => void;
}) {
  return (
    <Image
      src={source}
      alt={name}
      width={large ? 1600 : 768}
      height={large ? 1600 : 768}
      sizes={large ? '90vw' : '(max-width: 760px) 92vw, (max-width: 1240px) 50vw, 620px'}
      className={styles.photo}
      priority={priority}
      onError={onError}
      loader={({ src, width }) =>
        src.replace(
          /\/(320|768|1600)\.webp$/,
          `/${width <= 320 ? 320 : width <= 768 ? 768 : 1600}.webp`
        )
      }
    />
  );
}
function ProductPhoto({ sources, name }: { sources: string[]; name: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const touch = useRef<number | null>(null);
  const [index, setIndex] = useState(0);
  const [failed, setFailed] = useState<string[]>([]);
  const photos = sources.filter((source) => !failed.includes(source));
  const position = Math.min(index, Math.max(photos.length - 1, 0));
  const source = photos[position];
  const move = (delta: number) => setIndex((position + delta + photos.length) % photos.length);
  const unavailable = () =>
    setFailed((previous) => (previous.includes(source) ? previous : [...previous, source]));
  return (
    <>
      <div
        className={styles.gallery}
        onTouchStart={(event) => {
          touch.current = event.changedTouches[0].clientX;
        }}
        onTouchEnd={(event) => {
          if (touch.current !== null && photos.length > 1) {
            const distance = event.changedTouches[0].clientX - touch.current;
            if (Math.abs(distance) > 40) move(distance < 0 ? 1 : -1);
          }
          touch.current = null;
        }}
      >
        {source ? (
          <ManagedPhoto
            source={source}
            name={`${name} · merchant product photo ${position + 1}`}
            priority
            onError={unavailable}
          />
        ) : (
          <div className={styles.noPhoto}>
            <Package size={48} aria-hidden="true" />
            <p>
              {failed.length
                ? 'Product photos are temporarily unavailable.'
                : 'No product photo has been provided.'}
            </p>
          </div>
        )}
        {photos.length > 1 && (
          <div className={styles.galleryNavigation}>
            <button type="button" aria-label="Previous product photo" onClick={() => move(-1)}>
              ‹
            </button>
            <span aria-live="polite">
              {position + 1} / {photos.length}
            </span>
            <button type="button" aria-label="Next product photo" onClick={() => move(1)}>
              ›
            </button>
          </div>
        )}
      </div>
      {failed.length > 0 && (
        <p role="status" className={styles.caption}>
          A photo could not be loaded. Other available photos are shown.
        </p>
      )}
      <div className={styles.photoTools}>
        <span>
          {source ? 'Merchant-supplied product photos.' : 'Ask the store for a closer look.'}
        </span>
        {source && (
          <button
            type="button"
            className={styles.textLink}
            onClick={() => dialog.current?.showModal()}
          >
            Enlarge photo <ZoomIn size={15} aria-hidden="true" />
          </button>
        )}
      </div>
      {source && (
        <>
          <div className={styles.thumbnails}>
            {photos.map((photo, photoIndex) => (
              <button
                key={photo}
                type="button"
                aria-label={`View product photo ${photoIndex + 1}`}
                aria-pressed={position === photoIndex}
                onClick={() => setIndex(photoIndex)}
              >
                <ManagedPhoto source={photo} name={`${name} · photo ${photoIndex + 1} thumbnail`} />
              </button>
            ))}
          </div>
          <dialog
            ref={dialog}
            className={styles.lightbox}
            aria-label={`${name} enlarged product photo`}
          >
            <button
              type="button"
              className={styles.close}
              aria-label="Close enlarged photo"
              onClick={() => dialog.current?.close()}
            >
              <X size={22} />
            </button>
            <ManagedPhoto
              source={source}
              name={`${name} · enlarged merchant photo ${position + 1}`}
              large
              onError={unavailable}
            />
            <p className={styles.caption}>
              Photo {position + 1} of {photos.length} · Merchant-supplied product photo
            </p>
            {photos.length > 1 && (
              <div className={styles.zoomNavigation}>
                <button type="button" className={styles.textLink} onClick={() => move(-1)}>
                  Previous enlarged photo
                </button>
                <button type="button" className={styles.textLink} onClick={() => move(1)}>
                  Next enlarged photo
                </button>
              </div>
            )}
            <button type="button" className={styles.button} onClick={() => dialog.current?.close()}>
              Done
            </button>
          </dialog>
        </>
      )}
    </>
  );
}
export default function ProductDetail({ item }: { item: ProductDetailData }) {
  const { user } = useAuth();
  const isOwnProduct = Boolean(
    user?.store_id && item.store?.id && String(user.store_id) === String(item.store.id)
  );
  const initialVariant =
    item.variants.find(
      (variant) =>
        variant.available &&
        firstUnit(variant) &&
        (variant.is_default || (item.default_variant_id && variant.id === item.default_variant_id))
    ) ??
    item.variants.find((variant) => variant.available && firstUnit(variant)) ??
    item.variants[0];
  const [selected, setSelected] = useState(() => ({
    variantId: initialVariant?.id ?? '',
    unitId: firstUnit(initialVariant)?.id ?? '',
    quantity: firstQuantity(firstUnit(initialVariant)),
  }));
  const [saved, setSaved] = useLocalFinds('martsplaza-saved');
  const [logoError, setLogoError] = useState(false);
  const engagement = useProductEngagement(item.id, true);
  const { recordSignal } = useDiscoveryPreferences();
  useEffect(() => {
    recordSignal(item.id, 'view');
  }, [item.id, recordSignal]);
  const [negotiating, setNegotiating] = useState(false);
  const variant = item.variants.find((variant) => variant.id === selected.variantId);
  const unit = variant?.units.find((unit) => unit.id === selected.unitId);
  const validQuantity =
    /^\d+(?:\.\d{1,6})?$/.test(selected.quantity) &&
    /[1-9]/.test(selected.quantity) &&
    selected.quantity.length <= 30;
  const canQuote = Boolean(
    variant &&
    unit &&
    variant.available &&
    unit.available !== false &&
    item.store.accepting_orders !== false &&
    validQuantity
  );
  const quote = useQuery({
    queryKey: [
      'product-detail-quote',
      item.id,
      selected.variantId,
      selected.unitId,
      selected.quantity,
    ],
    enabled: canQuote,
    retry: false,
    staleTime: 0,
    queryFn: async ({ signal }) =>
      (
        await api.get<Quote>(`/api/v1/catalog/products/${item.id}/quote`, {
          signal,
          params: {
            variant_id: selected.variantId,
            unit_id: selected.unitId,
            quantity: selected.quantity,
          },
        })
      ).data,
  });
  const related = useQuery({
    queryKey: ['product-detail-related', item.store.id, item.id],
    queryFn: async ({ signal }) =>
      (
        await api.get<{ items: ProductDetailData[] }>('/api/v1/catalog/products', {
          signal,
          params: { store_id: item.store.id, page: 1, size: 4 },
        })
      ).data.items
        .filter((product) => product.id !== item.id && product.store.id === item.store.id)
        .slice(0, 3),
    retry: false,
  });
  const selection =
    canQuote && quote.data && !quote.isFetching && !quote.isError
      ? {
          product_id: item.id,
          variant_id: selected.variantId,
          unit_id: selected.unitId,
          quantity: selected.quantity,
        }
      : null;
  const source = item.image_url ? publicImagePath(item.image_url) : null;
  const variantPhotoUrls = variant?.images?.length ? variant.images.map((photo) => photo.url) : [];
  const sharedPhotoUrls = item.images?.length
    ? item.images.filter((photo) => !photo.variant_id).map((photo) => photo.url)
    : [];
  const fallbackPhotoUrls = item.images?.length
    ? item.images.map((photo) => photo.url)
    : item.image_url
      ? [item.image_url]
      : [];
  const rawSources =
    variantPhotoUrls.length > 0 ? [...variantPhotoUrls, ...sharedPhotoUrls] : fallbackPhotoUrls;
  const sources = [
    ...new Set(rawSources.map(publicImagePath).filter((photo): photo is string => Boolean(photo))),
  ];
  const isSaved = engagement.user ? engagement.saved : saved.includes(item.id);
  function chooseVariant(id: string) {
    const next = item.variants.find((variant) => variant.id === id);
    const nextUnit = firstUnit(next);
    setSelected({ variantId: id, unitId: nextUnit?.id ?? '', quantity: firstQuantity(nextUnit) });
    setNegotiating(false);
  }
  let quoteError = '';
  if (quote.isError) {
    const status = isAxiosError(quote.error) ? quote.error.response?.status : undefined;
    quoteError =
      status === 409
        ? 'This quantity is unavailable. Try a smaller quantity or another option.'
        : status === 422
          ? 'This quantity does not match the minimum or allowed increment. Review the selling measure.'
          : 'Current price could not be loaded. Try again before adding or negotiating.';
  }
  return (
    <div className={styles.page}>
      <PlatformHeader storeContext={{ id: item.store.id, name: item.store.name }} />
      <main className={styles.main}>
        <nav className={styles.breadcrumbs} aria-label="Product breadcrumbs">
          <Link href="/">Marketplace</Link>
          <ChevronRight size={12} aria-hidden="true" />
          <Link href={storePath(item.store)}>{item.store.name}</Link>
          <ChevronRight size={12} aria-hidden="true" />
          <span>{item.name}</span>
        </nav>
        <div className={styles.layout}>
          <section className={styles.media} aria-label="Product photos and details">
            <ProductPhoto
              key={selected.variantId || 'default'}
              sources={sources}
              name={item.name}
            />
            <div className={styles.accordions}>
              <details open>
                <summary>Product description</summary>
                <p>
                  {item.description ||
                    'The merchant hasn’t added a description yet. Ask the store before ordering.'}
                </p>
              </details>
              <details>
                <summary>Details &amp; measurements</summary>
                <dl>
                  <div>
                    <dt>Category</dt>
                    <dd>{item.category || 'General'}</dd>
                  </div>
                  <div>
                    <dt>Sold as</dt>
                    <dd>{item.quantity_kind === 'measure' ? 'Measured goods' : 'Counted items'}</dd>
                  </div>
                  <div>
                    <dt>Price basis</dt>
                    <dd>
                      {item.price_basis_quantity} {item.base_unit}
                    </dd>
                  </div>
                  {Object.entries(item.attributes).map(([name, value]) => (
                    <div key={name}>
                      <dt>{name}</dt>
                      <dd>{value}</dd>
                    </div>
                  ))}
                </dl>
              </details>
              <details>
                <summary>Delivery, pickup &amp; buyer support</summary>
                <p>
                  Fulfilment availability, costs and timing are confirmed during checkout review.
                  Ask the store about product details and return terms before ordering.
                </p>
                <p>
                  A conversation or adding an item to your cart does not secure stock. Review your
                  final terms before payment.
                </p>
              </details>
            </div>
          </section>
          <section className={styles.purchase} aria-label="Choose your product selection">
            <Link className={styles.merchant} href={storePath(item.store)}>
              <span className={styles.avatar}>
                {publicImagePath(item.store.logo_url || '') && !logoError ? (
                  <Image
                    src={publicImagePath(item.store.logo_url || '')!}
                    alt={item.store.name}
                    width={42}
                    height={42}
                    loader={publicImageLoader}
                    className={styles.avatarImg}
                    onError={() => setLogoError(true)}
                  />
                ) : (
                  <Store size={22} aria-hidden="true" />
                )}
              </span>
              <span>
                <strong>{item.store.name}</strong>
                {item.store.location && <small>{item.store.location}</small>}
              </span>
              <ChevronRight size={18} aria-hidden="true" />
            </Link>
            <div className={styles.labels}>
              <span>{item.category || 'General'}</span>
              <span className={item.negotiable ? styles.negotiable : ''}>
                {item.negotiable ? 'Negotiable' : 'Fixed price'}
              </span>
            </div>
            <h1>{item.name}</h1>
            <div className={styles.listedPrice}>
              <strong>{money(variant?.asking_price_minor ?? item.asking_price_minor)}</strong>
              <span>
                per {item.price_basis_quantity} {item.base_unit}
              </span>
            </div>
            <p className={styles.caption}>
              Listed price · Delivery or collection costs confirmed separately.
            </p>
            <button
              type="button"
              className={styles.save}
              aria-pressed={isSaved}
              disabled={engagement.busy}
              onClick={() => {
                if (engagement.user) {
                  engagement.change('save', !isSaved);
                  return;
                }
                if (!isSaved) recordSignal(item.id, 'save');
                setSaved((ids) =>
                  isSaved ? ids.filter((id) => id !== item.id) : [...ids, item.id]
                );
              }}
            >
              <Bookmark size={18} fill={isSaved ? 'currentColor' : 'none'} aria-hidden="true" />
              {isSaved
                ? engagement.user
                  ? 'Saved to your account'
                  : 'Saved on this device'
                : 'Save for later'}
              <span className={styles.caption}>
                {engagement.user ? 'Private to your account' : 'Private to this device'}
              </span>
            </button>
            {engagement.error && (
              <InlineAlert as="p" role="alert">
                {engagement.error}
              </InlineAlert>
            )}
            {item.store.accepting_orders === false && (
              <p role="status" className={styles.info}>
                This store has paused online orders. You can still browse and ask questions.
              </p>
            )}
            <section className={styles.buyPanel}>
              <label className={styles.field}>
                Choose your option
                <CustomSelect
                  value={selected.variantId}
                  options={item.variants.map((variant) => ({
                    value: variant.id,
                    label: `${optionName(variant)}${variant.available ? '' : ' · Unavailable'}`,
                  }))}
                  onChange={(value) => chooseVariant(value)}
                  disabled={!item.variants.length}
                />
              </label>
              <div className={styles.formGrid}>
                <label className={styles.field}>
                  Selling measure
                  <CustomSelect
                    value={selected.unitId}
                    disabled={!variant?.units.length}
                    options={
                      variant?.units.map((unit) => ({
                        value: unit.id,
                        label: `${unit.name}${unit.available === false ? ' · Unavailable' : ''}`,
                      })) || []
                    }
                    onChange={(value) => {
                      const next = variant?.units.find((unit) => unit.id === value);

                      setSelected((current) => ({
                        ...current,
                        unitId: value,
                        quantity: firstQuantity(next),
                      }));

                      setNegotiating(false);
                    }}
                  />
                </label>
                <label className={styles.field}>
                  Quantity
                  <input
                    aria-label="Product quantity"
                    type="text"
                    inputMode="decimal"
                    autoComplete="off"
                    maxLength={30}
                    value={selected.quantity}
                    onChange={(event) => {
                      setSelected((current) => ({ ...current, quantity: event.target.value }));
                      setNegotiating(false);
                    }}
                  />
                </label>
              </div>
              {unit && (
                <div className={styles.measureInfo}>
                  <p>
                    Minimum {unit.minimum_order_quantity ?? unit.minimum_quantity} {unit.name} ·
                    increments of {unit.increment}
                  </p>
                  <p>
                    1 {unit.name} = {unit.base_units_per_unit} {item.base_unit}
                  </p>
                  {unit.description && <p>{unit.description}</p>}
                </div>
              )}
              <div
                className={styles.quote}
                role="region"
                aria-label="Selection total"
                aria-live="polite"
              >
                <span>
                  Selection total<small>Goods only</small>
                </span>
                <strong>{selection && quote.data ? money(quote.data.total_minor) : '—'}</strong>
                {selection && quote.data && (
                  <p>
                    {quote.data.quantity} {unit?.name} · {quote.data.base_quantity} {item.base_unit}
                  </p>
                )}
              </div>
              {!validQuantity && (
                <InlineAlert as="p" role="alert" className={styles.error}>
                  Enter a positive quantity with at most six decimal places.
                </InlineAlert>
              )}
              {canQuote && quote.isFetching && (
                <p role="status" className={styles.caption}>
                  Checking current price…
                </p>
              )}
              {quoteError && canQuote && (
                <InlineAlert as="p" role="alert" className={styles.error}>
                  {quoteError}{' '}
                  <button
                    type="button"
                    className={styles.textLink}
                    onClick={() => void quote.refetch()}
                  >
                    Try again
                  </button>
                </InlineAlert>
              )}
              {(!variant?.available || unit?.available === false || !unit) && (
                <p role="status" className={styles.info}>
                  This selection is currently unavailable. Choose another option or ask the store
                  about its next restock.
                </p>
              )}
              <div className={styles.actions}>
                {isOwnProduct ? (
                  <Link
                    href={`/add-product?id=${item.id}`}
                    className={styles.manageButton}
                    aria-label={`Manage ${item.name}`}
                  >
                    <Pencil size={16} aria-hidden="true" />
                    Manage listing
                  </Link>
                ) : (
                  <>
                    {item.negotiable ? (
                      <button
                        type="button"
                        className={styles.button}
                        disabled={!selection}
                        onClick={() => setNegotiating(true)}
                      >
                        <ChatIcon size={18} aria-hidden="true" />
                        Talk price with Marts
                      </button>
                    ) : (
                      <BuyNowButton
                        selection={selection ?? undefined}
                        buttonClassName={styles.button}
                      />
                    )}
                    {selection && (
                      <AddToCart
                        key={`${selection.variant_id}:${selection.unit_id}:${selection.quantity}`}
                        selection={selection}
                      />
                    )}
                  </>
                )}
              </div>
              {!isOwnProduct && (
                <Link className={styles.ask} href={`/messages?store_id=${item.store.id}`}>
                  <ChatIcon size={17} aria-hidden="true" />
                  Ask a product question
                </Link>
              )}
              <div className={styles.info}>
                {isOwnProduct ? (
                  'You own this listing. Update price, stock, or photos from your merchant workspace.'
                ) : (
                  <>
                    {item.negotiable
                      ? 'Talking price doesn’t commit you. Review an explicit deal summary before accepting.'
                      : 'This product has a fixed price. You can still ask the store questions.'}{' '}
                    Adding to your cart does not secure stock.
                  </>
                )}
              </div>
            </section>
            <div className={styles.safety}>
              <ShieldCheck size={19} aria-hidden="true" />
              <p>Review your option, quantity and final terms before payment.</p>
            </div>
          </section>
        </div>
        <section className={styles.related} aria-label={`More products from ${item.store.name}`}>
          <div className={styles.relatedHeading}>
            <div>
              <h2>More from this store</h2>
              <p className={styles.caption}>Only products from {item.store.name}.</p>
            </div>
            <Link className={styles.textLink} href={storePath(item.store)}>
              Visit store <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </div>
          {related.isPending && <ProductGridSkeleton />}
          {related.isError && (
            <InlineAlert as="p" role="alert">
              More products could not be loaded.{' '}
              <button
                type="button"
                className={styles.textLink}
                onClick={() => void related.refetch()}
              >
                Try again
              </button>
            </InlineAlert>
          )}
          {!related.isError &&
            related.data &&
            (related.data.length ? (
              <div className={styles.relatedGrid}>
                {related.data.map((product) => {
                  const image = product.image_url ? publicImagePath(product.image_url) : null;
                  return (
                    <Link
                      className={styles.relatedCard}
                      key={product.id}
                      href={`/product/${product.id}`}
                    >
                      {image ? (
                        <ManagedPhoto source={image} name={product.name} />
                      ) : (
                        <div className={styles.relatedPlaceholder}>
                          <Package size={30} aria-hidden="true" />
                        </div>
                      )}
                      <h3>{product.name}</h3>
                      <p className={styles.caption}>{product.category || 'General'}</p>
                    </Link>
                  );
                })}
              </div>
            ) : (
              <p className={styles.caption}>
                No other products are currently listed by this store.
              </p>
            ))}
        </section>
        <PublicReviews kind="product" targetId={item.id} />
        <Link href="/" className={styles.textLink}>
          Explore products <ArrowRight size={16} aria-hidden="true" />
        </Link>
      </main>
      <PlatformFooter />
      {!isOwnProduct && negotiating && selection && (
        <MakeOfferModal
          closeModal={() => setNegotiating(false)}
          storeId={item.store.id}
          storeName={item.store.name}
          productId={item.id}
          variantId={selection.variant_id}
          unitId={selection.unit_id}
          title={item.name}
          price={quote.data ? quote.data.total_minor / 100 : undefined}
          imageUrl={source ?? undefined}
          quantity={selection.quantity}
          unitName={unit?.name}
        />
      )}
    </div>
  );
}
