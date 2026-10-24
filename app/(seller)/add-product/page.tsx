import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import PlatformHeader from '@/components/navigation/PlatformHeader';
import PlatformFooter from '@/components/navigation/PlatformFooter';
import ProductEditor from '@/components/products/ProductEditor';

export const metadata: Metadata = {
  title: 'Add or Edit Product · MartsPlaza',
  description:
    'List a new product, define variants, exact measured units, pricing, and PricePal negotiation parameters.',
};

export default function AddProductPage() {
  return (
    <div className="min-h-screen flex flex-col bg-[var(--paper)] text-[var(--ink)]">
      <PlatformHeader />
      <main className="flex-1">
        <Suspense fallback={<div className="p-8 text-center text-sm">Loading product editor…</div>}>
          <ProductEditor />
        </Suspense>
      </main>
      <PlatformFooter />
    </div>
  );
}
