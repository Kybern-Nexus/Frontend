import type { Metadata } from 'next';
import Orders from '@/components/commerce/orders';
export const metadata: Metadata = {
  title: 'Your order · MartsPlaza',
  robots: { index: false, follow: false },
};
export default async function OrderPage({ params }: { params: Promise<{ orderId: string }> }) {
  const { orderId } = await params;
  return <Orders key={orderId} orderId={orderId} />;
}
