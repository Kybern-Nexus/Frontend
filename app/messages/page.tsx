import { Suspense } from 'react';
import type { Metadata } from 'next';
import { serverSession } from '@/lib/server/backend';
import ConversationEntry from '@/components/conversations/entry';
import PlatformHeader from '@/components/navigation/PlatformHeader';
import PlatformFooter from '@/components/navigation/PlatformFooter';
import styles from '@/components/conversations/messages.module.css';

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
        <Suspense
          fallback={
            <main className={styles.container} aria-busy="true">
              <div className={styles.pageTop}>
                <h1 className={styles.pageTitle}>A conversation goes a long way.</h1>
                <p className={styles.pageSubtitle}>
                  One relationship with the store. Clear terms for every purchase.
                </p>
              </div>
              <section className={styles.layout}>
                <p role="status" className="p-8 text-center text-[var(--muted)]">
                  Loading conversations…
                </p>
              </section>
            </main>
          }
        >
          <ConversationEntry viewerId={user?.id} />
        </Suspense>
      </div>
      <PlatformFooter />
    </div>
  );
}
