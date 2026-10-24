'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { toast } from 'react-toastify';
import api from '@/config/axiosConfig';
import styles from './MerchantDashboard.module.css';

interface StoreData {
  id?: string;
  name: string;
  location: string;
  presence: 'Available' | 'Away';
  accepting: boolean;
  store_status: 'ACTIVE' | 'INACTIVE';
  logo?: string;
}

interface OrderRecord {
  id: string;
  productName: string;
  qty: number;
  days: number;
  status: 'Preparing' | 'Dispatched' | 'Handover verified' | 'Completed' | 'Disputed';
  bucket: 'available' | 'pending' | 'held';
  buyer: string;
  amount: number;
}

const SAMPLE_ORDERS: OrderRecord[] = [
  {
    id: 'MP-1048',
    productName: 'Fresh Red Peppers (Rodo)',
    qty: 2,
    days: 0,
    status: 'Preparing',
    bucket: 'pending',
    buyer: 'Tomi A.',
    amount: 5000,
  },
  {
    id: 'MP-1047',
    productName: 'Hand-woven Raffia Basket',
    qty: 1,
    days: 1,
    status: 'Dispatched',
    bucket: 'pending',
    buyer: 'Bola O.',
    amount: 15000,
  },
  {
    id: 'MP-1046',
    productName: 'Fresh Red Peppers (Rodo)',
    qty: 3,
    days: 3,
    status: 'Handover verified',
    bucket: 'pending',
    buyer: 'Chidi E.',
    amount: 7500,
  },
  {
    id: 'MP-1045',
    productName: 'Oloyin Honey Beans',
    qty: 2,
    days: 4,
    status: 'Completed',
    bucket: 'available',
    buyer: 'Titi K.',
    amount: 9600,
  },
  {
    id: 'MP-1044',
    productName: 'Hand-woven Raffia Basket',
    qty: 2,
    days: 5,
    status: 'Completed',
    bucket: 'available',
    buyer: 'Uche N.',
    amount: 30000,
  },
  {
    id: 'MP-1043',
    productName: 'Fresh Red Peppers (Rodo)',
    qty: 1,
    days: 6,
    status: 'Disputed',
    bucket: 'held',
    buyer: 'Seyi F.',
    amount: 2500,
  },
];

