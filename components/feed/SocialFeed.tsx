'use client';

import { InlineAlert } from '@/components/ui/inline-alert';
import React, { useState, useMemo } from 'react';
import Link from 'next/link';
import {
  Sparkles,
  Clock,
  MapPin,
  SlidersHorizontal,
  ChevronDown,
  ArrowRight,
  ArrowUp,
  Bell,
  Check,
  Search,
  ShoppingCart,
  Store,
} from 'lucide-react';
import { ChatIcon } from '@/components/icon/FeedIcons';
import type { FeedStore } from '@/lib/feed';
import type { PublicProduct } from '@/hooks/usePublicCatalog';
import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import api from '@/config/axiosConfig';
import { isAxiosError } from 'axios';
import LiveFeedPost from './LiveFeedPost';
import { useLocalFinds } from '@/lib/local-finds';
import FeedRail from './FeedRail';
import FeedDiscoveryRail from './FeedDiscoveryRail';
import FeedPreferencesModal from './FeedPreferencesModal';
import { useDiscoveryPreferences } from '@/lib/discovery-preferences';
import { useAuth } from '@/hooks/useAuth';
import { useUpgradeToSeller } from '@/hooks/useUpgradeToSeller';
import { useUnreadConversations } from '@/hooks/useUnreadConversations';
import { useUnreadNotifications } from '@/hooks/useUnreadNotifications';

interface SocialFeedProps {
  initialQuery?: string;
  storeId?: string;
  savedOnly?: boolean;
  onQueryChange?: (query: string) => void;
}

