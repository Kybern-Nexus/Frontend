import type { Metadata } from 'next';
import MerchantOrders from '@/components/commerce/merchant-orders';
export const metadata: Metadata = {
  title: 'Prepare order · MartsPlaza',
  robots: { index: false, follow: false },
};
export default async function Page({ params }: { params: Promise<{ orderId: string }> }) {
  const { orderId } = await params;
  return <MerchantOrders key={orderId} orderId={orderId} />;
}
