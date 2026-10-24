import CheckoutReview from '@/components/commerce/checkout-review';

export default async function CheckoutPage({ params }: { params: Promise<{ reviewId: string }> }) {
  const { reviewId } = await params;
  return <CheckoutReview reviewId={reviewId} />;
}
