'use client';
import { useState, useEffect } from 'react';
import Link from 'next/link';
import api from '@/config/axiosConfig';
import Product from '@/components/homepage/product';
import man from '@/assets/man.jpg';
import fan from '@/assets/fan.png';
import dura from '@/assets/dura.jpg';

type LiveProduct = {
  id: string;
  name: string;
  description: string;
  asking_price_minor: number;
  negotiable: boolean;
  store: {
    id: string;
    name: string;
  };
  variants: {
    id: string;
    units: {
      id: string;
      name: string;
    }[];
  }[];
};

export default function LiveCatalogFeed() {
  const [products, setProducts] = useState<LiveProduct[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function fetchProducts() {
      try {
        const res = await api.get<{ items: LiveProduct[] }>('/api/v1/catalog/products');
        if (active) setProducts(res.data?.items || []);
      } catch {
        // fallback
      } finally {
        if (active) setLoading(false);
      }
    }
    fetchProducts();
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="w-full">
      {/* Quick Test Navigation Banner */}
      <div className="max-w-[651px] mx-auto mt-6 bg-gradient-to-r from-emerald-900 to-slate-900 text-white rounded-2xl p-5 shadow-lg border border-emerald-700/50">
        <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-3 mb-3">
          <div className="flex items-center gap-2">
            <span className="text-xl">🤖</span>
            <div>
              <h3 className="font-bold text-[15px] leading-tight">
                PricePal Negotiation Test Center
              </h3>
              <p className="text-xs text-emerald-200">
                Test autonomous buyer-seller bargaining end-to-end
              </p>
            </div>
          </div>
          <span className="text-[11px] bg-emerald-500/20 text-emerald-300 font-mono px-2 py-0.5 rounded border border-emerald-500/30">
            P-02 Live
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div className="bg-white/5 rounded-xl p-3 border border-white/5 space-y-2">
            <span className="font-semibold text-emerald-300 uppercase tracking-wide text-[10px] block">
              1. Seller Store Setup
            </span>
            <div className="flex flex-col gap-1.5">
              <Link href="/create-store" className="hover:text-emerald-300 underline font-medium">
                &rarr; Create / Register Store
              </Link>
              <Link href="/inventory" className="hover:text-emerald-300 underline font-medium">
                &rarr; Inventory: Add Product, Price &amp; Stock
              </Link>
              <Link
                href="/selling-preferences"
                className="hover:text-emerald-300 underline font-medium"
              >
                &rarr; Selling Preferences: PricePal Rules
              </Link>
            </div>
          </div>

          <div className="bg-white/5 rounded-xl p-3 border border-white/5 space-y-2">
            <span className="font-semibold text-amber-300 uppercase tracking-wide text-[10px] block">
              2. Buyer Negotiation
            </span>
            <div className="flex flex-col gap-1.5">
              <Link
                href="/messages"
                className="hover:text-amber-300 underline font-medium flex items-center gap-1"
              >
                💬 Open Messages / PricePal Workspace
              </Link>
              <p className="text-[11px] text-gray-300">
                Or click <strong className="text-white">&ldquo;Make an Offer&rdquo;</strong> on any
                product below to negotiate directly!
              </p>
              <Link href="/login" className="text-[11px] text-emerald-300 hover:underline">
                Switch Account / Login &rarr;
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Live catalog products */}
      {products.length > 0 && (
        <div className="mt-4">
          <div className="max-w-[651px] mx-auto px-2 flex items-center justify-between">
            <h3 className="text-lg font-bold text-gray-800">Live Merchant Products</h3>
            <span className="text-xs bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded font-medium">
              Negotiable with PricePal
            </span>
          </div>

          {products.map((p) => {
            const variant = p.variants?.[0];
            const unit = variant?.units?.[0];
            const formattedPrice = (p.asking_price_minor / 100).toLocaleString('en-NG', {
              minimumFractionDigits: 2,
            });

            return (
              <Product
                key={p.id}
                id={p.id}
                productId={p.id}
                variantId={variant?.id}
                unitId={unit?.id}
                storeId={p.store?.id}
                storeName={p.store?.name}
                navClass="live-product"
                images={[man.src, fan.src, dura.src]}
                title={p.name}
                price={formattedPrice}
                description={p.description || 'Quality product available from merchant.'}
                negotiable={p.negotiable}
              />
            );
          })}
        </div>
      )}
    </div>
  );
}
