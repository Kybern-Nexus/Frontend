'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { CheckCircle2, MoreHorizontal, Pencil } from 'lucide-react';
import { ChatIcon, HeartIcon, SendIcon, BookmarkIcon } from '@/components/icon/FeedIcons';
import { useAuth } from '@/hooks/useAuth';
import { FeedProduct, FeedStore } from '@/lib/feed';
import { storePath } from '@/lib/store-url';
import { money } from '@/lib/fulfilment';
import { ReactNode } from 'react';
import FeedGallery from './FeedGallery';
import styles from './feed-post-card.module.css';
import { publicImagePath, publicImageLoader } from '@/components/media/product-image';
import ShareModal from '@/components/modal/ShareModal';

interface FeedPostCardProps {
  product: FeedProduct;
  imagePriority?: boolean;
  store: FeedStore;
  likeCount?: number;
  engagementBusy?: boolean;
  initialLiked?: boolean;
  initialSaved?: boolean;
  onLikeToggle?: (productId: string, liked: boolean) => void;
  onSaveToggle?: (productId: string, saved: boolean) => void;
  onShare?: (product: FeedProduct) => void;
  onNegotiate: () => void;
  cartAction: ReactNode;
  buyNowAction?: ReactNode;
  onSlideChange?: (index: number) => void;
  variantLabels?: string[];
  isOwnProduct?: boolean;
}

