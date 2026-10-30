import type { Metadata } from 'next';
import { PurchaseReviews } from '@/components/reviews/reviews';
export const metadata: Metadata = {
  title: 'Review your purchase · MartsPlaza',
  robots: { index: false, follow: false },
};
export default async function ReviewPage({ params }: { params: Promise<{ orderId: string }> }) {
  const { orderId } = await params;
  return <PurchaseReviews key={orderId} orderId={orderId} />;
}
