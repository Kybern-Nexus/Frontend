import type { Metadata } from 'next';
import PromotionSettings from '@/components/commerce/promotion-settings';
export const metadata: Metadata = {
  title: 'Store promotions · MartsPlaza',
  robots: { index: false, follow: false },
};
export default function PromotionsPage() {
  return <PromotionSettings />;
}
