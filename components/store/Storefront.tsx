'use client';

import { useMemo, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { ProductGridSkeleton, SkeletonBar } from '@/components/ui/loading-skeletons';
import {
  ArrowRight,
  ChevronRight,
  Heart,
  Home,
  MapPin,
  Pencil,
  Search,
  Send,
  ShieldCheck,
  SlidersHorizontal,
  Store,
} from 'lucide-react';
import api from '@/config/axiosConfig';
import { ChatIcon } from '@/components/icon/FeedIcons';
import { useAuth } from '@/hooks/useAuth';
import PlatformHeader from '@/components/navigation/PlatformHeader';
import PlatformFooter from '@/components/navigation/PlatformFooter';
import { publicImageLoader, publicImagePath } from '@/components/media/product-image';
import { PublicReviews } from '@/components/reviews/reviews';
import type { PublicProduct } from '@/hooks/usePublicCatalog';
import { useProductEngagement } from '@/hooks/useProductEngagement';
import { notify } from '@/lib/feedback';
import { money } from '@/lib/fulfilment';
import { useLocalFinds } from '@/lib/local-finds';
import PhysicalHours from './physical-hours';
import styles from './Storefront.module.css';

export type StoreData = {
  id: string;
  store_name: string;
  slug?: string;
  description?: string;
  location: string;
  accepting_orders: boolean;
  merchant_presence?: 'available' | 'away';
  hours_timezone?: string;
  logo_url?: string;
  verification_state?: string;
  store_status?: string;
  business_hours?: Record<string, [string, string] | null>;
};

type SortOption = 'newest' | 'price_asc' | 'price_desc';

function productThumbnail(product: PublicProduct): string | null {
  const firstGallery = product.images?.[0]?.url;
  return publicImagePath(firstGallery || product.image_url || '');
}

function isProductAvailable(product: PublicProduct): boolean {
  if (!product.variants || product.variants.length === 0) return true;
  return product.variants.some((v) => v.available !== false);
}

function StorefrontProductCard({
  product,
  localSaved,
  onToggleLocalSave,
}: {
  product: PublicProduct;
  localSaved: boolean;
  onToggleLocalSave: (productId: string) => void;
}) {
  const engagement = useProductEngagement(product.id, true);
  const thumb = productThumbnail(product);
  const available = isProductAvailable(product);
  const saved = engagement.user ? engagement.saved : localSaved;
  const basis =
    product.quantity_kind === 'measure' && product.price_basis_quantity
      ? `${product.price_basis_quantity} ${product.base_unit}`
      : product.base_unit || 'item';

  return (
    <article className={styles.productCard}>
      <button
        type="button"
        disabled={engagement.busy}
        aria-label={saved ? `Remove ${product.name} from saved` : `Save ${product.name}`}
        aria-pressed={saved}
        onClick={() => {
          if (engagement.user) {
            engagement.change('save', !saved);
          } else {
            onToggleLocalSave(product.id);
          }
        }}
        className={`${styles.saveBtn} ${saved ? styles.saveBtnActive : ''}`}
      >
        <Heart className="w-4 h-4" fill={saved ? 'currentColor' : 'none'} aria-hidden="true" />
      </button>
      <Link href={`/product/${product.id}`} className={styles.productPhoto}>
        {thumb ? (
          <Image
            src={thumb}
            alt={product.name}
            fill
            sizes="(max-width: 760px) 50vw, 380px"
            loader={publicImageLoader}
            className="object-cover"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-[var(--muted)]">
            <Store className="w-10 h-10" aria-hidden="true" />
          </div>
        )}
        <span
          className={`${styles.photoBadge} ${product.negotiable ? styles.photoBadgeOrange : ''}`}
        >
          {product.negotiable ? 'Negotiable' : 'Fixed price'}
        </span>
      </Link>
      <div className={styles.productInfo}>
        <span className={styles.productCategory}>{product.category}</span>
        <Link href={`/product/${product.id}`} className={styles.productTitle}>
          {product.name}
        </Link>
        <strong className={styles.productPrice}>
          {money(product.asking_price_minor)} <small>/ {basis}</small>
        </strong>
        <span className={`${styles.availability} ${available ? '' : styles.availabilityMuted}`}>
          <i className={styles.availabilityDot} aria-hidden="true" />
          {available ? 'Available' : 'Currently unavailable'}
        </span>
        <Link href={`/product/${product.id}`} className={styles.viewProductLink}>
          <span>View product</span>
          <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
        </Link>
      </div>
    </article>
  );
}

export default function Storefront({
  store: data,
  initialQuery = '',
}: {
  store: StoreData;
  initialQuery?: string;
}) {
  const { user } = useAuth();
  const isOwnStore = Boolean(
    user?.store_id && data.id && String(user.store_id) === String(data.id)
  );
  const [savedIds, setSavedIds] = useLocalFinds('martsplaza-saved');
  const [activeTab, setActiveTab] = useState<'shop' | 'reviews' | 'about'>('shop');
  const [query, setQuery] = useState(initialQuery);
  const [searchInput, setSearchInput] = useState(initialQuery);
  const [selectedCategory, setSelectedCategory] = useState('All products');
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [appliedMin, setAppliedMin] = useState('');
  const [appliedMax, setAppliedMax] = useState('');
  const [negotiableOnly, setNegotiableOnly] = useState(false);
  const [appliedNegotiable, setAppliedNegotiable] = useState(false);
  const [filterError, setFilterError] = useState('');
  const [sortBy, setSortBy] = useState<SortOption>('newest');

  const store = {
    id: data.id,
    name: data.store_name,
    description: data.description,
    location: data.location,
    logo: data.logo_url ? publicImagePath(data.logo_url) : null,
  };

  const initials = (store.name || 'MP')
    .split(/\s+/)
    .filter(Boolean)
    .map((part) => part[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  const verified = data.verification_state === 'verified';
  const presenceLabel =
    data.merchant_presence === 'available'
      ? 'Merchant available'
      : data.merchant_presence === 'away'
        ? 'Merchant away'
        : 'Merchant presence not provided';

  const catalogQuery = useQuery({
    queryKey: ['storefront-products', store.id],
    queryFn: async () => {
      const items: PublicProduct[] = [];
      for (let page = 1; page <= 10; page += 1) {
        const batch = (
          await api.get<{ items: PublicProduct[] }>('/api/v1/discovery/products', {
            params: { page, size: 50, store_id: store.id, mode: 'latest' },
          })
        ).data.items;
        items.push(...batch);
        if (batch.length < 50) break;
      }
      return items;
    },
    retry: false,
  });

  const allProducts = useMemo(() => catalogQuery.data ?? [], [catalogQuery.data]);

  const categories = useMemo(
    () => [
      'All products',
      ...Array.from(new Set(allProducts.map((item) => item.category).filter(Boolean))),
    ],
    [allProducts]
  );

  const filteredProducts = useMemo(() => {
    const q = query.trim().toLowerCase();
    const minMinor = appliedMin ? Math.round(Number(appliedMin) * 100) : null;
    const maxMinor = appliedMax ? Math.round(Number(appliedMax) * 100) : null;

    const matching = allProducts.filter((item) => {
      if (selectedCategory !== 'All products' && item.category !== selectedCategory) return false;
      if (q) {
        const haystack = `${item.name} ${item.description} ${item.category}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      if (minMinor !== null && item.asking_price_minor < minMinor) return false;
      if (maxMinor !== null && item.asking_price_minor > maxMinor) return false;
      if (appliedNegotiable && !item.negotiable) return false;
      return true;
    });

    if (sortBy === 'price_asc') {
      return [...matching].sort((a, b) => a.asking_price_minor - b.asking_price_minor);
    }
    if (sortBy === 'price_desc') {
      return [...matching].sort((a, b) => b.asking_price_minor - a.asking_price_minor);
    }
    return matching;
  }, [allProducts, selectedCategory, query, appliedMin, appliedMax, appliedNegotiable, sortBy]);

  const heroPreviewProducts = allProducts
    .map((p) => ({ product: p, src: productThumbnail(p) }))
    .filter((entry): entry is { product: PublicProduct; src: string } => Boolean(entry.src))
    .slice(0, 2);

  const handleShare = () =>
    navigator.clipboard
      .writeText(window.location.href)
      .then(() => notify.success('Storefront link copied.'))
      .catch(() => notify.error('Could not copy the link.'));

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setQuery(searchInput.trim());
  };

  const handleFilterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (minPrice && maxPrice && Number(minPrice) > Number(maxPrice)) {
      setFilterError('Maximum price must be at least the minimum price.');
      return;
    }
    setFilterError('');
    setAppliedMin(minPrice);
    setAppliedMax(maxPrice);
    setAppliedNegotiable(negotiableOnly);
  };

  const clearFilters = () => {
    setQuery('');
    setSearchInput('');
    setSelectedCategory('All products');
    setMinPrice('');
    setMaxPrice('');
    setAppliedMin('');
    setAppliedMax('');
    setNegotiableOnly(false);
    setAppliedNegotiable(false);
    setFilterError('');
  };

  const toggleLocalSave = (productId: string) =>
    setSavedIds((curr) =>
      curr.includes(productId) ? curr.filter((id) => id !== productId) : [...curr, productId]
    );

  return (
    <div className="min-h-screen flex flex-col bg-[var(--paper)] text-[var(--ink)]">
      <PlatformHeader
        storeContext={{ id: store.id, name: store.name }}
        currentSearch={query}
        onSearch={(val) => {
          setQuery(val);
          setSearchInput(val);
          setActiveTab('shop');
        }}
      />

      <main className={styles.page}>
        {/* Breadcrumbs */}
        <nav className={styles.breadcrumbs} aria-label="Breadcrumb">
          <Link href="/">Marketplace</Link>
          <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
          <span className="text-[var(--ink)]">{store.name}</span>
        </nav>

        {/* Storefront Hero Banner */}
        <section className={styles.hero}>
          <div className={styles.heroCopy}>
            <div className={styles.identity}>
              <div className={styles.avatar}>
                {store.logo ? (
                  <Image
                    width={72}
                    height={72}
                    src={store.logo}
                    alt={store.name}
                    loader={publicImageLoader}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  initials
                )}
              </div>
              <div className={styles.identityBadges}>
                <span className={`${styles.pill} ${verified ? styles.pillGreen : ''}`}>
                  <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                  {verified
                    ? 'Identity verified'
                    : data.verification_state === 'pending'
                      ? 'Identity verification pending'
                      : 'Identity not verified'}
                </span>
                {store.location && (
                  <span className={styles.pill}>
                    <MapPin className="w-3.5 h-3.5 text-[var(--orange)]" aria-hidden="true" />
                    {store.location}
                  </span>
                )}
              </div>
            </div>

            <span className={styles.eyebrow}>A STORE ON MARTSPLAZA</span>
            <h1>{store.name}</h1>
            <p className={styles.heroDesc}>
              {store.description || 'Discover products from this independent store.'}
            </p>

            <div className={styles.presenceRow} role="group" aria-label="Store availability">
              <span className={styles.pill}>{presenceLabel}</span>
              <span
                className={`${styles.pill} ${
                  data.accepting_orders ? styles.pillGreen : styles.pillOrange
                }`}
              >
                {data.accepting_orders ? 'Accepting online orders' : 'Online orders paused'}
              </span>
              <span className={styles.pill}>
                <PhysicalHours
                  hours={data.business_hours}
                  timeZone={data.hours_timezone || 'Africa/Lagos'}
                />
              </span>
            </div>

            <div className={styles.heroActions}>
              <a
                href="#storefront-catalog"
                onClick={() => setActiveTab('shop')}
                className={styles.btnPrimary}
              >
                <span>Shop products</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </a>
              {isOwnStore ? (
                <Link href="/seller" className={styles.btnSecondary}>
                  <Pencil className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Manage store</span>
                </Link>
              ) : (
                <Link href={`/messages?store_id=${store.id}`} className={styles.btnSecondary}>
                  <ChatIcon size={15} className="w-4 h-4" />
                  <span>Message store</span>
                </Link>
              )}
              <button type="button" onClick={handleShare} className={styles.btnGhost}>
                <Send className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Share</span>
              </button>
            </div>
          </div>

          <div className={styles.heroArt} aria-hidden="true">
            {heroPreviewProducts.length > 0 ? (
              heroPreviewProducts.map(({ product, src }) => (
                <div key={product.id} className={styles.heroArtCard}>
                  <div className={styles.heroArtImgWrap}>
                    <Image
                      src={src}
                      alt={product.name}
                      fill
                      sizes="220px"
                      loader={publicImageLoader}
                      className="object-cover"
                    />
                  </div>
                  <span>{product.name}</span>
                </div>
              ))
            ) : (
              <div className={styles.heroArtEmpty}>
                <Store className="w-16 h-16" />
              </div>
            )}
            <span className={styles.heroArtLabel}>Independent store. Personal finds.</span>
          </div>
        </section>

        {!data.accepting_orders && (
          <div className={styles.pausedNotice} role="status">
            Online orders are paused. You can still browse and ask about products.
          </div>
        )}

        {/* Store Promises Strip */}
        <div className={styles.promises}>
          <span>
            <Home className="w-4 h-4 text-[var(--orange)] shrink-0" aria-hidden="true" />
            One store. Their whole collection.
          </span>
          <span>
            <ChatIcon size={16} className="w-4 h-4 text-[var(--orange)] shrink-0" />
            Ask before you make it yours.
          </span>
          <span>
            <ShieldCheck className="w-4 h-4 text-[var(--orange)] shrink-0" aria-hidden="true" />
            Review clear terms before payment.
          </span>
        </div>

        {/* Navigation Tabs */}
        <nav className={styles.tabs} aria-label="Store sections">
          <button
            type="button"
            onClick={() => setActiveTab('shop')}
            aria-pressed={activeTab === 'shop'}
            className={`${styles.tabBtn} ${activeTab === 'shop' ? styles.tabBtnActive : ''}`}
          >
            Shop
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('reviews')}
            aria-pressed={activeTab === 'reviews'}
            className={`${styles.tabBtn} ${activeTab === 'reviews' ? styles.tabBtnActive : ''}`}
          >
            Reviews
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('about')}
            aria-pressed={activeTab === 'about'}
            className={`${styles.tabBtn} ${activeTab === 'about' ? styles.tabBtnActive : ''}`}
          >
            About &amp; policies
          </button>
        </nav>

        {/* Tab Content */}
        <section className="mt-6">
          {activeTab === 'shop' && (
            <section className={styles.catalogSection} id="storefront-catalog">
              <div className={styles.catalogHeading}>
                <div>
                  <span className={styles.eyebrow}>ONLY FROM {store.name.toUpperCase()}</span>
                  <h2>Find your next good thing.</h2>
                </div>
                <form className={styles.searchForm} role="search" onSubmit={handleSearchSubmit}>
                  <Search className="w-4 h-4 text-[var(--muted)] shrink-0" aria-hidden="true" />
                  <input
                    type="search"
                    maxLength={100}
                    aria-label={`Search ${store.name} products`}
                    placeholder="Search this store"
                    value={searchInput}
                    onChange={(e) => setSearchInput(e.target.value)}
                  />
                  <button type="submit" aria-label="Search this store">
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </button>
                </form>
              </div>

              <div className={styles.categories} aria-label="Store product categories">
                {categories.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    aria-pressed={selectedCategory === cat}
                    onClick={() => setSelectedCategory(cat)}
                    className={`${styles.chip} ${selectedCategory === cat ? styles.chipActive : ''}`}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              <div className={styles.toolbar}>
                <span className="text-xs font-semibold text-[var(--muted)]" role="status">
                  {catalogQuery.isPending ? (
                    <SkeletonBar className="h-4 w-24 inline-block align-middle" />
                  ) : (
                    `${filteredProducts.length} ${
                      filteredProducts.length === 1 ? 'product' : 'products'
                    }${query ? ` matching “${query}”` : ''}`
                  )}
                </span>
                <div className={styles.toolbarRight}>
                  <button
                    type="button"
                    aria-expanded={filtersOpen}
                    onClick={() => setFiltersOpen((v) => !v)}
                    className={styles.chip}
                  >
                    <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Filters</span>
                  </button>
                  <select
                    aria-label="Sort store products"
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as SortOption)}
                    className={styles.sortSelect}
                  >
                    <option value="newest">Newest</option>
                    <option value="price_asc">Price: low to high</option>
                    <option value="price_desc">Price: high to low</option>
                  </select>
                </div>
              </div>

              {filtersOpen && (
                <form className={styles.filterPanel} onSubmit={handleFilterSubmit}>
                  <label className={styles.filterField}>
                    Minimum price (₦)
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      placeholder="Any"
                      value={minPrice}
                      onChange={(e) => setMinPrice(e.target.value)}
                    />
                  </label>
                  <label className={styles.filterField}>
                    Maximum price (₦)
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      placeholder="Any"
                      value={maxPrice}
                      onChange={(e) => setMaxPrice(e.target.value)}
                    />
                  </label>
                  <label className="flex items-center gap-2 text-xs font-semibold min-h-[38px] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={negotiableOnly}
                      onChange={(e) => setNegotiableOnly(e.target.checked)}
                      className="accent-[var(--orange)]"
                    />
                    Negotiable products only
                  </label>
                  <button type="submit" className={styles.btnPrimary}>
                    Apply filters
                  </button>
                  <button type="button" onClick={clearFilters} className={styles.btnGhost}>
                    Clear
                  </button>
                  {filterError && (
                    <p className="w-full text-xs font-semibold text-[var(--red)]" role="alert">
                      {filterError}
                    </p>
                  )}
                </form>
              )}

              {catalogQuery.isError ? (
                <div className={styles.emptyBox}>
                  <Search className="w-9 h-9 text-[var(--orange)] mx-auto" aria-hidden="true" />
                  <h3>Search is taking a break.</h3>
                  <p>Try again, or browse this store’s products while search recovers.</p>
                  <div className="flex justify-center gap-3 flex-wrap">
                    <button
                      type="button"
                      onClick={() => void catalogQuery.refetch()}
                      className={styles.btnSecondary}
                    >
                      Retry search
                    </button>
                    <button type="button" onClick={clearFilters} className={styles.btnPrimary}>
                      Browse all store products
                    </button>
                  </div>
                </div>
              ) : catalogQuery.isPending ? (
                <ProductGridSkeleton />
              ) : filteredProducts.length === 0 ? (
                <div className={styles.emptyBox}>
                  <Search className="w-9 h-9 text-[var(--orange)] mx-auto" aria-hidden="true" />
                  <h3>
                    {allProducts.length
                      ? 'No matches in this store.'
                      : 'Good things are on their way.'}
                  </h3>
                  <p>
                    {allProducts.length
                      ? 'Try another search or clear your filters. You can also explore the wider marketplace.'
                      : 'This store hasn’t published any products yet. Check back soon.'}
                  </p>
                  <div className="flex justify-center gap-3 flex-wrap">
                    {allProducts.length > 0 && (
                      <button type="button" onClick={clearFilters} className={styles.btnSecondary}>
                        Clear store filters
                      </button>
                    )}
                    <Link href="/" className={styles.btnPrimary}>
                      Explore MartsPlaza
                    </Link>
                  </div>
                </div>
              ) : (
                <div className={styles.productGrid}>
                  {filteredProducts.map((product) => (
                    <StorefrontProductCard
                      key={product.id}
                      product={product}
                      localSaved={savedIds.includes(product.id)}
                      onToggleLocalSave={toggleLocalSave}
                    />
                  ))}
                </div>
              )}

              <div className={styles.catalogNote}>
                <Home className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>
                  Everything here belongs to {store.name}.{' '}
                  <Link href="/">Explore the wider marketplace →</Link>
                </span>
              </div>
            </section>
          )}

          {activeTab === 'reviews' && <PublicReviews kind="store" targetId={store.id} />}

          {activeTab === 'about' && (
            <div className={styles.aboutGrid}>
              <section className={styles.aboutCard}>
                <span className={styles.eyebrow}>GET TO KNOW THE STORE</span>
                <h2>A little about {store.name}</h2>
                <p>{store.description || 'The merchant hasn’t added a description yet.'}</p>

                <h3>Location</h3>
                <p>{store.location || 'Location not provided.'}</p>

                <h3>Opening hours ({data.hours_timezone || 'Africa/Lagos'})</h3>
                {Object.entries(data.business_hours || {}).length > 0 ? (
                  Object.entries(data.business_hours || {}).map(([day, slot]) => (
                    <p key={day}>
                      <strong className="capitalize text-[var(--ink)]">{day}:</strong>{' '}
                      {slot ? `${slot[0]}–${slot[1]}` : 'Closed'}
                    </p>
                  ))
                ) : (
                  <p>Opening hours haven’t been provided. Ask the store before visiting.</p>
                )}

                <p className="mt-4 text-xs">
                  Merchant availability, physical opening hours and online order acceptance are
                  separate.
                </p>
              </section>

              <section className={styles.aboutCard}>
                <h2>Before you buy</h2>
                <p>
                  Choose the exact product option and quantity. Delivery or pickup availability,
                  costs and timing need confirmation at checkout.
                </p>
                <p>
                  For negotiable products, Marts can help you discuss price. Review an explicit deal
                  summary before agreeing.
                </p>

                <h3>If something goes wrong</h3>
                <p>
                  Report incorrect, damaged, defective or materially misrepresented goods from your
                  order. Change-of-mind terms must be disclosed before purchase.
                </p>
                <div className="mt-5">
                  {isOwnStore ? (
                    <Link href="/seller" className={styles.btnSecondary}>
                      <Pencil className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>Manage store</span>
                    </Link>
                  ) : (
                    <Link href={`/messages?store_id=${store.id}`} className={styles.btnSecondary}>
                      <ChatIcon size={15} className="w-4 h-4" />
                      <span>Ask the store</span>
                    </Link>
                  )}
                </div>
              </section>
            </div>
          )}
        </section>
      </main>

      <PlatformFooter />
    </div>
  );
}
