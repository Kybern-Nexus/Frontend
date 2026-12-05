'use client';

import Link from 'next/link';
import { useAuth } from '@/hooks/useAuth';
import { PageLoadingSkeleton } from '@/components/ui/loading-skeletons';
import dash from '@/components/seller/MerchantDashboard.module.css';
import ShippingSettings from './shipping-settings';

export default function ShippingSetupPage() {
  const { user, isInitializing } = useAuth();

  if (isInitializing) {
    return <PageLoadingSkeleton variant="workspace" label="Loading shipping settings…" />;
  }

  if (!user || user.role !== 'MERCHANT') {
    return (
      <div className={dash.container}>
        <section className={dash.card}>
          <h1 className={dash.pageTitle}>Merchant access required</h1>
          <p className="text-sm text-[var(--muted)] my-3">
            Sign in with your merchant account to configure your store pickup address and courier
            packaging profiles.
          </p>
          <Link href="/login" className={dash.primaryBtn}>
            Sign in
          </Link>
        </section>
      </div>
    );
  }

  return (
    <div className={dash.container}>
      <div className={dash.dashboardTop}>
        <div>
          <span className={dash.eyebrow}>Courier &amp; pickup setup</span>
          <h1 className={dash.pageTitle}>Shipping &amp; couriers</h1>
          <p className="text-xs text-[var(--muted)] mt-1">
            Set your store’s pickup address and package weight profiles so buyers see accurate live
            delivery rates at checkout.
          </p>
        </div>
        <Link href="/fulfilment" className={dash.btnSecondarySmall}>
          ← Delivery &amp; pickup
        </Link>
      </div>

      <section className={dash.card}>
        <ShippingSettings principal={user.id} />
      </section>
    </div>
  );
}
