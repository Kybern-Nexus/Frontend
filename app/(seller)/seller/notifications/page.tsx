import type { Metadata } from 'next';
import NotificationsView from '@/components/notifications/NotificationsView';

export const metadata: Metadata = {
  title: 'Notifications · MartsPlaza',
  robots: { index: false, follow: false },
};

export default function Page() {
  return <NotificationsView />;
}
