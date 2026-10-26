import type { Metadata } from 'next';
import CartWorkspace from '@/components/commerce/cart';

export const metadata: Metadata = {
  title: 'Your cart | MartsPlaza',
  robots: { index: false, follow: false },
};

export default function CartPage() {
  return <CartWorkspace />;
}
