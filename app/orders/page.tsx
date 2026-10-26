import type { Metadata } from 'next';
import Orders from '@/components/commerce/orders';
export const metadata: Metadata = {
  title: 'Your orders · MartsPlaza',
  robots: { index: false, follow: false },
};
export default function OrdersPage() {
  return <Orders />;
}