export default function MerchantDashboard() {
  const router = useRouter();

  // Store state
  const [store, setStore] = useState<StoreData>({
    name: 'Shola Grocery Mart',
    location: 'Lagos, Nigeria',
    presence: 'Available',
    accepting: true,
    store_status: 'ACTIVE',
  });

  // Reporting period
  const [reportPeriod, setReportPeriod] = useState<1 | 7 | 30>(7);
  const [reportingPayout, setReportingPayout] = useState(0);

  // Catalog summaries
  const [productsCount, setProductsCount] = useState(3);
  const [publishedCount, setPublishedCount] = useState(2);
  const [draftsCount, setDraftsCount] = useState(1);
  const [lowStockCount, setLowStockCount] = useState(1);
  const [variantsCount, setVariantsCount] = useState(5);
  const [lowStockVariants, setLowStockVariants] = useState<any[]>([]);

  // Modals
  const [availabilityModal, setAvailabilityModal] = useState(false);
  const [payoutModal, setPayoutModal] = useState(false);
  const [payoutAmount, setPayoutAmount] = useState('');
  const [ordersModalKind, setOrdersModalKind] = useState<string | null>(null);

  // Load store profile & products
  useEffect(() => {
    // Check API or local storage for store
    api
      .get('/api/v1/store/store')
      .then((res) => {
        if (res.data) {
          setStore({
            id: res.data.id,
            name: res.data.store_name || res.data.name || 'Your Store',
            location: res.data.location || 'Lagos, Nigeria',
            presence: res.data.merchant_presence === 'away' ? 'Away' : 'Available',
            accepting: res.data.accepting_orders ?? true,
            store_status: res.data.store_status || 'ACTIVE',
            logo: res.data.logo_url,
          });
        }
      })
      .catch(() => {
        // Fallback local storage
        try {
          const saved = localStorage.getItem('mp_merchant_store');
          if (saved) {
            const p = JSON.parse(saved);
            setStore((prev) => ({
              ...prev,
              name: p.name || prev.name,
              location: p.city ? `${p.city}, Nigeria` : prev.location,
              logo: p.logo,
            }));
          }
        } catch {
          // Ignore
        }
      });

    // Load products count
    try {
      const savedProds = localStorage.getItem('mp_merchant_products');
      if (savedProds) {
        const prods = JSON.parse(savedProds);
        if (Array.isArray(prods)) {
          setProductsCount(prods.length);
          const pub = prods.filter((p: any) => (p.status || p.state) === 'published').length;
          const drf = prods.filter((p: any) => (p.status || p.state) === 'draft').length;
          setPublishedCount(pub);
          setDraftsCount(drf);

          const allVars = prods.flatMap((p: any) =>
            (p.variants || []).map((v: any) => ({ ...v, product: p }))
          );
          setVariantsCount(allVars.length);
          const low = allVars.filter((v: any) => Number(v.stock || 0) < 5);
          setLowStockCount(low.length);
          setLowStockVariants(low);
        }
      }
    } catch {
      // Ignore
    }
  }, []);

  // Filter orders by selected period
  const ordersInPeriod = SAMPLE_ORDERS.filter((o) => o.days < reportPeriod);
  const totalSalesInPeriod = ordersInPeriod.reduce((sum, o) => sum + o.amount, 0);
  const avgOrderValue = ordersInPeriod.length ? totalSalesInPeriod / ordersInPeriod.length : 0;

  // Balances
  const availableBase = SAMPLE_ORDERS.filter((o) => o.bucket === 'available').reduce(
    (s, o) => s + o.amount,
    0
  );
  const pendingTotal = SAMPLE_ORDERS.filter((o) => o.bucket === 'pending').reduce(
    (s, o) => s + o.amount,
    0
  );
  const heldTotal = SAMPLE_ORDERS.filter((o) => o.bucket === 'held').reduce(
    (s, o) => s + o.amount,
    0
  );
  const processingTotal = 24000 + reportingPayout;
  const availableToWithdraw = Math.max(0, availableBase - processingTotal);

  // SVG Chart Calculation
  const daysArray = Array.from({ length: reportPeriod }, (_, i) => {
    const dayOffset = reportPeriod - 1 - i;
    const dailyTotal = ordersInPeriod
      .filter((o) => o.days === dayOffset)
      .reduce((sum, o) => sum + o.amount, 0);
    return { dayOffset, amount: dailyTotal };
  });

  const maxVal = Math.max(1, ...daysArray.map((d) => d.amount));
  const chartWidth = 640;
  const chartHeight = 140;
  const pointsString = daysArray
    .map((d, i) => {
      const x =
        reportPeriod === 1 ? chartWidth / 2 : 18 + (i * (chartWidth - 36)) / (reportPeriod - 1);
      const y = chartHeight - 15 - (d.amount / maxVal) * (chartHeight - 35);
      return `${x},${y}`;
    })
    .join(' ');

  // Quick Action: Export CSV
  const handleExportCSV = () => {
    const lines = [
      'Order ID,Product,Quantity,Amount (NGN),Status,Buyer',
      ...ordersInPeriod.map((o) =>
        [o.id, `"${o.productName}"`, o.qty, o.amount, o.status, `"${o.buyer}"`].join(',')
      ),
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `martsplaza-sales-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast.success('Sales report exported as CSV.');
  };

  // Quick Action: Copy Store Link
  const handleCopyStoreLink = () => {
    const link = `${window.location.origin}/store/${store.id || '1'}`;
    navigator.clipboard.writeText(link);
    toast.success('Storefront link copied to clipboard!');
  };

  // Payout request submit
  const handlePayoutSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const amt = parseFloat(payoutAmount);
    if (isNaN(amt) || amt <= 0 || amt > availableToWithdraw) {
      toast.error('Enter a valid payout amount within available funds.');
      return;
    }
    setReportingPayout((prev) => prev + amt);
    setPayoutModal(false);
    toast.success(`Payout of ₦${amt.toLocaleString()} requested! Funds moved to processing.`);
  };

  return (
    <div className={styles.container}>
      {/* Top Header */}
      <div className={styles.pageTop}>
        <div>
          <span className={styles.eyebrow}>YOUR STORE, IN FOCUS</span>
          <h1 className={styles.pageTitle}>Let’s make today a good one.</h1>
          <p className={styles.subheading}>
            A clear view of your shop, and what to take care of next.
          </p>
        </div>
        <Link href="/add-product" className={styles.primaryBtn}>
          <span>+</span> Add product
        </Link>
      </div>

      {/* Store Identity Banner */}
      <section className={styles.dashboardStore}>
        <div className={styles.storeIdentity}>
          <div className={styles.storeAvatar}>
            {store.logo ? (
              <img src={store.logo} alt={store.name} />
            ) : (
              store.name.slice(0, 2).toUpperCase()
            )}
          </div>
          <div className={styles.storeMeta}>
            <h2>{store.name}</h2>
            <p>{store.location}</p>
            <Link href="/store" className={styles.storefrontLink}>
              View your storefront →
            </Link>
          </div>
        </div>

        <div className={styles.dashboardStatus}>
          <span
            className={`${styles.pill} ${store.store_status === 'ACTIVE' ? styles.pillGreen : ''}`}
          >
            {store.store_status === 'ACTIVE' ? 'Store active' : 'Store inactive'}
          </span>
          <span className={styles.pill}>You’re {store.presence.toLowerCase()}</span>
          <span
            className={`${styles.pill} ${store.accepting ? styles.pillGreen : styles.pillOrange}`}
          >
            {store.accepting ? 'Online orders enabled' : 'Online orders paused'}
          </span>
        </div>

        <button
          type="button"
          className={styles.btnSecondarySmall}
          onClick={() => setAvailabilityModal(true)}
        >
          Manage availability
        </button>
      </section>

      {/* Reporting Notice */}
      <div className={styles.reportingNotice}>
        <span>ℹ️</span>
        <div>
          <strong>Sample business activity</strong> · Reporting preview. Amounts, orders and charts
          are illustrative; no live funds or transactions.
        </div>
      </div>

      {/* Money Cards */}
      <div className={styles.reportMoneyGrid}>
        <div
          className={`${styles.moneyCard} ${styles.moneyFeatured}`}
          onClick={() => setPayoutModal(true)}
        >
          <div className={styles.moneyHeader}>
            <span>Available to withdraw</span>
            <span>→</span>
          </div>
          <strong className={styles.moneyAmount}>₦{availableToWithdraw.toLocaleString()}</strong>
          <small className={styles.moneyDesc}>Released, undisputed proceeds</small>
        </div>

        <div className={styles.moneyCard}>
          <div className={styles.moneyHeader}>
            <span>Pending proceeds</span>
          </div>
          <strong className={styles.moneyAmount}>₦{pendingTotal.toLocaleString()}</strong>
          <small className={styles.moneyDesc}>Awaiting release conditions</small>
        </div>

        <div className={styles.moneyCard}>
          <div className={styles.moneyHeader}>
            <span>Payouts processing</span>
          </div>
          <strong className={styles.moneyAmount}>₦{processingTotal.toLocaleString()}</strong>
          <small className={styles.moneyDesc}>Already requested for bank payout</small>
        </div>

        <div className={styles.moneyCard}>
          <div className={styles.moneyHeader}>
            <span>Disputed / held</span>
          </div>
          <strong className={styles.moneyAmount}>₦{heldTotal.toLocaleString()}</strong>
          <small className={styles.moneyDesc}>Affected goods awaiting resolution</small>
        </div>
      </div>

      <div className={styles.dashboardFinanceActions}>
        <button
          type="button"
          className={styles.btnSecondarySmall}
          onClick={() => setOrdersModalKind('all')}
        >
          View proceeds breakdown →
        </button>
        <button
          type="button"
          className={styles.primaryBtn}
          onClick={() => {
            setPayoutAmount(String(availableToWithdraw));
            setPayoutModal(true);
          }}
        >
          Request payout
        </button>
      </div>

      {/* Report Grid (Chart & Orders Queue) */}
      <div className={styles.dashboardReportGrid}>
        {/* Sales Performance Chart */}
        <section className={styles.card}>
          <div className={styles.cardHead}>
            <div>
              <h2>Sales performance</h2>
              <p>Paid goods value · refunds tracked separately</p>
            </div>
            <select
              className={styles.reportPeriodSelect}
              value={reportPeriod}
              onChange={(e) => setReportPeriod(Number(e.target.value) as any)}
              aria-label="Reporting period"
            >
              <option value={1}>Today</option>
              <option value={7}>Last 7 days</option>
              <option value={30}>Last 30 days</option>
            </select>
          </div>

          <div className={styles.chartSummary}>
            <strong className={styles.chartTotal}>₦{totalSalesInPeriod.toLocaleString()}</strong>
            <span className={styles.chartMeta}>
              {ordersInPeriod.length} paid orders · ₦{Math.round(avgOrderValue).toLocaleString()}{' '}
              average order
            </span>
          </div>

          <svg
            className={styles.salesChartSvg}
            viewBox="0 0 640 140"
            role="img"
            aria-label={`Sales over ${reportPeriod} days`}
          >
            <defs>
              <linearGradient id="salesGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#ea6f08" stopOpacity="0.25" />
                <stop offset="100%" stopColor="#ea6f08" stopOpacity="0" />
              </linearGradient>
            </defs>
            <line
              x1="0"
              x2="640"
              y1="30"
              y2="30"
              stroke="rgba(200,200,200,0.2)"
              strokeDasharray="4 4"
            />
            <line
              x1="0"
              x2="640"
              y1="75"
              y2="75"
              stroke="rgba(200,200,200,0.2)"
              strokeDasharray="4 4"
            />
            <line
              x1="0"
              x2="640"
              y1="120"
              y2="120"
              stroke="rgba(200,200,200,0.2)"
              strokeDasharray="4 4"
            />

            <polygon
              points={`${pointsString} ${reportPeriod === 1 ? chartWidth / 2 : chartWidth - 18},135 ${
                reportPeriod === 1 ? chartWidth / 2 : 18
              },135`}
              fill="url(#salesGrad)"
            />
            <polyline
              points={pointsString}
              fill="none"
              stroke="#ea6f08"
              strokeWidth="3"
              strokeLinejoin="round"
            />
            {daysArray.map((d, i) => {
              const x =
                reportPeriod === 1
                  ? chartWidth / 2
                  : 18 + (i * (chartWidth - 36)) / (reportPeriod - 1);
              const y = chartHeight - 15 - (d.amount / maxVal) * (chartHeight - 35);
              return <circle key={i} cx={x} cy={y} r="4" fill="#ea6f08" />;
            })}
          </svg>

          <div className={styles.chartAxis}>
            <span>{reportPeriod === 1 ? 'Today' : `${reportPeriod} days ago`}</span>
            <span>Today</span>
          </div>
        </section>

        {/* Order Queues */}
        <section className={styles.card}>
          <div className={styles.cardHead}>
            <div>
              <h2>Orders to take care of</h2>
              <p>Active and pending orders</p>
            </div>
            <button
              type="button"
              className={styles.btnSecondarySmall}
              onClick={() => setOrdersModalKind('all')}
            >
              View all →
            </button>
          </div>

          <div className={styles.orderQueuesList}>
            <div
              className={styles.orderQueueItem}
              onClick={() => setOrdersModalKind('awaiting')}
              style={{ cursor: 'pointer' }}
            >
              <span>Awaiting fulfilment</span>
              <strong className={styles.queueCount}>
                {SAMPLE_ORDERS.filter((o) => o.status === 'Preparing').length}
              </strong>
            </div>

            <div
              className={styles.orderQueueItem}
              onClick={() => setOrdersModalKind('progress')}
              style={{ cursor: 'pointer' }}
            >
              <span>In progress</span>
              <strong className={styles.queueCount}>
                {
                  SAMPLE_ORDERS.filter((o) =>
                    ['Dispatched', 'Handover verified'].includes(o.status)
                  ).length
                }
              </strong>
            </div>

            <div
              className={styles.orderQueueItem}
              onClick={() => setOrdersModalKind('disputed')}
              style={{ cursor: 'pointer' }}
            >
              <span>Disputed</span>
              <strong className={styles.queueCount}>
                {SAMPLE_ORDERS.filter((o) => o.status === 'Disputed').length}
              </strong>
            </div>
          </div>
        </section>
      </div>

      {/* Quick Tools Bar */}
      <div className={styles.dashboardQuickTools}>
        <Link href="/add-product" className={styles.toolButton}>
          <span className={styles.toolIcon}>+</span>
          <span>Add product</span>
        </Link>
        <button
          type="button"
          className={styles.toolButton}
          onClick={() => router.push('/inventory')}
        >
          <span className={styles.toolIcon}>📦</span>
          <span>Record external sale</span>
        </button>
        <Link href="/messages" className={styles.toolButton}>
          <span className={styles.toolIcon}>💬</span>
          <span>Review conversations</span>
        </Link>
        <Link href="/selling-preferences" className={styles.toolButton}>
          <span className={styles.toolIcon}>✨</span>
          <span>PricePal settings</span>
        </Link>
        <button type="button" className={styles.toolButton} onClick={handleCopyStoreLink}>
          <span className={styles.toolIcon}>🔗</span>
          <span>Share store</span>
        </button>
        <button type="button" className={styles.toolButton} onClick={handleExportCSV}>
          <span className={styles.toolIcon}>📥</span>
          <span>Export sales</span>
        </button>
      </div>

      {/* Top Products */}
      <section className={styles.card} style={{ marginBottom: 28 }}>
        <div className={styles.cardHead}>
          <div>
            <h2>Top products</h2>
            <p>By paid goods value in selected period</p>
          </div>
          <Link href="/inventory" className={styles.storefrontLink}>
            All inventory →
          </Link>
        </div>

        <div className={styles.topProductsList}>
          <div className={styles.topProductRow}>
            <span className={styles.topRank}>1</span>
            <img src="/assets/apple.png" alt="Rodo" className={styles.topThumb} />
            <div className={styles.topInfo}>
              <strong>Fresh Red Peppers (Rodo)</strong>
              <small>6 units sold</small>
            </div>
            <strong className={styles.topTotal}>₦15,000</strong>
          </div>

          <div className={styles.topProductRow}>
            <span className={styles.topRank}>2</span>
            <img src="/assets/basket.png" alt="Basket" className={styles.topThumb} />
            <div className={styles.topInfo}>
              <strong>Hand-woven Raffia Basket</strong>
              <small>3 units sold</small>
            </div>
            <strong className={styles.topTotal}>₦45,000</strong>
          </div>
        </div>
      </section>

      {/* Catalog Health */}
      <h2 style={{ fontSize: 20, fontWeight: 700, margin: '28px 0 16px' }}>Catalog health</h2>
      <div className={styles.catalogHealthGrid}>
        <div className={styles.healthMetricBtn} onClick={() => router.push('/inventory')}>
          <span>Published products</span>
          <strong>{publishedCount}</strong>
          <small>Visible in your catalog →</small>
        </div>
        <div className={styles.healthMetricBtn} onClick={() => router.push('/inventory')}>
          <span>Product drafts</span>
          <strong>{draftsCount}</strong>
          <small>Ready when you are →</small>
        </div>
        <div className={styles.healthMetricBtn} onClick={() => router.push('/inventory')}>
          <span>Low-stock variants</span>
          <strong>{lowStockCount}</strong>
          <small>Fewer than 5 available →</small>
        </div>
        <div className={styles.healthMetricBtn} onClick={() => router.push('/inventory')}>
          <span>Active variants</span>
          <strong>{variantsCount}</strong>
          <small>Across unarchived products →</small>
        </div>
      </div>

      {/* Main Grid: Tasks & Aside */}
      <div className={styles.dashboardMainGrid}>
        {/* Next Steps */}
        <section className={styles.card}>
          <div className={styles.cardHead}>
            <div>
              <h2>Your next steps</h2>
              <p>A little attention goes a long way.</p>
            </div>
            <span className={styles.pill}>Action tasks</span>
          </div>

          <div className={styles.dashboardTasks}>
            {draftsCount > 0 && (
              <div className={styles.taskItem}>
                <div className={styles.taskIcon}>📦</div>
                <div className={styles.taskBody}>
                  <h3>
                    {draftsCount} product draft{draftsCount === 1 ? ' is' : 's are'} waiting
                  </h3>
                  <p>Review the details and publish when you’re ready.</p>
                  <Link href="/inventory" className={styles.taskAction}>
                    Review drafts →
                  </Link>
                </div>
              </div>
            )}

            {lowStockCount > 0 && (
              <div className={styles.taskItem}>
                <div className={styles.taskIcon}>⚠️</div>
                <div className={styles.taskBody}>
                  <h3>
                    {lowStockCount} variant{lowStockCount === 1 ? ' needs' : 's need'} a stock check
                  </h3>
                  <p>Review available quantities and record any restocks or sales.</p>
                  <Link href="/inventory" className={styles.taskAction}>
                    Check stock →
                  </Link>
                </div>
              </div>
            )}

            <div className={styles.taskItem}>
              <div className={styles.taskIcon}>+</div>
              <div className={styles.taskBody}>
                <h3>Add more goods to your shelf</h3>
                <p>Bring your store to life with products customers love to discover.</p>
                <Link href="/add-product" className={styles.taskAction}>
                  Add another product →
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* Aside */}
        <aside className={styles.asideStack}>
          <div className={styles.card}>
            <h2 style={{ fontSize: 18, marginBottom: 8 }}>Keep the conversation going.</h2>
            <p
              style={{ fontSize: 13, color: 'var(--muted)', lineHeight: 1.6, margin: '0 0 18px 0' }}
            >
              Open your store conversations to respond to customers and review PricePal negotiation
              activity.
            </p>
            <Link
              href="/messages"
              className={styles.primaryBtn}
              style={{ width: '100%', justifyContent: 'center' }}
            >
              Open conversations
            </Link>
          </div>

          <div className={styles.shareBanner}>
            <span className={styles.eyebrow}>BRING YOUR PEOPLE IN</span>
            <h2>
              Your store has a link.
              <br />
              Make it travel.
            </h2>
            <p>
              Share your storefront with customers who already know you—and those who are about to.
            </p>
            <button
              type="button"
              className={styles.btnSecondarySmall}
              onClick={handleCopyStoreLink}
              style={{ width: '100%', padding: '12px' }}
            >
              Copy storefront link →
            </button>
          </div>
        </aside>
      </div>

      {/* Availability Modal */}
      {availabilityModal && (
        <div className={styles.modalBackdrop} onClick={() => setAvailabilityModal(false)}>
          <div className={styles.modalCard} onClick={(e) => e.stopPropagation()}>
            <div className={styles.modalHead}>
              <h3 className={styles.modalTitle}>Your availability, clearly set</h3>
              <button
                type="button"
                className={styles.modalCloseBtn}
                onClick={() => setAvailabilityModal(false)}
              >
                ×
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                setAvailabilityModal(false);
                toast.success('Store availability updated successfully.');
              }}
            >
              <div className={styles.modalField}>
                <label>Merchant availability</label>
                <select
                  value={store.presence}
                  onChange={(e) => setStore({ ...store, presence: e.target.value as any })}
                >
                  <option value="Available">Available</option>
                  <option value="Away">Away</option>
                </select>
                <small>Being away doesn’t automatically pause orders.</small>
              </div>

              <div
                className={styles.modalField}
                style={{
                  flexDirection: 'row',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                }}
              >
                <div>
                  <strong>Accept online orders</strong>
                  <small style={{ display: 'block' }}>Inactive stores cannot accept orders.</small>
                </div>
                <input
                  type="checkbox"
                  checked={store.accepting}
                  onChange={(e) => setStore({ ...store, accepting: e.target.checked })}
                  style={{ width: 20, height: 20, accentColor: '#ea6f08' }}
                />
              </div>

              <div className={styles.modalActions}>
                <button
                  type="button"
                  className={styles.btnSecondarySmall}
                  onClick={() => setAvailabilityModal(false)}
                >
                  Cancel
                </button>
                <button type="submit" className={styles.primaryBtn}>
                  Save availability
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Payout Modal */}
      {payoutModal && (
        <div className={styles.modalBackdrop} onClick={() => setPayoutModal(false)}>
          <div className={styles.modalCard} onClick={(e) => e.stopPropagation()}>
            <div className={styles.modalHead}>
              <h3 className={styles.modalTitle}>Request a sample payout</h3>
              <button
                type="button"
                className={styles.modalCloseBtn}
                onClick={() => setPayoutModal(false)}
              >
                ×
              </button>
            </div>

            <form onSubmit={handlePayoutSubmit}>
              <p style={{ fontSize: 13, color: 'var(--muted)', margin: '0 0 16px 0' }}>
                ₦{availableToWithdraw.toLocaleString()} is currently available to withdraw.
              </p>

              <div className={styles.modalField}>
                <label>Amount (₦) *</label>
                <input
                  type="number"
                  min="1"
                  max={availableToWithdraw}
                  step="0.01"
                  value={payoutAmount}
                  onChange={(e) => setPayoutAmount(e.target.value)}
                  required
                />
              </div>

              <div className={styles.reportingNotice} style={{ margin: '14px 0' }}>
                <span>🛡️</span>
                <small>
                  Verified Nigerian bank beneficiary on file. No live bank transfer is sent in
                  prototype.
                </small>
              </div>

              <div className={styles.modalActions}>
                <button
                  type="button"
                  className={styles.btnSecondarySmall}
                  onClick={() => setPayoutModal(false)}
                >
                  Cancel
                </button>
                <button type="submit" className={styles.primaryBtn}>
                  Confirm payout request
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Orders Breakdown Modal */}
      {ordersModalKind && (
        <div className={styles.modalBackdrop} onClick={() => setOrdersModalKind(null)}>
          <div
            className={styles.modalCard}
            style={{ maxWidth: 640 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className={styles.modalHead}>
              <h3 className={styles.modalTitle}>Order Queues & Details</h3>
              <button
                type="button"
                className={styles.modalCloseBtn}
                onClick={() => setOrdersModalKind(null)}
              >
                ×
              </button>
            </div>

            <div style={{ maxHeight: 400, overflowY: 'auto' }}>
              {SAMPLE_ORDERS.map((o) => (
                <div
                  key={o.id}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: '12px 0',
                    borderBottom: '1px solid var(--line)',
                    fontSize: 13,
                  }}
                >
                  <div>
                    <strong>{o.id}</strong> · {o.productName} ({o.qty}x)
                    <div style={{ fontSize: 11, color: 'var(--muted)' }}>
                      Buyer: {o.buyer} · {o.days === 0 ? 'Today' : `${o.days} days ago`}
                    </div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <strong>₦{o.amount.toLocaleString()}</strong>
                    <div style={{ fontSize: 10, color: '#ea6f08', fontWeight: 700 }}>
                      {o.status}
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className={styles.modalActions} style={{ marginTop: 16 }}>
              <button
                type="button"
                className={styles.primaryBtn}
                onClick={() => setOrdersModalKind(null)}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
