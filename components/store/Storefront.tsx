'use client';
import { useState } from 'react';
import PhysicalHours from './physical-hours';
import { PublicReviews } from '@/components/reviews/reviews';
import Image from 'next/image';
import Link from 'next/link';
import { Store, MapPin, Share2, ArrowLeft } from 'lucide-react';
import { ChatIcon } from '@/components/icon/FeedIcons';
import { notify } from '@/lib/feedback';
import PlatformHeader from '@/components/navigation/PlatformHeader';
import PlatformFooter from '@/components/navigation/PlatformFooter';
import SocialFeed from '@/components/feed/SocialFeed';
import { publicImageLoader, publicImagePath } from '@/components/media/product-image';
export type StoreData = {
  id: string;
  store_name: string;
  description?: string;
  location: string;
  accepting_orders: boolean;
  merchant_presence?: 'available' | 'away';
  hours_timezone?: string;
  logo_url?: string;
  business_hours?: Record<string, [string, string] | null>;
};
export default function Storefront({
  store: data,
  initialQuery = '',
}: {
  store: StoreData;
  initialQuery?: string;
}) {
  const [activeTab, setActiveTab] = useState<'products' | 'about' | 'reviews'>('products');
  const [query, setQuery] = useState(initialQuery);
  const store = {
    id: data.id,
    name: data.store_name,
    description: data.description,
    location: data.location,
    logo: data.logo_url ? publicImagePath(data.logo_url) : null,
  };
  const presence =
    data.merchant_presence === 'available'
      ? 'Merchant available'
      : data.merchant_presence === 'away'
        ? 'Merchant away'
        : 'Merchant presence not provided';
  const handleShare = () =>
    navigator.clipboard
      .writeText(window.location.href)
      .then(() => notify.success('Storefront link copied.'))
      .catch(() => notify.error('Could not copy the link.'));
  return (
    <div className="min-h-screen flex flex-col bg-[var(--paper)] text-[var(--ink)]">
      <PlatformHeader
        storeContext={{ id: store.id, name: store.name }}
        currentSearch={query}
        onSearch={setQuery}
      />

      <main className="flex-1 w-full max-w-[1240px] mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {/* Back Link */}
        <div className="mb-4">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--muted)] hover:text-[var(--orange)] transition"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Explore other stores</span>
          </Link>
        </div>

        {/* Storefront Hero Banner */}
        <section className="relative rounded-[20px] border border-[var(--line)] bg-[var(--surface)] overflow-hidden p-6 sm:p-8 shadow-sm">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
            <div className="flex min-w-0 items-start sm:items-center gap-5">
              {/* Store Avatar */}
              <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-[16px] bg-[var(--peach)] border border-[var(--line)] flex items-center justify-center overflow-hidden flex-shrink-0 text-[var(--orange)] font-black text-2xl">
                {store.logo ? (
                  <Image
                    width={96}
                    height={96}
                    src={store.logo}
                    alt={store.name}
                    loader={publicImageLoader}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <Store className="w-10 h-10" />
                )}
              </div>

              {/* Store Titles & Badges */}
              <div className="min-w-0 space-y-2">
                <div className="flex flex-wrap items-center gap-2.5">
                  <h1 className="text-xl sm:text-2xl font-black text-[var(--ink)] tracking-tight break-words">
                    {store.name}
                  </h1>
                </div>

                <div className="flex flex-wrap items-center gap-4 text-xs text-[var(--muted)]">
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-[var(--orange)]" />
                    {store.location}
                  </span>
                </div>

                <p className="text-xs text-[var(--ink)]/80 max-w-2xl leading-relaxed">
                  {store.description}
                </p>
                <div
                  role="group"
                  aria-label="Store availability"
                  className="flex flex-wrap gap-2 text-xs"
                >
                  <span className="rounded-full border border-[var(--line)] px-3 py-1">
                    {presence}
                  </span>
                  <span className="rounded-full border border-[var(--line)] px-3 py-1">
                    {data.accepting_orders ? 'Accepting online orders' : 'Online orders are paused'}
                  </span>
                  <span className="rounded-full border border-[var(--line)] px-3 py-1">
                    <PhysicalHours
                      hours={data.business_hours}
                      timeZone={data.hours_timezone || 'Africa/Lagos'}
                    />
                  </span>
                </div>
              </div>
            </div>

            {/* Quick Actions */}
            <div className="flex items-center gap-3 w-full sm:w-auto">
              <button
                type="button"
                onClick={handleShare}
                className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-[10px] border border-[var(--line)] bg-[var(--surface)] text-xs font-bold text-[var(--ink)] hover:bg-[var(--peach)]/20 transition cursor-pointer shadow-2xs"
              >
                <Share2 className="w-4 h-4" />
                <span>Share Store</span>
              </button>
              <Link
                href={`/messages?store_id=${store.id}`}
                className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-[10px] bg-[var(--action-bg)] text-[var(--action-text)] text-xs font-extrabold hover:brightness-110 transition cursor-pointer shadow-sm"
              >
                <ChatIcon size={16} className="w-4 h-4" />
                <span>Talk Price</span>
              </Link>
            </div>
          </div>

          {/* Navigation Tabs */}
          <div className="flex items-center gap-6 border-t border-[var(--line)] mt-8 pt-4">
            <button
              onClick={() => setActiveTab('products')}
              className={`pb-2 text-xs font-bold transition border-b-2 cursor-pointer ${
                activeTab === 'products'
                  ? 'border-[var(--orange)] text-[var(--orange)]'
                  : 'border-transparent text-[var(--muted)] hover:text-[var(--ink)]'
              }`}
            >
              Catalog Products
            </button>
            <button
              onClick={() => setActiveTab('about')}
              className={`pb-2 text-xs font-bold transition border-b-2 cursor-pointer ${
                activeTab === 'about'
                  ? 'border-[var(--orange)] text-[var(--orange)]'
                  : 'border-transparent text-[var(--muted)] hover:text-[var(--ink)]'
              }`}
            >
              About & Hours
            </button>
            <button
              onClick={() => setActiveTab('reviews')}
              className={`pb-2 text-xs font-bold transition border-b-2 cursor-pointer ${
                activeTab === 'reviews'
                  ? 'border-[var(--orange)] text-[var(--orange)]'
                  : 'border-transparent text-[var(--muted)] hover:text-[var(--ink)]'
              }`}
            >
              Customer Reviews
            </button>
          </div>
        </section>

        {/* Tab Content */}
        <section className="mt-8">
          {activeTab === 'products' && (
            <SocialFeed initialQuery={query} onQueryChange={setQuery} storeId={store.id} />
          )}
          {activeTab === 'reviews' && <PublicReviews kind="store" targetId={store.id} />}
          {activeTab === 'about' && (
            <div className="rounded-xl border border-[var(--line)] bg-[var(--surface)] p-6">
              <h2 className="font-bold">About {store.name}</h2>
              <p>{store.description}</p>
              <p>{store.location}</p>
              <h3 className="font-bold mt-4">
                Physical opening hours ({data.hours_timezone || 'Africa/Lagos'})
              </h3>
              {Object.entries(data.business_hours || {}).length ? (
                Object.entries(data.business_hours || {}).map(([day, slot]) => (
                  <p key={day}>
                    {day}: {slot ? `${slot[0]}–${slot[1]}` : 'Closed'}
                  </p>
                ))
              ) : (
                <p>Hours have not been provided.</p>
              )}
              <p className="mt-4">{presence}</p>
              <p>
                {data.accepting_orders ? 'Accepting online orders' : 'Online orders are paused'}
              </p>
              <p className="mt-2 text-sm text-[var(--muted)]">
                Merchant presence, online orders and physical opening hours are separate. Check the
                stated hours before visiting.
              </p>
            </div>
          )}
        </section>
      </main>
      <PlatformFooter />
    </div>
  );
}
