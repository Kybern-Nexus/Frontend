import type { Metadata } from 'next';
import MerchantPayouts from '@/components/seller/MerchantPayouts';

export const metadata: Metadata = {
  title: 'Proceeds & Payouts · MartsPlaza',
  robots: { index: false, follow: false },
};

export default function PayoutsPage() {
  return <MerchantPayouts />;
}
