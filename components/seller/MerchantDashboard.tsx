'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { isAxiosError } from 'axios';
import api from '@/config/axiosConfig';
import { catalogPage } from '@/lib/merchant-catalog';
import styles from './MerchantDashboard.module.css';
import MerchantBenefits from './MerchantBenefits';
type Store = {
  id: string;
  store_name: string;
  location: string;
  store_status: string;
  merchant_presence: 'available' | 'away';
  accepting_orders: boolean;
};
export default function MerchantDashboard() {
  const cache = useQueryClient();
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const store = useQuery({
    queryKey: ['merchant-dashboard-store'],
    retry: false,
    queryFn: async () => {
      try {
        return (await api.get<{ data: Store }>('/api/v1/store/store')).data.data;
      } catch (e) {
        if (isAxiosError(e) && e.response?.status === 404) return null;
        throw e;
      }
    },
  });
  const products = useQuery({
    queryKey: ['catalog', 'dashboard'],
    queryFn: () => catalogPage(),
    enabled: Boolean(store.data),
    retry: false,
  });
  async function save(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!store.data) return;
    const fields = new FormData(e.currentTarget);
    setBusy(true);
    setMessage('');
    try {
      await api.patch(`/api/v1/store/update/${store.data.id}`, {
        merchant_presence: fields.get('presence'),
        accepting_orders: fields.has('accepting'),
      });
      await cache.invalidateQueries({ queryKey: ['merchant-dashboard-store'] });
      setMessage('Availability saved.');
    } catch {
      setMessage('Could not confirm availability. Reload and try again.');
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className={styles.container}>
      <div className={styles.pageTop}>
        <div>
          <span className={styles.eyebrow}>YOUR STORE, IN FOCUS</span>
          <h1 className={styles.pageTitle}>Let’s make today a good one.</h1>
          <p className={styles.subheading}>
            A clear view of your shop, and what to take care of next.
          </p>
        </div>
        <Link href="/add-product" className={styles.primaryBtn}>
          + Add product
        </Link>
      </div>
      {store.isPending && <p role="status">Loading your store…</p>}
      {store.isError && (
        <p role="alert">
          Your store could not be loaded.{' '}
          <button onClick={() => void store.refetch()}>Try again</button>
        </p>
      )}
      {store.data === null && (
        <section className={styles.dashboardStore}>
          <h2>Your store starts here.</h2>
          <Link className={styles.primaryBtn} href="/create-store">
            Create your store
          </Link>
        </section>
      )}
      {store.data && (
        <>
          <section className={styles.dashboardStore}>
            <div className={styles.storeIdentity}>
              <div className={styles.storeAvatar}>
                {store.data.store_name.slice(0, 2).toUpperCase()}
              </div>
              <div className={styles.storeMeta}>
                <h2>{store.data.store_name}</h2>
                <p>{store.data.location}</p>
                <Link href={`/store/${store.data.id}`} className={styles.storefrontLink}>
                  View your storefront →
                </Link>
              </div>
            </div>
            <div className={styles.dashboardStatus}>
              <span className={styles.pill}>Store {store.data.store_status.toLowerCase()}</span>
              <span className={styles.pill}>You’re {store.data.merchant_presence}</span>
              <span className={styles.pill}>
                {store.data.accepting_orders ? 'Online orders enabled' : 'Online orders paused'}
              </span>
            </div>
          </section>
          <form
            onSubmit={save}
            className="rounded-xl border border-[var(--line)] p-5 mt-4 space-y-3"
            key={`${store.data.merchant_presence}:${store.data.accepting_orders}`}
          >
            <h2 className="font-bold">Your availability, clearly set</h2>
            <fieldset disabled={busy}>
              <label>
                Merchant availability
                <select
                  name="presence"
                  defaultValue={store.data.merchant_presence}
                  className="border p-2 m-2 bg-[var(--surface)]"
                >
                  <option value="available">Available</option>
                  <option value="away">Away</option>
                </select>
              </label>
              <label className="block">
                <input
                  type="checkbox"
                  name="accepting"
                  defaultChecked={store.data.accepting_orders}
                />{' '}
                Accept online orders
              </label>
              <button className={styles.primaryBtn}>Save availability</button>
            </fieldset>
            {message && <p role="status">{message}</p>}
          </form>
          <MerchantBenefits />
          <div className={styles.reportMoneyGrid}>
            {[
              'Available to withdraw',
              'Pending proceeds',
              'Payouts processing',
              'Disputed / held',
            ].map((label) => (
              <section className={styles.moneyCard} key={label}>
                <span>{label}</span>
                <strong className={styles.moneyAmount}>—</strong>
                <small className={styles.moneyDesc}>Payment reporting is not available yet.</small>
              </section>
            ))}
          </div>
          <section className="rounded-xl border border-[var(--line)] p-5">
            <h2 className="font-bold">Catalog on this page</h2>
            {products.isPending ? (
              <p>Loading catalog…</p>
            ) : products.isError ? (
              <p role="alert">Catalog could not be loaded.</p>
            ) : (
              <p>
                {products.data?.items.length} products ·{' '}
                {products.data?.items.filter((p) => p.state === 'published').length} published ·{' '}
                {products.data?.items.filter((p) => p.state === 'draft').length} drafts
              </p>
            )}
          </section>
        </>
      )}
      <nav className={styles.dashboardQuickTools} aria-label="Merchant tools">
        {[
          ['/inventory', 'Manage my inventory'],
          ['/seller/orders', 'Orders and fulfilment'],
          ['/selling-preferences', 'PricePal settings'],
          ['/fulfilment', 'Delivery and pickup'],
          ['/promotions', 'Store promotions'],
          ['/messages', 'Conversations'],
        ].map(([href, label]) => (
          <Link className={styles.toolButton} key={href} href={href}>
            {label}
          </Link>
        ))}
      </nav>
    </div>
  );
}
