import { Suspense } from 'react';
import type { Metadata } from 'next';
import MerchantOrders from '@/components/commerce/merchant-orders';

export const metadata: Metadata = {
  title: 'Store orders · MartsPlaza',
  robots: { index: false, follow: false },
};

export default function Page() {
  return (
    <Suspense
      fallback={
        <p role="status" className="p-8 text-center text-sm text-[var(--muted)]">
          Loading orders…
        </p>
      }
    >
      <MerchantOrders />
    </Suspense>
  );
}
