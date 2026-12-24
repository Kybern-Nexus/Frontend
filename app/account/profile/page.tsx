import Link from 'next/link';
import type { Metadata } from 'next';
import PlatformHeader from '@/components/navigation/PlatformHeader';
import PlatformFooter from '@/components/navigation/PlatformFooter';
import ProfileForm from '@/components/account/ProfileForm';
import SavedAddressCard from '@/components/account/SavedAddressCard';
import styles from '@/components/feed/discovery-preferences.module.css';

export const metadata: Metadata = {
  title: 'My Profile | MartsPlaza',
  robots: { index: false, follow: false },
};

export default function ProfilePage() {
  return (
    <div className={styles.page}>
      <PlatformHeader />
      <main className={styles.main}>
        <div className={styles.top}>
          <span className={styles.eyebrow}>Your account</span>
          <h1>My Profile</h1>
          <p className={styles.copy}>
            Keep your contact phone number up to date for checkout and manage your sign-in password.
          </p>
        </div>
        <div className={styles.grid}>
          <div className="space-y-6">
            <section className={styles.card}>
              <ProfileForm />
            </section>
            <section className={styles.card}>
              <SavedAddressCard />
            </section>
          </div>
          <aside className={`${styles.card} ${styles.aside}`}>
            <span className={styles.eyebrow}>Account security &amp; orders</span>
            <h2>Ready for checkout.</h2>
            <p className={styles.copy}>
              A verified phone number helps couriers reach you for MartsPlaza delivery updates.
            </p>
            <Link href="/orders" className={styles.link}>
              View my orders →
            </Link>
          </aside>
        </div>
      </main>
      <PlatformFooter />
    </div>
  );
}
