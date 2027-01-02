import type { Metadata } from 'next';
import DispatchRiderClient from './DispatchRiderClient';

export const metadata: Metadata = {
  title: 'Dispatch Delivery',
  description: 'MartsPlaza local partner dispatch handover view.',
  referrer: 'no-referrer',
  robots: {
    index: false,
    follow: false,
    nocache: true,
    googleBot: {
      index: false,
      follow: false,
      noimageindex: true,
    },
  },
};

export const dynamic = 'force-dynamic';

export default async function DispatchRiderPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  return <DispatchRiderClient token={token} />;
}
