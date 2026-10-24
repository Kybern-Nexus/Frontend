'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Heart,
  MessageSquare,
  Send,
  Bookmark,
  ShieldCheck,
  MoreHorizontal,
  ArrowRight,
  Check,
} from 'lucide-react';
import { FeedProduct, FeedStore, formatNaira } from '@/lib/sample-catalog';
import FeedGallery from './FeedGallery';

interface FeedPostCardProps {
  product: FeedProduct;
  store: FeedStore;
  initialLiked?: boolean;
  initialSaved?: boolean;
  onLikeToggle?: (productId: number | string, liked: boolean) => void;
  onSaveToggle?: (productId: number | string, saved: boolean) => void;
  onShare?: (product: FeedProduct) => void;
}

export default function FeedPostCard({
  product,
  store,
  initialLiked = false,
  initialSaved = false,
  onLikeToggle,
  onSaveToggle,
  onShare,
}: FeedPostCardProps) {
  const router = useRouter();
  const [liked, setLiked] = useState(initialLiked);
  const [likesCount, setLikesCount] = useState(product.likes + (initialLiked ? 1 : 0));
  const [saved, setSaved] = useState(initialSaved);
  const [copied, setCopied] = useState(false);
  const [optionsOpen, setOptionsOpen] = useState(false);

  const handleLike = () => {
    const nextLiked = !liked;
    setLiked(nextLiked);
    setLikesCount((prev) => (nextLiked ? prev + 1 : prev - 1));
    if (onLikeToggle) onLikeToggle(product.id, nextLiked);
  };

  const handleSave = () => {
    const nextSaved = !saved;
    setSaved(nextSaved);
    if (onSaveToggle) onSaveToggle(product.id, nextSaved);
  };

  const handleShare = async () => {
    if (onShare) {
      onShare(product);
      return;
    }
    const url = `${window.location.origin}/product/${product.id}`;
    if (navigator.clipboard) {
      try {
        await navigator.clipboard.writeText(url);
        setCopied(true);
        setTimeout(() => setCopied(false), 2500);
      } catch {
        // Fallback
      }
    }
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
            href={`/store/${store.id}`}
            className="w-9 h-9 rounded-full bg-[var(--peach)] text-[var(--orange)] font-bold flex items-center justify-center text-xs shrink-0 border border-[var(--line)] hover:opacity-90 transition-opacity"
            aria-label={`Visit ${store.name} storefront`}
          >
            {store.initials}
          </Link>
          <div className="flex flex-col min-w-0 leading-tight">
            <Link
              href={`/store/${store.id}`}
              className="text-xs sm:text-sm font-bold text-[var(--ink)] hover:text-[var(--orange)] transition-colors flex items-center gap-1.5 truncate"
            >
              <span>{store.name}</span>
              {store.verified && (
                <ShieldCheck
                  className="w-3.5 h-3.5 text-[var(--green)] inline shrink-0"
                  aria-label="Identity verified"
                />
              )}
            </Link>
            <div className="text-[11px] text-[var(--muted)] flex items-center gap-1 truncate mt-0.5">
              <span>{store.location}</span>
              <span aria-hidden="true">·</span>
              <span>2h ago</span>
              <span className="hidden sm:inline">· Sample post</span>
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
                href={`/store/${store.id}`}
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
      <FeedGallery product={product} />

      {/* Post Body & Actions */}
      <div className="p-4 sm:px-5 pb-5">
        {/* Action icons bar */}
        <div className="flex items-center justify-between py-1">
          <div className="flex items-center gap-1 sm:gap-2">
            {/* Like */}
            <button
              onClick={handleLike}
              className={`p-2 rounded-lg transition-colors cursor-pointer ${
                liked
                  ? 'text-[var(--orange)] fill-[var(--orange)]'
                  : 'text-[var(--ink)] hover:text-[var(--orange)]'
              }`}
              aria-label={`Like ${product.name}`}
              aria-pressed={liked}
            >
              <Heart
                className={`w-5 h-5 sm:w-6 sm:h-6 transition-transform active:scale-125 ${
                  liked ? 'fill-current' : ''
                }`}
              />
            </button>

            {/* Chat / Talk Price */}
            <Link
              href={`/messages?store=${store.id}&product=${product.id}`}
              className="p-2 rounded-lg text-[var(--ink)] hover:text-[var(--orange)] transition-colors cursor-pointer"
              aria-label={`Ask about ${product.name}`}
            >
              <MessageSquare className="w-5 h-5 sm:w-6 sm:h-6" />
            </Link>

            {/* Share */}
            <button
              onClick={handleShare}
              className="p-2 rounded-lg text-[var(--ink)] hover:text-[var(--orange)] transition-colors relative cursor-pointer"
              aria-label={`Share ${product.name}`}
            >
              <Send className="w-5 h-5 sm:w-6 sm:h-6" />
              {copied && (
                <span className="absolute -top-7 left-1/2 -translate-x-1/2 px-2 py-0.5 text-[10px] bg-black text-white rounded shadow-sm whitespace-nowrap animate-fade-in">
                  Link copied!
                </span>
              )}
            </button>
          </div>

          {/* Bookmark / Save */}
          <button
            onClick={handleSave}
            className={`p-2 rounded-lg transition-colors cursor-pointer ${
              saved
                ? 'text-[var(--orange)] fill-[var(--orange)]'
                : 'text-[var(--ink)] hover:text-[var(--orange)]'
            }`}
            aria-label={saved ? 'Remove from saved' : 'Save for later'}
            aria-pressed={saved}
          >
            <Bookmark
              className={`w-5 h-5 sm:w-6 sm:h-6 transition-transform active:scale-125 ${
                saved ? 'fill-current' : ''
              }`}
            />
          </button>
        </div>

        {/* Likes Count */}
        <p className="text-xs font-bold text-[var(--ink)] mt-1 mb-2">
          {likesCount} {likesCount === 1 ? 'person likes' : 'people like'} this
        </p>

        {/* Caption */}
        <p className="text-xs sm:text-[13px] leading-relaxed text-[var(--ink)]">
          <Link
            href={`/store/${store.id}`}
            className="font-bold text-[var(--ink)] hover:underline mr-1.5"
          >
            {store.name}
          </Link>
          <span className="text-[var(--muted)]">{product.caption || product.description}</span>
        </p>

        {/* Verified Reviews Link */}
        <Link
          href={`/store/${store.id}?tab=reviews`}
          className="inline-block text-xs text-[var(--muted)] hover:text-[var(--orange)] transition-colors py-2"
        >
          Read verified buyers’ feedback · {store.rating} / 5
        </Link>

        {/* Product Callout Card */}
        <div className="mt-2.5 p-3 sm:p-3.5 rounded-xl border border-[var(--line)] bg-[var(--paper)] flex items-center justify-between gap-3">
          <Link href={`/product/${product.id}`} className="min-w-0 flex flex-col gap-0.5 group">
            <strong className="text-xs sm:text-[13px] font-bold text-[var(--ink)] group-hover:text-[var(--orange)] transition-colors truncate">
              {product.name}
            </strong>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs sm:text-sm font-extrabold text-[var(--ink)]">
                {formatNaira(product.price)}
              </span>
              <span className="text-[10px] sm:text-xs text-[var(--muted)] font-normal">
                / {product.unit}
              </span>
              <span
                className={`text-[10px] font-semibold ${
                  product.negotiable ? 'text-[var(--orange)]' : 'text-[var(--muted)]'
                }`}
              >
                {product.negotiable ? 'Negotiable' : 'Fixed price'}
              </span>
            </div>
          </Link>

          {/* Action button */}
          {product.negotiable ? (
            <Link
              href={`/messages?store=${store.id}&product=${product.id}`}
              className="px-3.5 py-2 rounded-lg text-xs font-semibold bg-[var(--action-bg)] hover:bg-[var(--orange-hover)] text-[var(--action-text)] shrink-0 flex items-center gap-1.5 transition-colors shadow-xs"
            >
              <span>Talk price</span>
              <MessageSquare className="w-3.5 h-3.5" />
            </Link>
          ) : (
            <Link
              href={`/product/${product.id}`}
              className="px-3.5 py-2 rounded-lg text-xs font-semibold border border-[var(--line-strong)] hover:border-[var(--ink)] text-[var(--ink)] bg-[var(--surface)] shrink-0 flex items-center gap-1.5 transition-colors"
            >
              <span>View item</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          )}
        </div>
      </div>
    </article>
  );
}
