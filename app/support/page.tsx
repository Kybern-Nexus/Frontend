import type { Metadata } from 'next';
import SupportWorkspace from '@/components/support/SupportWorkspace';

export const metadata: Metadata = {
  title: 'Support workspace · MartsPlaza',
  robots: { index: false, follow: false },
};

export default function SupportPage() {
  return <SupportWorkspace />;
}
