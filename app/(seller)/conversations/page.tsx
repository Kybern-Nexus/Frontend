import { Suspense } from 'react';
import ConversationWorkspace from '@/components/conversations/workspace';
import { serverSession } from '@/lib/server/backend';
import SessionGate from '@/components/sessionGate';

export default async function Conversations() {
  const user = await serverSession();
  return user ? (
    <Suspense fallback={<p className="p-6">Loading conversations…</p>}>
      <ConversationWorkspace key={user.id} viewerId={user.id} />
    </Suspense>
  ) : (
    <SessionGate />
  );
}
