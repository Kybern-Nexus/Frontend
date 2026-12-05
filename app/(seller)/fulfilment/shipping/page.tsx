import type { Metadata } from 'next';
import ShippingSetupPage from '@/components/commerce/ShippingSetupPage';

export const metadata: Metadata = {
  title: 'Shipping & couriers · MartsPlaza',
  robots: { index: false, follow: false },
};

export default function Page() {
  return <ShippingSetupPage />;
}
