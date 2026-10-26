import Link from 'next/link';
import type { Metadata } from 'next';
import PlatformHeader from '@/components/navigation/PlatformHeader';
import PlatformFooter from '@/components/navigation/PlatformFooter';
import DiscoveryPreferencesForm from '@/components/feed/DiscoveryPreferencesForm';
import styles from '@/components/feed/discovery-preferences.module.css';
export const metadata: Metadata = {
  title: 'Discovery preferences | MartsPlaza',
  robots: { index: false, follow: false },
};
export default function DiscoveryPreferencesPage() {
  return (
    <div className={styles.page}>
      <PlatformHeader />
      <main className={styles.main}>
        <div className={styles.top}>
          <span className={styles.eyebrow}>Your account. Your preferences.</span>
          <h1>Make yourself comfortable</h1>
          <p className={styles.copy}>
            Adjust what you discover. You can always return to the general feed.
          </p>
        </div>
        <div className={styles.grid}>
          <section className={styles.card}>
            <h2>Discovery preferences</h2>
            <DiscoveryPreferencesForm />
          </section>
          <aside className={`${styles.card} ${styles.aside}`}>
            <span className={styles.eyebrow}>A market full of possibilities</span>
            <h2>Your next good find awaits.</h2>
            <p className={styles.copy}>
              Interests are a starting point. Visit any merchant’s store to explore only their
              products, with search and filters kept inside that shop.
            </p>
            <Link href="/" className={styles.link}>
              Back to your feed →
            </Link>
          </aside>
        </div>
      </main>
      <PlatformFooter />
    </div>
  );
}