export default function FeedPostCard({
  product,
  imagePriority = false,
  store,
  likeCount,
  engagementBusy = false,
  initialLiked = false,
  initialSaved = false,
  onLikeToggle,
  onSaveToggle,
  onShare,
  onNegotiate,
  cartAction,
  buyNowAction,
  onSlideChange,
  variantLabels,
  isOwnProduct,
}: FeedPostCardProps) {
  const { user } = useAuth();
  const productStoreId = product.storeId || store.id;
  const ownListing =
    isOwnProduct ??
    Boolean(user?.store_id && productStoreId && String(user.store_id) === String(productStoreId));
  const liked = initialLiked;
  const saved = initialSaved;
  const [optionsOpen, setOptionsOpen] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const [shareModalOpen, setShareModalOpen] = useState(false);

  const captionText = product.caption || product.description || '';
  const isLongCaption = captionText.length > 130;
  const truncatedCaption = isLongCaption ? captionText.slice(0, 120).trimEnd() + '…' : captionText;

  const handleLike = () => {
    const nextLiked = !liked;
    if (onLikeToggle) onLikeToggle(product.id, nextLiked);
  };

  const handleSave = () => {
    const nextSaved = !saved;
    if (onSaveToggle) onSaveToggle(product.id, nextSaved);
  };

  const handleShare = () => {
    if (onShare) {
      onShare(product);
      return;
    }
    setShareModalOpen(true);
  };

  return (
    <article
      className="bg-[var(--surface)] border border-[var(--line)] rounded-2xl overflow-hidden transition-colors shadow-xs"
      aria-label={`Product post from ${store.name}`}
    >
      {/* Header */}
      <header className="flex items-center justify-between p-4 sm:px-5">
        <div className="flex items-center gap-3 min-w-0">
          <Link
            href={storePath(store)}
            className="w-9 h-9 rounded-full bg-[var(--peach)] text-[var(--orange)] font-bold flex items-center justify-center text-xs shrink-0 border border-[var(--line)] overflow-hidden hover:opacity-90 transition-opacity relative"
            aria-label={`${store.initials}: Visit ${store.name} storefront`}
          >
            {publicImagePath(store.logo_url || '') ? (
              <Image
                src={publicImagePath(store.logo_url || '')!}
                alt={store.name}
                width={36}
                height={36}
                loader={publicImageLoader}
                className="object-cover w-full h-full"
              />
            ) : (
              store.initials
            )}
          </Link>
          <div className="flex flex-col min-w-0 leading-tight">
            <Link
              href={storePath(store)}
              className="text-xs sm:text-sm font-bold text-[var(--ink)] hover:text-[var(--orange)] transition-colors flex items-center gap-1.5 truncate"
            >
              <span>{store.name}</span>
              {Boolean(store.verified) && (
                <CheckCircle2
                  className="w-3.5 h-3.5 text-emerald-500 inline shrink-0"
                  aria-label="Verified store"
                />
              )}
            </Link>
            <div className="text-[11px] text-[var(--muted)] flex items-center gap-1 truncate mt-0.5">
              <span>
                {(() => {
                  const parts = (store.location || '')
                    .split(',')
                    .map((s) => s.trim())
                    .filter(Boolean);
                  if (parts.length > 2) {
                    return Array.from(new Set(parts.slice(-2))).join(', ');
                  }
                  return store.location || 'Lagos, Nigeria';
                })()}
              </span>
            </div>
          </div>
        </div>

        {/* Options Menu Toggle */}
        <div className="relative">
          <button
            onClick={() => setOptionsOpen(!optionsOpen)}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-[var(--muted)] hover:text-[var(--ink)] hover:bg-[var(--peach)]/40 transition-colors"
            aria-label={`More options for ${product.name}`}
          >
            <MoreHorizontal className="w-5 h-5" />
          </button>

          {optionsOpen && (
            <div className="absolute right-0 top-9 z-20 w-48 rounded-xl bg-[var(--surface)] border border-[var(--line)] shadow-lg py-1.5 text-xs text-[var(--ink)]">
              <Link
                href={storePath(store)}
                className="block px-4 py-2 hover:bg-[var(--peach)]/50 transition-colors"
                onClick={() => setOptionsOpen(false)}
              >
                Visit this store
              </Link>
              <button
                onClick={() => {
                  setOptionsOpen(false);
                  handleShare();
                }}
                className="w-full text-left px-4 py-2 hover:bg-[var(--peach)]/50 transition-colors cursor-pointer"
              >
                Share product
              </button>
              <button
                onClick={() => {
                  setOptionsOpen(false);
                  handleSave();
                }}
                className="w-full text-left px-4 py-2 hover:bg-[var(--peach)]/50 transition-colors cursor-pointer"
              >
                {saved ? 'Remove from saved' : 'Save find'}
              </button>
            </div>
          )}
        </div>
      </header>

      {/* Media Carousel */}
      <FeedGallery
        product={product}
        priority={imagePriority}
        onSlideChange={onSlideChange}
        variantLabels={variantLabels}
      />

      {/* Post Body & Actions */}
      <div className="p-4 sm:px-5 pb-5">
        {/* Action icons bar */}
        <div className="flex items-center justify-between py-1">
          <div className="flex items-center gap-1 sm:gap-2">
            {/* Like */}
            <button
              onClick={handleLike}
              disabled={engagementBusy}
              className={`p-2 rounded-lg transition-colors cursor-pointer ${
                liked
                  ? 'text-[var(--orange)] fill-[var(--orange)]'
                  : 'text-[var(--ink)] hover:text-[var(--orange)]'
              }`}
              aria-label={`Like ${product.name}`}
              aria-pressed={liked}
            >
              <HeartIcon
                size={22}
                filled={liked}
                className="transition-transform active:scale-125"
              />
            </button>

            {/* Share */}
            <button
              onClick={handleShare}
              className="p-2 rounded-lg text-[var(--ink)] hover:text-[var(--orange)] transition-colors relative cursor-pointer"
              aria-label={`Share ${product.name}`}
            >
              <SendIcon size={22} />
            </button>
          </div>

          {/* Bookmark / Save */}
          <button
            onClick={handleSave}
            disabled={engagementBusy}
            className={`p-2 rounded-lg transition-colors cursor-pointer ${
              saved
                ? 'text-[var(--orange)] fill-[var(--orange)]'
                : 'text-[var(--ink)] hover:text-[var(--orange)]'
            }`}
            aria-label={saved ? 'Remove from saved' : 'Save for later'}
            aria-pressed={saved}
          >
            <BookmarkIcon
              size={22}
              filled={saved}
              className="transition-transform active:scale-125"
            />
          </button>
        </div>

        {/* Likes Count */}
        {likeCount !== undefined && (
          <p className="text-xs font-bold text-[var(--ink)] mt-1.5 mb-1.5">
            {`${likeCount} ${likeCount === 1 ? 'person likes' : 'people like'} this`}
          </p>
        )}

        {/* Caption */}
        <p className="text-xs sm:text-[13px] leading-relaxed text-[var(--ink)]">
          <Link
            href={storePath(store)}
            className="font-bold text-[var(--ink)] hover:underline mr-1.5"
          >
            {store.name}
          </Link>
          <span className="text-[var(--muted)]">
            {isLongCaption && !isExpanded ? truncatedCaption : captionText}
          </span>
          {isLongCaption && (
            <button
              type="button"
              onClick={() => setIsExpanded(!isExpanded)}
              aria-expanded={isExpanded}
              className="text-[var(--orange)] hover:underline font-semibold ml-1.5 text-xs inline-block cursor-pointer"
            >
              {isExpanded ? 'see less' : 'see more'}
            </button>
          )}
        </p>

        {/* Store reviews line if rating exists */}
        {store.rating && (
          <Link
            href={storePath(store)}
            className="block text-[11px] text-[var(--muted)] hover:text-[var(--orange)] transition-colors mt-1.5"
          >
            Store rating · {store.rating} / 5
          </Link>
        )}

        {/* Product Purchase & Negotiation Panel */}
        <div
          className={styles.productPanel}
          aria-label={ownListing ? `Manage ${product.name}` : `Purchase ${product.name}`}
        >
          <Link href={`/product/${product.id}`} className={styles.productInfo}>
            <h3 className={styles.productTitle}>{product.name}</h3>
            <div className={styles.priceRow}>
              <span className={styles.priceAmount}>
                {product.totalMinor === null ? 'Price unavailable' : money(product.totalMinor)}
              </span>
              <span className={styles.priceUnit}>/ {product.unit}</span>
              <span
                className={product.negotiable ? styles.priceTypeNegotiable : styles.priceTypeFixed}
              >
                {product.negotiable ? 'Negotiable' : 'Fixed price'}
              </span>
            </div>
          </Link>

          <div className={styles.purchaseActions}>
            {ownListing ? (
              <Link
                href={`/add-product?id=${product.id}`}
                className={styles.secondary}
                aria-label={`Manage ${product.name}`}
              >
                <Pencil size={14} className="shrink-0" aria-hidden="true" />
                <span>Manage listing</span>
              </Link>
            ) : (
              <>
                {product.negotiable ? (
                  <button
                    type="button"
                    onClick={onNegotiate}
                    disabled={!product.selection}
                    className={styles.secondary}
                    aria-label={`Talk price for ${product.name}`}
                  >
                    <span>Talk price</span>
                    <ChatIcon size={14} className="shrink-0" />
                  </button>
                ) : (
                  buyNowAction
                )}
                {cartAction}
              </>
            )}
          </div>
        </div>
      </div>

      <ShareModal
        isOpen={shareModalOpen}
        onClose={() => setShareModalOpen(false)}
        product={product}
        storeName={store.name}
      />
    </article>
  );
}
