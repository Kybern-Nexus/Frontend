import type { Metadata } from 'next';
import { serverSession } from '@/lib/server/backend';
import SessionGate from '@/components/sessionGate';
import SupportWorkspace from '@/components/support/SupportWorkspace';

export const metadata: Metadata = {
  title: 'Support workspace · MartsPlaza',
  robots: { index: false, follow: false },
};

export default async function SupportPage() {
  if (!(await serverSession())) return <SessionGate />;
  return <SupportWorkspace />;
}
