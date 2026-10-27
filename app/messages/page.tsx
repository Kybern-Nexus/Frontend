import { Suspense } from 'react';
import type { Metadata } from 'next';
import { serverSession } from '@/lib/server/backend';
import SessionGate from '@/components/sessionGate';
import ConversationWorkspace from '@/components/conversations/workspace';
import PlatformHeader from '@/components/navigation/PlatformHeader';
import PlatformFooter from '@/components/navigation/PlatformFooter';

export const metadata: Metadata = {
  title: 'Messages · MartsPlaza',
  description: 'Connect with stores, negotiate prices and review structured terms on MartsPlaza.',
};

export default async function Messages() {
  const user = await serverSession();
  return (
    <div className="min-h-screen flex flex-col bg-[var(--paper)] text-[var(--ink)]">
      <PlatformHeader />
      <div className="flex-1">
        {user ? (
          <Suspense
            fallback={<p className="p-8 text-center text-[var(--muted)]">Loading conversations…</p>}
          >
            <ConversationWorkspace key={user.id} viewerId={user.id} />
          </Suspense>
        ) : (
          <SessionGate />
        )}
      </div>
      <PlatformFooter />
    </div>
  );
}
