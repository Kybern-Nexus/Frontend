import { AccessDeniedState } from '@/components/ui/access-denied';

export const metadata = {
  title: 'Access Denied | MartsPlaza',
  robots: { index: false, follow: false },
};

export default function AccessDeniedPage() {
  return (
    <main className="min-h-screen bg-[var(--paper)]">
      <AccessDeniedState />
    </main>
  );
}
