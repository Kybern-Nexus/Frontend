'use client';

import React, { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  Store,
  MapPin,
  Clock,
  ShieldCheck,
  Sparkles,
  Share2,
  Package,
  MessageCircle,
  Star,
  ArrowLeft,
} from 'lucide-react';
import PlatformHeader from '@/components/navigation/PlatformHeader';
import PlatformFooter from '@/components/navigation/PlatformFooter';
import apiClient from '@/config/axiosConfig';
import { toast } from 'react-toastify';

interface StoreProfile {
  id: string;
  name: string;
  description: string;
  location: string;
  logo?: string;
  is_verified?: boolean;
  status: 'ACTIVE' | 'INACTIVE';
  opening_time?: string;
  closing_time?: string;
  rating?: number;
}

export default function StorefrontPage() {
  const params = useParams();
  const router = useRouter();
  const storeId = (params?.id as string) || '';

  const [store, setStore] = useState<StoreProfile>({
    id: storeId,
    name: 'MartsPlaza Merchant',
    description: 'Verified seller offering authentic goods with 24/7 automated deal negotiation.',
    location: 'Lagos, Nigeria',
    status: 'ACTIVE',
    opening_time: '08:00',
    closing_time: '18:00',
    rating: 4.9,
    is_verified: true,
  });
  const [activeTab, setActiveTab] = useState<'products' | 'about' | 'reviews'>('products');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let mounted = true;
    const fetchStore = async () => {
      try {
        setLoading(true);
        const res = await apiClient.get('/api/v1/store/store');
        if (mounted && res?.data?.data) {
          const s = res.data.data;
          setStore((prev) => ({
            ...prev,
            id: s.id || prev.id,
            name: s.store_name || prev.name,
            description: s.description || prev.description,
            location: s.location || prev.location,
            logo: s.logo_url || prev.logo,
            status: s.status || prev.status,
          }));
        }
      } catch {
        // Fallback default sample profile
      } finally {
        if (mounted) setLoading(false);
      }
    };
    fetchStore();
    return () => {
      mounted = false;
    };
  }, [storeId]);

  const handleShare = () => {
    if (typeof window !== 'undefined') {
      navigator.clipboard.writeText(window.location.href);
      toast.success('Storefront link copied to clipboard!');
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[var(--paper)] text-[var(--ink)]">
      <PlatformHeader />

      <main className="flex-1 w-full max-w-[1240px] mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {/* Back Link */}
        <div className="mb-4">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--muted)] hover:text-[var(--orange)] transition"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Discovery</span>
          </Link>
        </div>

        {/* Storefront Hero Banner */}
        <section className="relative rounded-[20px] border border-[var(--line)] bg-[var(--surface)] overflow-hidden p-6 sm:p-8 shadow-sm">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
            <div className="flex items-start sm:items-center gap-5">
              {/* Store Avatar */}
              <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-[16px] bg-[var(--peach)] border border-[var(--line)] flex items-center justify-center overflow-hidden flex-shrink-0 text-[var(--orange)] font-black text-2xl">
                {store.logo ? (
                  <img src={store.logo} alt={store.name} className="w-full h-full object-cover" />
                ) : (
                  <Store className="w-10 h-10" />
                )}
              </div>

              {/* Store Titles & Badges */}
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2.5">
                  <h1 className="text-xl sm:text-2xl font-black text-[var(--ink)] tracking-tight">
                    {store.name}
                  </h1>
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-[var(--lime)] text-[#141916]">
                    <ShieldCheck className="w-3 h-3 stroke-[2.5]" />
                    Verified Store
                  </span>
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-[var(--orange)]/15 text-[var(--orange)]">
                    <Sparkles className="w-3 h-3" />
                    PricePal Enabled
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-4 text-xs text-[var(--muted)]">
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-[var(--orange)]" />
                    {store.location}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5 text-[var(--muted)]" />
                    {store.opening_time} - {store.closing_time}
                  </span>
                  <span className="inline-flex items-center gap-1 font-bold text-[var(--ink)]">
                    <Star className="w-3.5 h-3.5 fill-[var(--orange)] text-[var(--orange)]" />
                    {store.rating} (Verified ratings)
                  </span>
                </div>

                <p className="text-xs text-[var(--ink)]/80 max-w-2xl leading-relaxed">
                  {store.description}
                </p>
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
                href="/messages"
                className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-[10px] bg-[var(--action-bg)] text-[var(--action-text)] text-xs font-extrabold hover:brightness-110 transition cursor-pointer shadow-sm"
              >
                <MessageCircle className="w-4 h-4" />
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
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-black text-[var(--ink)]">Available in store</h2>
                <span className="text-xs text-[var(--muted)]">
                  All items eligible for instant negotiation
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-5">
                {/* Catalog Card Sample 1 */}
                <div className="rounded-[16px] border border-[var(--line)] bg-[var(--surface)] p-4 flex flex-col justify-between hover:border-[var(--line-strong)] transition">
                  <div>
                    <div className="w-full h-44 rounded-[12px] bg-[var(--peach)]/40 border border-[var(--line)] flex items-center justify-center text-[var(--muted)] mb-3 overflow-hidden">
                      <Package className="w-10 h-10 text-[var(--orange)]/60" />
                    </div>
                    <span className="text-[10px] font-black uppercase text-[var(--orange)] tracking-wider">
                      Farm Produce
                    </span>
                    <h3 className="text-sm font-bold text-[var(--ink)] mt-1">
                      Fresh Red Peppers (Rodo)
                    </h3>
                    <p className="text-xs text-[var(--muted)] mt-1">Sold by measured weight (kg)</p>
                  </div>
                  <div className="mt-4 pt-3 border-t border-[var(--line)] flex items-center justify-between">
                    <div>
                      <span className="text-[10px] text-[var(--muted)] block">Price</span>
                      <span className="text-sm font-black text-[var(--ink)]">₦2,500/kg</span>
                    </div>
                    <Link
                      href="/messages"
                      className="px-3 py-1.5 rounded-[8px] bg-[var(--action-bg)] text-[var(--action-text)] text-xs font-extrabold hover:brightness-110 transition"
                    >
                      Talk Price
                    </Link>
                  </div>
                </div>

                {/* Catalog Card Sample 2 */}
                <div className="rounded-[16px] border border-[var(--line)] bg-[var(--surface)] p-4 flex flex-col justify-between hover:border-[var(--line-strong)] transition">
                  <div>
                    <div className="w-full h-44 rounded-[12px] bg-[var(--peach)]/40 border border-[var(--line)] flex items-center justify-center text-[var(--muted)] mb-3 overflow-hidden">
                      <Package className="w-10 h-10 text-[var(--orange)]/60" />
                    </div>
                    <span className="text-[10px] font-black uppercase text-[var(--orange)] tracking-wider">
                      Crafts & Home
                    </span>
                    <h3 className="text-sm font-bold text-[var(--ink)] mt-1">
                      Hand-woven Raffia Basket
                    </h3>
                    <p className="text-xs text-[var(--muted)] mt-1">
                      Counted unit with multi-size variants
                    </p>
                  </div>
                  <div className="mt-4 pt-3 border-t border-[var(--line)] flex items-center justify-between">
                    <div>
                      <span className="text-[10px] text-[var(--muted)] block">From</span>
                      <span className="text-sm font-black text-[var(--ink)]">₦15,000</span>
                    </div>
                    <Link
                      href="/messages"
                      className="px-3 py-1.5 rounded-[8px] bg-[var(--action-bg)] text-[var(--action-text)] text-xs font-extrabold hover:brightness-110 transition"
                    >
                      Talk Price
                    </Link>
                  </div>
                </div>

                {/* Catalog Card Sample 3 */}
                <div className="rounded-[16px] border border-[var(--line)] bg-[var(--surface)] p-4 flex flex-col justify-between hover:border-[var(--line-strong)] transition">
                  <div>
                    <div className="w-full h-44 rounded-[12px] bg-[var(--peach)]/40 border border-[var(--line)] flex items-center justify-center text-[var(--muted)] mb-3 overflow-hidden">
                      <Package className="w-10 h-10 text-[var(--orange)]/60" />
                    </div>
                    <span className="text-[10px] font-black uppercase text-[var(--orange)] tracking-wider">
                      Grains & Staples
                    </span>
                    <h3 className="text-sm font-bold text-[var(--ink)] mt-1">Oloyin Honey Beans</h3>
                    <p className="text-xs text-[var(--muted)] mt-1">
                      Stone-free, cleaned and bagged
                    </p>
                  </div>
                  <div className="mt-4 pt-3 border-t border-[var(--line)] flex items-center justify-between">
                    <div>
                      <span className="text-[10px] text-[var(--muted)] block">Price</span>
                      <span className="text-sm font-black text-[var(--ink)]">₦4,800/bag</span>
                    </div>
                    <Link
                      href="/messages"
                      className="px-3 py-1.5 rounded-[8px] bg-[var(--action-bg)] text-[var(--action-text)] text-xs font-extrabold hover:brightness-110 transition"
                    >
                      Talk Price
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'about' && (
            <div className="rounded-[16px] border border-[var(--line)] bg-[var(--surface)] p-6 space-y-5">
              <h3 className="text-sm font-black text-[var(--ink)]">About this merchant</h3>
              <p className="text-xs text-[var(--muted)] leading-relaxed">{store.description}</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-[var(--line)]">
                <div>
                  <h4 className="text-xs font-bold text-[var(--ink)] mb-1">Location</h4>
                  <p className="text-xs text-[var(--muted)]">{store.location}</p>
                </div>
                <div>
                  <h4 className="text-xs font-bold text-[var(--ink)] mb-1">Operating Hours</h4>
                  <p className="text-xs text-[var(--muted)]">
                    Monday to Saturday: {store.opening_time} - {store.closing_time}
                  </p>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'reviews' && (
            <div className="rounded-[16px] border border-[var(--line)] bg-[var(--surface)] p-6 space-y-4">
              <div className="flex items-center gap-3">
                <span className="text-3xl font-black text-[var(--ink)]">{store.rating}</span>
                <div className="space-y-0.5">
                  <div className="flex items-center text-[var(--orange)]">
                    {[...Array(5)].map((_, i) => (
                      <Star key={i} className="w-4 h-4 fill-current" />
                    ))}
                  </div>
                  <span className="text-[11px] text-[var(--muted)]">
                    Based on 48 verified purchases
                  </span>
                </div>
              </div>
              <div className="border-t border-[var(--line)] pt-4 space-y-3">
                <div className="p-3 rounded-[10px] bg-[var(--peach)]/20 border border-[var(--line)]">
                  <div className="flex items-center justify-between text-xs font-bold text-[var(--ink)] mb-1">
                    <span>Bola O.</span>
                    <span className="text-[10px] font-normal text-[var(--muted)]">2 days ago</span>
                  </div>
                  <p className="text-xs text-[var(--muted)]">
                    Great seller! Handover at the market drop-off center was fast, item exactly as
                    pictured.
                  </p>
                </div>
              </div>
            </div>
          )}
        </section>
      </main>

      <PlatformFooter />
    </div>
  );
}
