import type { Metadata } from 'next';
import Marketplace from '@/components/feed/Marketplace';
export const metadata: Metadata = {
  title: 'MartsPlaza | Your market. Your people. Your kind of deal.',
  description: 'Discover independent stores, products and conversations across Nigeria.',
};
export default function HomePage() {
  return <Marketplace />;
}
