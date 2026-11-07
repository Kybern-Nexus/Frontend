import { redirect } from 'next/navigation';
import { privateMetadata } from '@/lib/server/site';
import { serverSession } from '@/lib/server/backend';
import SessionGate from '@/components/sessionGate';
import MerchantWorkspaceShell from '@/components/seller/MerchantWorkspaceShell';

export const metadata = privateMetadata;

export default async function SellerLayout({ children }: { children: React.ReactNode }) {
  const user = await serverSession();
  if (!user) return <SessionGate />;
  if (user.role !== 'MERCHANT') redirect('/');
  return <MerchantWorkspaceShell>{children}</MerchantWorkspaceShell>;
}
