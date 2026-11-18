import type { Metadata } from 'next';
import BuyerWallet from '@/components/commerce/buyer-wallet';

export const metadata: Metadata = {
  title: 'Buyer wallet · MartsPlaza',
  robots: { index: false, follow: false },
};
export default function WalletPage() {
  return <BuyerWallet />;
}
