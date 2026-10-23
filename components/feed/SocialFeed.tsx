'use client';

import React, { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import {
  Sparkles,
  Clock,
  MapPin,
  SlidersHorizontal,
  ChevronDown,
  ArrowRight,
  Check,
  Search,
  Store,
} from 'lucide-react';
import {
  APPROVED_STORES,
  FEED_CATEGORIES,
  INITIAL_FEED_PRODUCTS,
  FeedProduct,
  FeedStore,
} from '@/lib/sample-catalog';
import FeedRail from './FeedRail';
import FeedPostCard from './FeedPostCard';
import FeedDiscoveryRail from './FeedDiscoveryRail';
import FeedPreferencesModal from './FeedPreferencesModal';

interface SocialFeedProps {
  initialQuery?: string;
}

export default function SocialFeed({ initialQuery = '' }: SocialFeedProps) {
  const [products, setProducts] = useState<FeedProduct[]>(INITIAL_FEED_PRODUCTS);
  const [stores, setStores] = useState<FeedStore[]>(APPROVED_STORES);
  const [category, setCategory] = useState<string>('All finds');
  const [feedView, setFeedView] = useState<'For you' | 'Latest'>('For you');
  const [query, setQuery] = useState<string>(initialQuery);
  const [locationLabel] = useState<string>('Lagos, Nigeria');
  const [preferencesOpen, setPreferencesOpen] = useState(false);

  // Liked & Saved state stored in localStorage
  const [likedIds, setLikedIds] = useState<(number | string)[]>([]);
  const [savedIds, setSavedIds] = useState<(number | string)[]>([]);

  useEffect(() => {
    try {
      const storedLikes = localStorage.getItem('martsplaza-liked');
      if (storedLikes) setLikedIds(JSON.parse(storedLikes));
      const storedSaved = localStorage.getItem('martsplaza-saved');
      if (storedSaved) setSavedIds(JSON.parse(storedSaved));
    } catch {
      // Ignore storage errors
    }
  }, []);

  // Sync external search query
  useEffect(() => {
    setQuery(initialQuery);
  }, [initialQuery]);

  // Fetch real backend products if available
  useEffect(() => {
    async function loadBackendProducts() {
      try {
        const params = new URLSearchParams();
        if (query) params.set('q', query);
        if (category !== 'All finds') params.set('category', category);

        const res = await fetch(`/api/v1/search/products?${params.toString()}`);
        if (!res.ok) return;
        const data = await res.json();
        if (data.items && Array.isArray(data.items) && data.items.length > 0) {
          const apiProducts: FeedProduct[] = data.items.map((item: any) => ({
            id: item.id,
            name: item.name,
            storeId: item.store?.id || 1,
            price: (item.asking_price_minor || 0) / 100,
            stock: item.stock_quantity ?? 10,
            category: item.category || 'General',
            image: item.image_url || '/assets/product-placeholder.svg',
            images: item.image_url ? [item.image_url] : [],
            negotiable: item.price_policy === 'NEGOTIABLE' || true,
            likes: 12,
            description: item.description || item.name,
            caption: item.description || `Fresh addition from ${item.store?.name || 'MartsPlaza'}.`,
            variants: [],
            unit: item.base_unit || 'item',
          }));

          // Merge without duplicates
          setProducts((prev) => {
            const existingIds = new Set(apiProducts.map((p) => p.id));
            const retained = prev.filter((p) => !existingIds.has(p.id));
            return [...apiProducts, ...retained];
          });
        }
      } catch {
        // Fall back gracefully to sample catalog
      }
    }
    loadBackendProducts();
  }, [category, query]);

  const handleLikeToggle = (productId: number | string, isLiked: boolean) => {
    setLikedIds((prev) => {
      const next = isLiked ? [...prev, productId] : prev.filter((id) => id !== productId);
      try {
        localStorage.setItem('martsplaza-liked', JSON.stringify(next));
      } catch {}
      return next;
    });
  };

  const handleSaveToggle = (productId: number | string, isSaved: boolean) => {
    setSavedIds((prev) => {
      const next = isSaved ? [...prev, productId] : prev.filter((id) => id !== productId);
      try {
        localStorage.setItem('martsplaza-saved', JSON.stringify(next));
      } catch {}
      return next;
    });
  };

  const getStoreForProduct = (storeId: number | string): FeedStore => {
    const found = stores.find((s) => s.id === storeId);
    if (found) return found;
    return {
      id: storeId,
      name: 'MartsPlaza Merchant',
      initials: 'MM',
      location: 'Lagos, Nigeria',
      description: 'Verified merchant store on MartsPlaza.',
      address: 'Lagos, Nigeria',
      rating: '4.8',
      reviews: 12,
      verified: true,
    };
  };

  // Filter and sort products
  const filteredProducts = useMemo(() => {
    let result = products.filter((p) => {
      const matchesCategory =
        category === 'All finds' || p.category.toLowerCase() === category.toLowerCase();
      const s = getStoreForProduct(p.storeId);
      const matchesQuery =
        !query ||
        `${p.name} ${p.category} ${s.name} ${p.description || ''}`
          .toLowerCase()
          .includes(query.toLowerCase());
      return matchesCategory && matchesQuery;
    });

    if (feedView === 'Latest') {
      result = [...result].reverse();
    }

    return result;
  }, [products, category, query, feedView, stores]);

  return (
    <>
      <main className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 grid grid-cols-1 md:grid-cols-[180px_minmax(0,1fr)] lg:grid-cols-[190px_minmax(0,590px)_minmax(220px,280px)] gap-6 lg:gap-8 justify-center items-start">
        {/* Left Rail */}
        <FeedRail currentCategory={category} onSelectCategory={setCategory} />

        {/* Center Feed Column */}
        <section className="min-w-0 w-full">
          {/* Seller Invitation Banner */}
          <Link
            href="/user-type"
            className="flex items-center justify-between gap-4 p-4 sm:p-5 rounded-2xl bg-[var(--peach)] border border-[var(--line-strong)]/30 mb-6 hover:border-[var(--orange)] transition-colors group"
          >
            <div className="min-w-0">
              <strong className="text-sm sm:text-base font-bold text-[var(--ink)] block">
                Your products. Your own store.
              </strong>
              <small className="text-xs text-[var(--muted)] block mt-1">
                Reach new customers across Nigeria on MartsPlaza.
              </small>
            </div>
            <span className="px-3.5 py-2 rounded-lg text-xs font-semibold bg-[var(--action-bg)] hover:bg-[var(--orange-hover)] text-[var(--action-text)] shrink-0 flex items-center gap-1.5 transition-colors shadow-xs">
              Open a store <ArrowRight className="w-3.5 h-3.5" />
            </span>
          </Link>

          {/* Heading */}
          <div className="flex items-start justify-between gap-4 mb-5">
            <div>
              <span className="text-[10px] uppercase tracking-[1.4px] font-bold text-[var(--orange)] block mb-1">
                Good finds. Real connections.
              </span>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-[var(--ink)] tracking-tight">
                Your daily dose of good finds.
              </h1>
              <p className="text-xs text-[var(--muted)] mt-1.5">
                Discover products. Meet stores. Find your next favourite.
              </p>
            </div>
            <button
              onClick={() => setPreferencesOpen(true)}
              className="p-2 rounded-xl text-[var(--muted)] hover:text-[var(--ink)] hover:bg-[var(--peach)]/40 border border-[var(--line)] transition-colors shrink-0"
              aria-label="Feed preferences"
            >
              <SlidersHorizontal className="w-4 h-4" />
            </button>
          </div>

          {/* Switches: Feed tabs + Location picker */}
          <div className="flex items-center justify-between gap-4 border-b border-[var(--line)] mb-4">
            <div className="flex gap-6" role="group" aria-label="Feed order">
              <button
                onClick={() => setFeedView('For you')}
                aria-pressed={feedView === 'For you'}
                className={`flex items-center gap-2 py-3 text-xs font-semibold border-b-2 transition-colors cursor-pointer ${
                  feedView === 'For you'
                    ? 'border-[var(--orange)] text-[var(--orange)] font-bold'
                    : 'border-transparent text-[var(--muted)] hover:text-[var(--ink)]'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>For you</span>
              </button>
              <button
                onClick={() => setFeedView('Latest')}
                aria-pressed={feedView === 'Latest'}
                className={`flex items-center gap-2 py-3 text-xs font-semibold border-b-2 transition-colors cursor-pointer ${
                  feedView === 'Latest'
                    ? 'border-[var(--orange)] text-[var(--orange)] font-bold'
                    : 'border-transparent text-[var(--muted)] hover:text-[var(--ink)]'
                }`}
              >
                <Clock className="w-3.5 h-3.5" />
                <span>Latest</span>
              </button>
            </div>

            <button
              className="flex items-center gap-1.5 text-xs text-[var(--muted)] hover:text-[var(--ink)] transition-colors"
              aria-label="Select location"
            >
              <MapPin className="w-3.5 h-3.5 text-[var(--orange)]" />
              <span>{locationLabel}</span>
              <ChevronDown className="w-3 h-3" />
            </button>
          </div>

          {/* Mobile Category Chips (visible on small screens) */}
          <div className="md:hidden flex gap-2 overflow-x-auto pb-3 mb-4 scrollbar-none">
            {FEED_CATEGORIES.map(({ label }) => {
              const isActive = category === label;
              return (
                <button
                  key={label}
                  onClick={() => setCategory(label)}
                  className={`px-3 py-1.5 rounded-full text-xs whitespace-nowrap border shrink-0 transition-colors ${
                    isActive
                      ? 'bg-[var(--orange)] text-[var(--action-text)] border-[var(--orange)] font-bold'
                      : 'bg-[var(--surface)] text-[var(--ink)] border-[var(--line)]'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>

          {/* Search Result Bar */}
          {query && (
            <div className="flex items-center justify-between gap-4 p-3 rounded-xl bg-[var(--peach)] text-xs text-[var(--ink)] mb-4 border border-[var(--line)]">
              <span>
                Showing product posts for “<strong className="font-bold">{query}</strong>”
              </span>
              <button
                onClick={() => setQuery('')}
                className="text-[var(--orange)] font-bold hover:underline cursor-pointer"
              >
                Clear search
              </button>
            </div>
          )}

          {/* Feed Post Cards */}
          <div className="flex flex-col gap-6">
            {filteredProducts.map((p) => {
              const s = getStoreForProduct(p.storeId);
              return (
                <FeedPostCard
                  key={p.id}
                  product={p}
                  store={s}
                  initialLiked={likedIds.includes(p.id)}
                  initialSaved={savedIds.includes(p.id)}
                  onLikeToggle={handleLikeToggle}
                  onSaveToggle={handleSaveToggle}
                />
              );
            })}

            {/* Empty state */}
            {filteredProducts.length === 0 && (
              <div className="p-8 sm:p-12 text-center rounded-2xl bg-[var(--surface)] border border-[var(--line)]">
                <div className="w-12 h-12 rounded-full bg-[var(--peach)] text-[var(--orange)] flex items-center justify-center mx-auto mb-3">
                  <Search className="w-6 h-6" />
                </div>
                <h3 className="text-base font-bold text-[var(--ink)]">
                  No matching posts just yet
                </h3>
                <p className="text-xs text-[var(--muted)] mt-1.5 max-w-xs mx-auto">
                  Try another interest category or clear your search term.
                </p>
                <button
                  onClick={() => {
                    setCategory('All finds');
                    setQuery('');
                  }}
                  className="mt-4 px-4 py-2 rounded-xl text-xs font-semibold bg-[var(--action-bg)] text-[var(--action-text)] hover:bg-[var(--orange-hover)] transition-colors cursor-pointer"
                >
                  Show all finds
                </button>
              </div>
            )}

            {/* Feed End */}
            {filteredProducts.length > 0 && (
              <div className="text-center py-10 px-4 text-[var(--muted)] border-t border-[var(--line)] mt-4">
                <div className="w-9 h-9 rounded-full bg-[var(--lime)] text-[var(--paper)] flex items-center justify-center mx-auto mb-3 shadow-xs">
                  <Check className="w-5 h-5 text-black stroke-[2.5]" />
                </div>
                <h3 className="text-sm font-bold text-[var(--ink)]">
                  You’re all caught up with this sample feed.
                </h3>
                <p className="text-xs text-[var(--muted)] mt-1">
                  New product posts will appear here in the live experience.
                </p>
                <button
                  onClick={() => setPreferencesOpen(true)}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--orange)] hover:underline mt-2.5 cursor-pointer"
                >
                  Make the feed feel more like you <ArrowRight className="w-3 h-3" />
                </button>
              </div>
            )}
          </div>
        </section>

        {/* Right Discovery Rail */}
        <FeedDiscoveryRail />
      </main>

      {/* Preferences Modal */}
      <FeedPreferencesModal
        isOpen={preferencesOpen}
        onClose={() => setPreferencesOpen(false)}
        currentCategory={category}
        onSelectCategory={setCategory}
      />
    </>
  );
}
