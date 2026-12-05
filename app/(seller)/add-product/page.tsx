import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import ProductEditor from '@/components/products/ProductEditor';
import { PageLoadingSkeleton } from '@/components/ui/loading-skeletons';

export const metadata: Metadata = {
  title: 'Add or Edit Product · MartsPlaza',
  description:
    'List a new product, define variants, exact measured units, pricing, and Marts negotiation parameters.',
};

export default function AddProductPage() {
  return (
    <Suspense
      fallback={<PageLoadingSkeleton variant="workspace" label="Loading product editor…" />}
    >
      <ProductEditor />
    </Suspense>
  );
}
