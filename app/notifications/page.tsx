import type { Metadata } from 'next';
import PlatformHeader from '@/components/navigation/PlatformHeader';
import PlatformFooter from '@/components/navigation/PlatformFooter';
import NotificationsView from '@/components/notifications/NotificationsView';

export const metadata: Metadata = {
  title: 'Your updates & notifications | MartsPlaza',
  description: 'Review orders, conversations and important account updates on MartsPlaza.',
  robots: { index: false, follow: false },
};

export default function NotificationsPage() {
  return (
    <div className="min-h-screen flex flex-col bg-[var(--paper)] text-[var(--ink)]">
      <PlatformHeader />
      <main className="flex-1">
        <NotificationsView />
      </main>
      <PlatformFooter />
    </div>
  );
}
