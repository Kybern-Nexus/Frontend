import { Suspense } from 'react';
import type { Metadata } from 'next';
import MerchantOrders from '@/components/commerce/merchant-orders';
import { PageLoadingSkeleton } from '@/components/ui/loading-skeletons';

export const metadata: Metadata = {
  title: 'Store orders · MartsPlaza',
  robots: { index: false, follow: false },
};

export default function Page() {
  return (
    <Suspense fallback={<PageLoadingSkeleton variant="workspace" label="Loading orders…" />}>
      <MerchantOrders />
    </Suspense>
  );
}
