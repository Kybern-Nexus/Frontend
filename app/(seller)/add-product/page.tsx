import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import ProductEditor from '@/components/products/ProductEditor';
import { PageLoadingSkeleton } from '@/components/ui/loading-skeletons';

export const metadata: Metadata = {
  title: 'Add or Edit Product · MartsPlaza',
  description:
    'Add product photos, set your selling price and available quantity, and choose how Marts negotiates for you.',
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
