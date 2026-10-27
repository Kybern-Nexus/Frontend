import type { Metadata } from 'next';
import MerchantOrders from '@/components/commerce/merchant-orders';
export const metadata: Metadata = {
  title: 'Store orders · MartsPlaza',
  robots: { index: false, follow: false },
};
export default function Page() {
  return <MerchantOrders />;
}
