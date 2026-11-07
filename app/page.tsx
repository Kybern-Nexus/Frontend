import type { Metadata } from 'next';
import { publicURL } from '@/lib/server/site';
import Marketplace from '@/components/feed/Marketplace';
export const metadata: Metadata = {
  title: 'MartsPlaza | Your market. Your people. Your kind of deal.',
  description: 'Discover independent stores, products and conversations across Nigeria.',
  alternates: { canonical: publicURL('/') },
};
export default function HomePage() {
  return <Marketplace />;
}
