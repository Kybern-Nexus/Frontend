import type { Metadata } from 'next';
import Link from 'next/link';
import styles from '@/components/seller/MerchantDashboard.module.css';
export const metadata: Metadata = {
  title: 'Help & support · MartsPlaza',
  robots: { index: false, follow: false },
};
export default function Page() {
  return (
    <div className={styles.container}>
      <div className={styles.dashboardTop}>
        <div>
          <span className={styles.eyebrow}>Merchant assistance</span>
          <h1 className={styles.pageTitle}>Help & support</h1>
        </div>
      </div>
      <section className={styles.card}>
        <h2 className="text-lg font-bold">Platform support requests are not available yet</h2>
        <p className="my-4">
          Your buyer and store conversations are separate from MartsPlaza support. For questions
          about an existing sale, review its order and continue the conversation with that customer.
        </p>
        <Link className={styles.primaryBtn} href="/seller/orders">
          Review store orders →
        </Link>
      </section>
    </div>
  );
}