export default function SocialFeed({
  initialQuery = '',
  storeId,
  savedOnly = false,
  onQueryChange,
}: SocialFeedProps) {
  const { user } = useAuth();
  const sellerUpgrade = useUpgradeToSeller();
  const isHomepageFeed = !storeId && !savedOnly;
  const { unreadCount: unreadConversations } = useUnreadConversations();
  const { unreadCount: unreadNotifications } = useUnreadNotifications();
  const cartQuery = useQuery({
    queryKey: ['cart'],
    queryFn: async () => {
      const response = await api.get<{ item_count?: number; items?: unknown[] }>(
        '/api/v1/commerce/cart'
      );
      return response.data;
    },
    enabled: Boolean(user) && isHomepageFeed,
    retry: false,
    staleTime: 30_000,
  });
  const cartCount =
    typeof cartQuery.data?.item_count === 'number'
      ? cartQuery.data.item_count
      : Array.isArray(cartQuery.data?.items)
        ? cartQuery.data.items.length
        : 0;
  const [category, setCategory] = useState<string>('All finds');
  const [feedView, setFeedView] = useState<'For you' | 'Latest'>(storeId ? 'Latest' : 'For you');
  const query = initialQuery;
  const setQuery = (value: string) => onQueryChange?.(value);
  const discovery = useDiscoveryPreferences();
  const locationLabel = storeId ? 'This store' : discovery.locationLabel;
  const [preferencesOpen, setPreferencesOpen] = useState(false);

  const categoryChips = [
    { label: 'All finds' },
    { label: 'Fashion' },
    { label: 'Home & living' },
    { label: 'Electronics' },
    { label: 'Food & groceries' },
    { label: 'Beauty' },
    { label: 'Books & more' },
  ];

  const [likedIds, setLikedIds] = useLocalFinds('martsplaza-liked');
  const [savedIds, setSavedIds] = useLocalFinds('martsplaza-saved');
  const catalog = useInfiniteQuery({
    queryKey: [
      'social-feed',
      user?.id ?? 'guest',
      discovery.identityKey,
      query,
      category,
      storeId,
      savedOnly,
      savedOnly ? savedIds : [],
      feedView,
      !storeId && !savedOnly ? discovery.prefs : null,
    ],
    enabled: savedOnly || Boolean(storeId) || discovery.ready,
    initialPageParam: 1,
    // Keep at most 100 product cards in memory/DOM, with explicit backwards access.
    maxPages: 5,
    gcTime: 60000,
    queryFn: async ({ pageParam, signal }) =>
      savedOnly
        ? await (async () => {
            const ids = user
              ? (
                  await api.get<{ items: { product_id: string }[] }>('/api/v1/engagement/me', {
                    params: { kind: 'save', page: pageParam, size: 20 },
                    signal,
                  })
                ).data.items.map((row) => row.product_id)
              : savedIds.slice((pageParam - 1) * 20, pageParam * 20);
            const items = (
              await Promise.all(
                ids.map(async (id) => {
                  try {
                    return (
                      await api.get<PublicProduct>(`/api/v1/catalog/products/${id}`, { signal })
                    ).data;
                  } catch (error) {
                    if (isAxiosError(error) && error.response?.status === 404) return null;
                    throw error;
                  }
                })
              )
            ).filter((product): product is PublicProduct => Boolean(product));
            return { items, hasMore: user ? ids.length === 20 : pageParam * 20 < savedIds.length };
          })()
        : (
            await api.get<{ items: PublicProduct[]; personalized: boolean }>(
              '/api/v1/discovery/products',
              {
                signal,
                params: {
                  page: pageParam,
                  size: 20,
                  store_id: storeId,
                  q: query || undefined,
                  category: category === 'All finds' ? undefined : category,
                  mode: feedView === 'Latest' || storeId ? 'latest' : 'for_you',
                  ...(!storeId && !discovery.isAuthenticated
                    ? {
                        location:
                          discovery.prefs.latitude !== null
                            ? undefined
                            : (discovery.prefs.location ?? ''),
                        state: discovery.prefs.state || undefined,
                        latitude: discovery.prefs.latitude ?? undefined,
                        longitude: discovery.prefs.longitude ?? undefined,
                        radius_km:
                          discovery.prefs.latitude !== null ? discovery.prefs.radius_km : undefined,
                        interests: discovery.prefs.interests,
                        personalization_enabled: discovery.prefs.personalization_enabled,
                      }
                    : {}),
                },
                paramsSerializer: { indexes: null },
              }
            )
          ).data,
    getNextPageParam: (last, _pages, lastPage) =>
      lastPage < 100 && ('hasMore' in last ? last.hasMore : last.items.length === 20)
        ? lastPage + 1
        : undefined,
    getPreviousPageParam: (_first, _pages, firstPage) =>
      firstPage > 1 ? firstPage - 1 : undefined,
    retry: false,
  });
  const products = useMemo(
    () =>
      catalog.isError || (!savedOnly && !storeId && !discovery.ready)
        ? []
        : [
            ...new Map(
              (catalog.data?.pages.flatMap((p) => p.items) || []).map((p) => [p.id, p])
            ).values(),
          ],
    [catalog.data, catalog.isError, savedOnly, storeId, discovery.ready]
  );
  const stores = useMemo<FeedStore[]>(
    () => [
      ...new Map(
        products.map((p) => [
          p.store.id,
          {
            id: p.store.id,
            name: p.store.name,
            initials: p.store.name
              .split(/\s+/)
              .map((w) => w[0])
              .slice(0, 2)
              .join('')
              .toUpperCase(),
            location: p.store.location || 'Location not provided',
            logo_url: p.store.logo_url,
            verified: Boolean(
              p.store.verification_state === 'verified' ||
              p.store.is_verified === true ||
              p.store.verified === true
            ),
          },
        ])
      ).values(),
    ],
    [products]
  );
  const handleLikeToggle = (productId: string, isLiked: boolean) => {
    if (isLiked) discovery.recordSignal(productId, 'like');
    setLikedIds((prev) => {
      const next = isLiked ? [...prev, productId] : prev.filter((id) => id !== productId);
      return next;
    });
  };

  const handleSaveToggle = (productId: string, isSaved: boolean) => {
    if (isSaved) discovery.recordSignal(productId, 'save');
    setSavedIds((prev) => {
      const next = isSaved ? [...prev, productId] : prev.filter((id) => id !== productId);
      return next;
    });
  };

  const filteredProducts = savedOnly
    ? products.filter(
        (p) =>
          (Boolean(user) || savedIds.includes(p.id)) &&
          (!query || `${p.name} ${p.description}`.toLowerCase().includes(query.toLowerCase())) &&
          (category === 'All finds' ||
            p.category.toLowerCase().includes(category.split(' ')[0].toLowerCase()))
      )
    : catalog.isError
      ? []
      : products;
  const FeedContainer = storeId ? 'div' : 'main';
  const FeedHeading = storeId ? 'h2' : 'h1';
  return (
    <>
      <FeedContainer className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 grid grid-cols-1 md:grid-cols-[180px_minmax(0,1fr)] lg:grid-cols-[190px_minmax(0,590px)_minmax(220px,280px)] gap-6 lg:gap-8 justify-center items-start">
        {/* Left Rail */}
        <FeedRail currentCategory={category} onSelectCategory={setCategory} />

        {/* Center Feed Column */}
        <section className="min-w-0 w-full" aria-label="Products from stores">
          {/* Seller Invitation Banner */}
          {user?.role !== 'MERCHANT' &&
            (user ? (
              <button
                type="button"
                disabled={sellerUpgrade.isPending}
                onClick={() => sellerUpgrade.startSellerUpgrade()}
                className="w-full text-left flex items-center justify-between gap-4 p-4 sm:p-5 rounded-2xl bg-[var(--peach)] border border-[var(--line-strong)]/30 mb-6 hover:border-[var(--orange)] transition-colors group cursor-pointer disabled:opacity-60"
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
                  {sellerUpgrade.isPending ? 'Opening…' : 'Open a store'}{' '}
                  <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </button>
            ) : (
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
            ))}

          {/* Heading */}
          <div className="flex items-start justify-between gap-4 mb-5">
            <div>
              <span className="text-[10px] uppercase tracking-[1.4px] font-bold text-[var(--orange)] block mb-1">
                Good finds. Real connections.
              </span>
              <FeedHeading className="text-2xl sm:text-3xl font-extrabold text-[var(--ink)] tracking-tight">
                {savedOnly
                  ? 'Your saved finds.'
                  : storeId
                    ? 'Finds from this store.'
                    : 'Your daily dose of good finds.'}
              </FeedHeading>
              <p className="text-xs text-[var(--muted)] mt-1.5">
                Discover products. Meet stores. Find your next favourite.
              </p>
            </div>
            {!storeId && !savedOnly && (
              <button
                onClick={() => setPreferencesOpen(true)}
                className="p-2 rounded-xl text-[var(--muted)] hover:text-[var(--ink)] hover:bg-[var(--peach)]/40 border border-[var(--line)] transition-colors shrink-0"
                aria-label="Feed preferences"
              >
                <SlidersHorizontal className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Switches: Feed tabs + Location picker */}
          {!savedOnly && (
            <div className="flex items-center justify-between gap-4 border-b border-[var(--line)] mb-4">
              {query.trim() ? (
                <p className="py-3 text-xs font-semibold">Search results · relevance</p>
              ) : (
                <div className="flex gap-6" role="group" aria-label="Feed order">
                  {!storeId && (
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
                  )}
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
              )}

              <button
                className="flex items-center gap-1.5 text-xs text-[var(--muted)] hover:text-[var(--ink)] transition-colors"
                aria-label={`Marketplace coverage: ${locationLabel}`}
                onClick={() => setPreferencesOpen(true)}
                disabled={Boolean(storeId)}
              >
                <MapPin className="w-3.5 h-3.5 text-[var(--orange)]" />
                <span>{locationLabel}</span>
                <ChevronDown className="w-3 h-3" />
              </button>
            </div>
          )}

          {!savedOnly && !storeId && (
            <div className="text-[11px] text-[var(--muted)] leading-relaxed mb-4 flex flex-wrap items-center gap-3">
              <p>
                {query.trim()
                  ? 'Search results are ordered by relevance within your selected scope.'
                  : feedView === 'Latest'
                    ? 'Newest product listings first.'
                    : discovery.prefs.personalization_enabled
                      ? 'For you uses your chosen interests and allowed product activity.'
                      : 'A general feed to get you started. Choosing interests is optional.'}
              </p>
              {locationLabel !== 'Across Nigeria' && (
                <button
                  type="button"
                  className="text-[var(--orange)] underline font-semibold"
                  disabled={discovery.save.isPending}
                  onClick={() => {
                    const { revision: _revision, ...choices } = discovery.prefs;
                    discovery.save.mutate({
                      ...choices,
                      location: null,
                      state: null,
                      latitude: null,
                      longitude: null,
                      radius_km: 50,
                    });
                  }}
                >
                  Browse nationwide
                </button>
              )}
              {discovery.save.isError && (
                <InlineAlert as="p" role="alert">
                  Discovery location could not be changed. Try again.
                </InlineAlert>
              )}
            </div>
          )}
          {/* Mobile Category Chips (visible on small screens) */}
          <div className="md:hidden flex gap-2 overflow-x-auto pb-3 mb-4 scrollbar-none">
            {categoryChips.map(({ label }) => {
              const isActive = category === label;
              return (
                <button
                  key={label}
                  onClick={() => setCategory(label)}
                  className={`px-3 py-1.5 rounded-full text-xs whitespace-nowrap border shrink-0 transition-colors ${
                    isActive
                      ? 'bg-[var(--action-bg)] text-[var(--action-text)] border-[var(--action-bg)] font-bold'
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

          {catalog.hasPreviousPage && !catalog.isError && (
            <button
              type="button"
              className="mb-4 rounded-xl border border-[var(--line)] p-3"
              disabled={catalog.isFetching}
              onClick={() => void catalog.fetchPreviousPage()}
            >
              {catalog.isFetchingPreviousPage ? 'Loading…' : 'Load earlier products'}
            </button>
          )}
          {catalog.data && (
            <p className="sr-only" role="status">
              Showing product pages {String(catalog.data.pageParams[0])} through{' '}
              {String(catalog.data.pageParams.at(-1))}.
            </p>
          )}
          {/* Feed Post Cards */}
          <div className={`flex flex-col gap-6 ${catalog.isPending ? 'min-h-[1100px]' : ''}`}>
            {!savedOnly && !storeId && discovery.loading && (
              <p role="status">Loading your discovery preferences…</p>
            )}
            {!savedOnly && !storeId && !discovery.loading && !discovery.ready && (
              <InlineAlert as="p" role="alert">
                Your discovery preferences could not be loaded.{' '}
                <button
                  type="button"
                  className="underline"
                  onClick={() => void discovery.query.refetch()}
                >
                  Try again
                </button>
              </InlineAlert>
            )}
            {catalog.isPending && (savedOnly || storeId || discovery.ready) && (
              <p role="status">Loading products…</p>
            )}
            {catalog.isError && (
              <InlineAlert as="p" role="alert">
                Products could not be loaded.{' '}
                <button className="underline" onClick={() => void catalog.refetch()}>
                  Try again
                </button>
              </InlineAlert>
            )}
            {filteredProducts.map((p, index) => {
              const s = stores.find((store) => store.id === p.store.id)!;
              return (
                <LiveFeedPost
                  key={p.id}
                  item={p}
                  imagePriority={index === 0}
                  store={s}
                  initialLiked={likedIds.includes(p.id)}
                  initialSaved={savedIds.includes(p.id)}
                  onLikeToggle={handleLikeToggle}
                  onSaveToggle={handleSaveToggle}
                />
              );
            })}

            {/* Empty state */}
            {!catalog.isPending &&
              !catalog.isError &&
              (savedOnly || storeId || discovery.ready) &&
              filteredProducts.length === 0 && (
                <div className="p-8 sm:p-12 text-center rounded-2xl bg-[var(--surface)] border border-[var(--line)]">
                  <div className="w-12 h-12 rounded-full bg-[var(--peach)] text-[var(--orange)] flex items-center justify-center mx-auto mb-3">
                    <Search className="w-6 h-6" />
                  </div>
                  <h3 className="text-base font-bold text-[var(--ink)]">
                    {savedOnly
                      ? 'No saved finds yet'
                      : storeId
                        ? query
                          ? 'No matching products in this store'
                          : 'Good things are on their way.'
                        : 'No matching posts just yet'}
                  </h3>
                  <p className="text-xs text-[var(--muted)] mt-1.5 max-w-xs mx-auto">
                    {savedOnly
                      ? 'Tap the bookmark icon on any product in the feed to save it here for later.'
                      : storeId
                        ? query
                          ? 'Search and filters apply only to this store. Try another phrase or clear your filters.'
                          : 'This store hasn’t published any products yet. Check back soon.'
                        : 'Try another interest category, discovery location or clear your search term.'}
                  </p>
                  {savedOnly ? (
                    <Link
                      href="/"
                      className="mt-4 inline-block px-4 py-2 rounded-xl text-xs font-semibold bg-[var(--action-bg)] text-[var(--action-text)] hover:bg-[var(--orange-hover)] transition-colors cursor-pointer"
                    >
                      Explore the feed
                    </Link>
                  ) : storeId && !query ? (
                    <Link
                      href="/"
                      className="mt-4 inline-block px-4 py-2 rounded-xl text-xs font-semibold bg-[var(--action-bg)] text-[var(--action-text)] hover:bg-[var(--orange-hover)] transition-colors cursor-pointer"
                    >
                      Explore MartsPlaza
                    </Link>
                  ) : (
                    <button
                      onClick={() => {
                        setCategory('All finds');
                        setQuery('');
                      }}
                      className="mt-4 px-4 py-2 rounded-xl text-xs font-semibold bg-[var(--action-bg)] text-[var(--action-text)] hover:bg-[var(--orange-hover)] transition-colors cursor-pointer"
                    >
                      {storeId ? 'Clear store filters' : 'Show all finds'}
                    </button>
                  )}
                </div>
              )}

            {!catalog.isError &&
              (savedOnly || storeId || discovery.ready) &&
              catalog.hasNextPage && (
                <button
                  className="rounded-xl border border-[var(--line)] p-3"
                  disabled={catalog.isFetching}
                  onClick={() => void catalog.fetchNextPage()}
                >
                  {catalog.isFetchingNextPage ? 'Loading…' : 'Load more products'}
                </button>
              )}
            {/* Feed End */}
            {filteredProducts.length > 0 && !catalog.hasNextPage && (
              <div className="text-center py-10 px-4 text-[var(--muted)] border-t border-[var(--line)] mt-4">
                <div className="w-9 h-9 rounded-full bg-[var(--lime)] text-[var(--paper)] flex items-center justify-center mx-auto mb-3 shadow-xs">
                  <Check className="w-5 h-5 text-black stroke-[2.5]" />
                </div>
                <h3 className="text-sm font-bold text-[var(--ink)]">
                  You’ve reached the end of these finds.
                </h3>
                <p className="text-xs text-[var(--muted)] mt-1">
                  Browse more stores or come back for new finds.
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
        {!storeId && <FeedDiscoveryRail stores={stores} />}
      </FeedContainer>

      {/* Preferences Modal */}
      <FeedPreferencesModal isOpen={preferencesOpen} onClose={() => setPreferencesOpen(false)} />

      {/* Homepage Floating Quick-Action Dock */}
      {isHomepageFeed && (
        <div
          aria-label="Quick actions"
          className="fixed bottom-5 right-4 sm:bottom-7 sm:right-6 z-40 flex flex-col items-center gap-2.5"
        >
          <button
            type="button"
            aria-label="Scroll to top"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className="w-11 h-11 rounded-full bg-gradient-to-br from-[#d96c06] to-[#c48d06] text-white shadow-lg flex items-center justify-center hover:scale-105 active:scale-95 transition-transform cursor-pointer"
          >
            <ArrowUp className="w-5 h-5 stroke-[2.2]" />
          </button>

          <div className="bg-[#a3ab00] text-white rounded-full py-3 px-2 shadow-lg flex flex-col items-center gap-3.5">
            <Link
              href="/cart"
              aria-label={cartCount > 0 ? `Cart (${cartCount} items)` : 'Cart'}
              className="relative p-1.5 rounded-full hover:bg-black/10 transition-colors"
            >
              <ShoppingCart className="w-5 h-5" />
              {cartCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-[16px] px-1 rounded-full bg-[#d96c06] text-white text-[9px] font-bold flex items-center justify-center leading-none">
                  {cartCount > 99 ? '99+' : cartCount}
                </span>
              )}
            </Link>

            <Link
              href="/notifications"
              aria-label={
                unreadNotifications > 0
                  ? `Notifications (${unreadNotifications} unread)`
                  : 'Notifications'
              }
              className="relative p-1.5 rounded-full hover:bg-black/10 transition-colors"
            >
              <Bell className="w-5 h-5" />
              {unreadNotifications > 0 && (
                <span
                  aria-hidden="true"
                  className="absolute top-1 right-1 w-2.5 h-2.5 rounded-full bg-[#d96c06] ring-2 ring-[#a3ab00]"
                />
              )}
            </Link>

            <Link
              href="/messages"
              aria-label={
                unreadConversations > 0
                  ? `Conversations (${unreadConversations} unread)`
                  : 'Conversations'
              }
              className="relative p-1.5 rounded-full hover:bg-black/10 transition-colors"
            >
              <ChatIcon size={20} className="w-5 h-5" />
              {unreadConversations > 0 && (
                <span
                  aria-hidden="true"
                  className="absolute top-1 right-1 w-2.5 h-2.5 rounded-full bg-[#d96c06] ring-2 ring-[#a3ab00]"
                />
              )}
            </Link>
          </div>
        </div>
      )}
    </>
  );
}
