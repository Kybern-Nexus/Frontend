'use client';

import React, { useState, useRef } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { ChatIcon } from '@/components/icon/FeedIcons';
import { FeedProduct } from '@/lib/feed';

interface FeedGalleryProps {
  product: FeedProduct;
  priority?: boolean;
  onSlideChange?: (index: number) => void;
  variantLabels?: string[];
}

export default function FeedGallery({
  product,
  priority = false,
  onSlideChange,
  variantLabels,
}: FeedGalleryProps) {
  const images =
    product.images && product.images.length > 0
      ? product.images
      : [product.image || '/assets/product-placeholder.svg'];

  const [currentIndex, setCurrentIndex] = useState(0);
  const [failedImages, setFailedImages] = useState<Record<number, boolean>>({});
  const trackRef = useRef<HTMLDivElement>(null);

  const scrollToIndex = (index: number) => {
    const nextIndex = Math.max(0, Math.min(images.length - 1, index));
    setCurrentIndex(nextIndex);
    onSlideChange?.(nextIndex);
    if (trackRef.current) {
      trackRef.current.scrollTo({
        left: nextIndex * trackRef.current.clientWidth,
        behavior: 'smooth',
      });
    }
  };

  const handleScroll = () => {
    if (trackRef.current) {
      const scrollPos = trackRef.current.scrollLeft;
      const width = trackRef.current.clientWidth;
      if (width > 0) {
        const newIndex = Math.round(scrollPos / width);
        if (newIndex !== currentIndex) {
          setCurrentIndex(newIndex);
          onSlideChange?.(newIndex);
        }
      }
    }
  };

  return (
    <div
      className="relative overflow-hidden bg-[var(--paper)] select-none group"
      role="region"
      aria-roledescription="carousel"
      aria-label={`${product.name} images`}
    >
      {/* Scroll track */}
      <div
        ref={trackRef}
        onScroll={handleScroll}
        className="flex overflow-x-auto snap-x snap-mandatory scrollbar-none aspect-[1.15] overscroll-x-contain"
        tabIndex={0}
        aria-label="Scroll product images"
      >
        {images.map((src, i) => {
          const isPlaceholder = !src || src.includes('product-placeholder') || failedImages[i];

          return (
            <Link
              key={i}
              href={`/product/${product.id}`}
              className="flex-[0_0_100%] w-full min-w-0 relative overflow-hidden snap-start block"
              aria-label={
                isPlaceholder
                  ? undefined
                  : `View ${product.name}, image ${i + 1} of ${images.length}`
              }
            >
              <div className="w-full h-full relative">
                {isPlaceholder ? (
                  <div className="w-full h-full flex flex-col items-center justify-center bg-[var(--surface)] text-[var(--muted)] p-6 select-none border border-[var(--line)]">
                    <div className="w-[90px] h-[75px] rounded-[18px] border-2 border-[var(--line-strong)]/60 flex flex-col items-center justify-center mb-3 relative">
                      <div className="w-3.5 h-3.5 rounded-full border-2 border-[var(--line-strong)]/60 absolute top-3 left-4" />
                      <svg
                        className="w-12 h-7 text-[var(--line-strong)]/60 stroke-current fill-none stroke-2 absolute bottom-2"
                        viewBox="0 0 48 24"
                      >
                        <path d="M4 20 L16 8 L24 16 L32 10 L44 20" />
                      </svg>
                    </div>
                    <span className="sr-only">View {product.name}. </span>
                    <p className="text-sm font-bold text-[var(--ink)]">Product photo unavailable</p>
                    <p className="text-xs text-[var(--muted)] mt-1">
                      Ask the store for more details
                    </p>
                  </div>
                ) : (
                  <Image
                    src={src}
                    loading={priority && i === 0 ? 'eager' : 'lazy'}
                    fetchPriority={priority && i === 0 ? 'high' : 'auto'}
                    loader={
                      src.startsWith('/api/v1/media/public/')
                        ? ({ src, width }) =>
                            src.replace(
                              /\/(320|768|1600)\.webp$/,
                              `/${width <= 0 ? 1600 : width <= 320 ? 320 : width <= 768 ? 768 : 1600}.webp`
                            )
                        : undefined
                    }
                    onError={() => setFailedImages((prev) => ({ ...prev, [i]: true }))}
                    alt={`${product.name} — photo ${i + 1}`}
                    fill
                    sizes="(max-width: 768px) 100vw, 590px"
                    className="object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                  />
                )}
              </div>
            </Link>
          );
        })}
      </div>

      {/* Category Pill */}
      <span className="absolute top-3.5 left-4 z-10 px-3 py-1 text-[11px] font-semibold rounded-full bg-[#161a18]/85 text-white backdrop-blur-md border border-white/15 shadow-xs pointer-events-none capitalize">
        {product.category}
      </span>

      {/* Active Variant Pill (when swiping across variant covers) */}
      {variantLabels && variantLabels[currentIndex] ? (
        <span className="absolute bottom-3.5 left-4 z-10 px-2.5 py-1 text-[11px] font-semibold rounded-full bg-[#161a18]/85 text-white backdrop-blur-md border border-white/15 shadow-xs pointer-events-none max-w-[60%] truncate">
          {variantLabels[currentIndex]}
        </span>
      ) : null}

      {/* Multiple Photos Controls */}
      {images.length > 1 && (
        <>
          {/* Photo Counter */}
          <span className="absolute top-3.5 right-4 z-10 px-2.5 py-1 text-[10px] font-medium rounded-full bg-black/60 text-white backdrop-blur-xs pointer-events-none">
            {currentIndex + 1} / {images.length}
          </span>

          {/* Prev Arrow */}
          <button
            onClick={() => scrollToIndex(currentIndex - 1)}
            disabled={currentIndex === 0}
            className="absolute left-3 top-1/2 -translate-y-1/2 z-10 w-9 h-9 rounded-full bg-[var(--surface)]/90 text-[var(--ink)] border border-[var(--line)] shadow-md flex items-center justify-center disabled:opacity-0 disabled:pointer-events-none transition-all hover:bg-[var(--surface)] hover:scale-105"
            aria-label="Previous product image"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>

          {/* Next Arrow */}
          <button
            onClick={() => scrollToIndex(currentIndex + 1)}
            disabled={currentIndex === images.length - 1}
            className="absolute right-3 top-1/2 -translate-y-1/2 z-10 w-9 h-9 rounded-full bg-[var(--surface)]/90 text-[var(--ink)] border border-[var(--line)] shadow-md flex items-center justify-center disabled:opacity-0 disabled:pointer-events-none transition-all hover:bg-[var(--surface)] hover:scale-105"
            aria-label="Next product image"
          >
            <ChevronRight className="w-5 h-5" />
          </button>

          {/* Dots */}
          <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-10 flex gap-1.5 px-2 py-1 rounded-full bg-[var(--surface)]/80 backdrop-blur-xs border border-[var(--line)]">
            {images.map((_, i) => (
              <button
                key={i}
                onClick={() => scrollToIndex(i)}
                aria-label={`Show image ${i + 1}`}
                aria-current={currentIndex === i}
                className={`rounded-full transition-all ${
                  currentIndex === i
                    ? 'w-4 h-1.5 bg-[var(--orange)]'
                    : 'w-1.5 h-1.5 bg-[var(--line-strong)] hover:bg-[var(--orange)]/60'
                }`}
              />
            ))}
          </div>
        </>
      )}

      {/* Negotiable Badge - Only rendered when product is negotiable */}
      {product.negotiable && (
        <div className="absolute bottom-4 left-4 z-10 px-3 py-1.5 rounded-lg bg-[#161a18]/90 text-white backdrop-blur-md border border-white/15 shadow-xs flex items-center gap-2 text-xs font-semibold pointer-events-none">
          <ChatIcon size={14} className="text-white/90 shrink-0" />
          <span>A little room to talk price</span>
        </div>
      )}
    </div>
  );
}
