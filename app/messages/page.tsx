import { Suspense } from 'react';
import { serverSession } from '@/lib/server/backend';
import SessionGate from '@/components/sessionGate';
import ConversationWorkspace from '@/components/conversations/workspace';

export default async function Messages() {
  const user = await serverSession();
  return user ? (
    <Suspense fallback={<p className="p-6">Loading conversations…</p>}>
      <ConversationWorkspace key={user.id} viewerId={user.id} />
    </Suspense>
  ) : (
    <SessionGate />
  );
}
