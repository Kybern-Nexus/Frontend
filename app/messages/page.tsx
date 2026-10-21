import { serverSession } from '@/lib/server/backend';
import SessionGate from '@/components/sessionGate';
import ConversationWorkspace from '@/components/conversations/workspace';
export default async function Messages() {
  const user = await serverSession();
  return user ? <ConversationWorkspace key={user.id} viewerId={user.id} /> : <SessionGate />;
}
