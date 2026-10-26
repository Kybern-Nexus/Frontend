import type { Metadata } from 'next';
import CheckoutReview from '@/components/commerce/checkout-review';

export const metadata: Metadata = {
  title: 'Review checkout | MartsPlaza',
  robots: { index: false, follow: false },
};

export default async function CheckoutPage({ params }: { params: Promise<{ reviewId: string }> }) {
  const { reviewId } = await params;
  return <CheckoutReview reviewId={reviewId} />;
}
