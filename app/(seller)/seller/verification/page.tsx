import type { Metadata } from 'next';
import MerchantVerification from '@/components/seller/MerchantVerification';

export const metadata: Metadata = {
  title: 'Bank account & verification · MartsPlaza',
  robots: { index: false, follow: false },
};

export default function VerificationPage() {
  return <MerchantVerification />;
}
