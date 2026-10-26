import type { Metadata } from 'next';
import MerchantDiscoveryLocation from '@/components/store/MerchantDiscoveryLocation';
export const metadata: Metadata = {
  title: 'Store discovery location | MartsPlaza',
  robots: { index: false, follow: false },
};
export default function DiscoveryLocationPage() {
  return <MerchantDiscoveryLocation />;
}
