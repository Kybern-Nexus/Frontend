import type { Metadata } from 'next';
import MerchantSales from '@/components/commerce/merchant-sales';

export const metadata: Metadata = {
  title: 'Sales & buyers · MartsPlaza',
  robots: { index: false, follow: false },
};

export default function Page() {
  return <MerchantSales />;
}
