'use client';

import React, { useState, useRef } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { MessageSquare, ChevronLeft, ChevronRight } from 'lucide-react';
import { FeedProduct } from '@/lib/feed';

interface FeedGalleryProps {
  product: FeedProduct;
}

export default function FeedGallery({ product }: FeedGalleryProps) {
  const images =
    product.images && product.images.length > 0
      ? product.images
      : [product.image || '/assets/product-placeholder.svg'];

  const [currentIndex, setCurrentIndex] = useState(0);
  const trackRef = useRef<HTMLDivElement>(null);

  const scrollToIndex = (index: number) => {
    const nextIndex = Math.max(0, Math.min(images.length - 1, index));
    setCurrentIndex(nextIndex);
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
        {images.map((src, i) => (
          <Link
            key={i}
            href={`/product/${product.id}`}
            className="flex-[0_0_100%] w-full min-w-0 relative overflow-hidden snap-start block"
            aria-label={`View ${product.name}, image ${i + 1} of ${images.length}`}
          >
            <div className="w-full h-full relative">
              <Image
                src={src}
                loader={
                  src.startsWith('/api/v1/media/public/')
                    ? ({ src, width }) =>
                        src.replace(
                          /\/(320|768|1600)\.webp$/,
                          `/${width <= 320 ? 320 : width <= 768 ? 768 : 1600}.webp`
                        )
                    : undefined
                }
                alt={`${product.name} — photo ${i + 1}`}
                fill
                sizes="(max-width: 768px) 100vw, 590px"
                className="object-cover transition-transform duration-300 group-hover:scale-[1.02]"
              />
            </div>
          </Link>
        ))}
      </div>

      {/* Category Pill */}
      <span className="absolute top-3.5 left-4 z-10 px-3 py-1 text-[11px] font-semibold rounded-full bg-[var(--surface)]/85 text-[var(--ink)] backdrop-blur-md border border-[var(--line)] shadow-xs pointer-events-none">
        {product.category}
      </span>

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

      {/* Negotiable Badge */}
      {product.negotiable && (
        <div className="absolute bottom-4 left-4 z-10 px-3 py-1.5 rounded-lg bg-[var(--surface)]/90 text-[var(--ink)] backdrop-blur-md border border-[var(--line)] shadow-xs flex items-center gap-1.5 text-xs font-semibold pointer-events-none">
          <MessageSquare className="w-3.5 h-3.5 text-[var(--orange)]" />
          <span>A little room to talk price</span>
        </div>
      )}
    </div>
  );
}
