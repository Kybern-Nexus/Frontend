import ConversationWorkspace from '@/components/conversations/workspace';
import { serverSession } from '@/lib/server/backend';
import SessionGate from '@/components/sessionGate';
export default async function Conversations() {
  const user = await serverSession();
  return user ? <ConversationWorkspace key={user.id} viewerId={user.id} /> : <SessionGate />;
}
