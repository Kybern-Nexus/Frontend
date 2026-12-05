import type { Metadata } from 'next';
import Link from 'next/link';
import ProfileForm from '@/components/account/ProfileForm';
import styles from '@/components/seller/MerchantDashboard.module.css';

export const metadata: Metadata = {
  title: 'Merchant Profile · MartsPlaza',
  robots: { index: false, follow: false },
};

export default function SellerProfilePage() {
  return (
    <div className={styles.container}>
      <div className={styles.dashboardTop}>
        <div>
          <span className={styles.eyebrow}>Account &amp; security</span>
          <h1 className={styles.pageTitle}>My profile</h1>
          <p className="text-xs text-[var(--muted)] mt-1">
            Update your contact phone number and manage your account password without leaving your
            store workspace.
          </p>
        </div>
        <Link href="/seller/verification" className={styles.secondaryBtn}>
          Bank &amp; verification →
        </Link>
      </div>

      <section className={styles.card}>
        <ProfileForm />
      </section>
    </div>
  );
}
