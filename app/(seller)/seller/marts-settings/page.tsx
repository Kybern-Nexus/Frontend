import Preferences from '@/components/conversations/preferences';
import { serverSession } from '@/lib/server/backend';
import SessionGate from '@/components/sessionGate';

export default async function MartsSettingsPage({
  searchParams,
}: {
  searchParams: Promise<{ product_id?: string }>;
}) {
  const params = await searchParams;
  const user = await serverSession();
  return user ? (
    <Preferences key={user.id} productId={params.product_id} viewerId={user.id} />
  ) : (
    <SessionGate />
  );
}
