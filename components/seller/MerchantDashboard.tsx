'use client';

import { InlineAlert } from '@/components/ui/inline-alert';
import { PageLoadingSkeleton, SkeletonBar } from '@/components/ui/loading-skeletons';
import { useState } from 'react';
import Modal from '@/components/modal/modal';
import Link from 'next/link';
import Image from 'next/image';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { isAxiosError } from 'axios';
import { Plus, X } from 'lucide-react';
import api from '@/config/axiosConfig';

import { formatProceedsMoney } from '@/lib/proceeds';
import { useAuth } from '@/hooks/useAuth';
import { publicImagePath, publicImageLoader } from '@/components/media/product-image';

import styles from './MerchantDashboard.module.css';
import CustomSelect from '../ui/customSelect';

type Store = {
  id: string;
  store_name: string;
  location: string;
  store_status: string;
  merchant_presence: 'available' | 'away';
  accepting_orders: boolean;
  verification_state?: string;
  logo_url?: string | null;
  description?: string | null;
  discovery_state?: string | null;
};

type CatalogHealth = {
  published: number;
  drafts: number;
  archived: number;
  total: number;
  low_stock_count: number;
  low_stock_threshold_base: string;
  low_stock_preview: {
    productId: string;
    productName: string;
    sku: string;
    variantName: string;
    availableCount: string;
    baseUnit: string;
  }[];
};

type ProceedsSummary = {
  store_name: string;
  currency: string;
  amount_unit: string;
  policy: string;
  coverage: string;
  held_minor: string | null;
  disputed_minor: string | null;
  available_minor: string | null;
  processing_minor: string | null;
  reconciliation_required: boolean;
  withdrawals_enabled: boolean;
  custody_provider_verified: boolean;
  message: string;
};

type Operations = {
  attention: {
    overdue_count: number;
    accepted_deals_last_7_days: number;
    deadlines: {
      order_id: string;
      reference: string;
      kind: string;
      due_at: string;
      overdue: boolean;
      waiting_for_buyer: boolean;
    }[];
    seller_reviews: {
      conversation_id: string;
      product_name: string;
      buyer_name: string;
      requested_at: string;
    }[];
  };
  timezone: string;
  generated_at: string;
  total_minor: string;
  average_minor: string;
  order_count: number;
  series: { date: string; total_minor: string; order_count: number }[];
  top_lines: {
    name: string;
    reference: string;
    quantity: string;
    unit: string;
    totalMinor: string;
  }[];
  queues: { awaiting_fulfilment: number; in_progress: number; disputed: number };
  marts: { pending_seller_decisions: number; open_assistant_sessions: number };
};

type EligibilityData = {
  status: string;
  withdrawals_enabled: boolean;
  bank_setup_available?: boolean;
  bank_configured?: boolean;
  message?: string;
};

type TableTab = 'products' | 'deadlines' | 'marts' | 'stock';

function formatShortDate(iso: string): string {
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return iso;
  return parsed.toLocaleDateString('en-NG', { month: 'short', day: 'numeric' });
}

export default function MerchantDashboard() {
  const { user } = useAuth();
  const cache = useQueryClient();
  const [availabilityModalOpen, setAvailabilityModalOpen] = useState(false);
  const [presence, setPresence] = useState<'available' | 'away'>('away');
  const [acceptingOrders, setAcceptingOrders] = useState(true);
  const [reportPeriod, setReportPeriod] = useState<number>(7);
  const [chartMetric, setChartMetric] = useState<'revenue' | 'orders'>('revenue');
  const [hoveredBarIdx, setHoveredBarIdx] = useState<number | null>(null);
  const [donutMode, setDonutMode] = useState<'catalog' | 'proceeds'>('catalog');
  const [activeTab, setActiveTab] = useState<TableTab>('products');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  const store = useQuery({
    queryKey: ['merchant-dashboard-store', user?.id],
    retry: false,
    queryFn: async () => {
      try {
        const res = await api.get<{ data: Store }>('/api/v1/store/store');
        const s = res.data.data;
        if (s) {
          setPresence(s.merchant_presence || 'available');
          setAcceptingOrders(s.accepting_orders ?? true);
        }
        return s;
      } catch (e) {
        if (isAxiosError(e) && e.response?.status === 404) return null;
        throw e;
      }
    },
  });

  const products = useQuery({
    queryKey: ['catalog', 'dashboard', user?.id],
    enabled: Boolean(store.data),
    retry: false,
    queryFn: async () => (await api.get<CatalogHealth>('/api/v1/merchant/workspace/catalog')).data,
  });

  const proceeds = useQuery({
    queryKey: ['merchant-dashboard-proceeds', user?.id],
    enabled: Boolean(store.data),
    retry: false,
    queryFn: async () => (await api.get<ProceedsSummary>('/api/v1/commerce/proceeds')).data,
  });

  const fulfilments = useQuery({
    queryKey: ['merchant-workspace-operations', user?.id, reportPeriod],
    enabled: Boolean(store.data),
    retry: false,
    queryFn: async () =>
      (
        await api.get<Operations>('/api/v1/merchant/workspace/operations', {
          params: { days: reportPeriod },
        })
      ).data,
  });

  const eligibility = useQuery({
    queryKey: ['payout-eligibility', user?.id],
    enabled: Boolean(store.data),
    retry: false,
    queryFn: async () => {
      try {
        return (await api.get<EligibilityData>('/api/v1/commerce/payouts/eligibility')).data;
      } catch (e) {
        if (isAxiosError(e) && (e.response?.status === 404 || e.response?.status === 403)) {
          return null;
        }
        throw e;
      }
    },
  });

  async function saveAvailability(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!store.data) return;
    setBusy(true);
    setMessage('');
    try {
      await api.patch(`/api/v1/store/update/${store.data.id}`, {
        merchant_presence: presence,
        accepting_orders: acceptingOrders,
      });
      await cache.invalidateQueries({ queryKey: ['merchant-dashboard-store', user?.id] });
      setMessage('Availability saved.');
      setTimeout(() => {
        setAvailabilityModalOpen(false);
        setMessage('');
      }, 500);
    } catch {
      setMessage('Could not confirm availability. Reload and try again.');
    } finally {
      setBusy(false);
    }
  }

  const storeInitials = (
    store.data?.store_name
      ? store.data.store_name
          .split(/\s+/)
          .map((w) => w[0])
          .slice(0, 2)
          .join('')
      : 'MS'
  ).toUpperCase();

  const financial = !proceeds.isError && !proceeds.isPending ? proceeds.data : null;
  const catalogHealth = !products.isError && !products.isPending ? products.data : undefined;
  const operations = !fulfilments.isError && !fulfilments.isPending ? fulfilments.data : undefined;

  const pendingHeldMinor =
    financial?.held_minor != null || financial?.processing_minor != null
      ? (
          BigInt(financial?.held_minor ?? '0') + BigInt(financial?.processing_minor ?? '0')
        ).toString()
      : null;

  const periodOrderCount = operations?.order_count ?? 0;
  const awaitingCount = operations?.queues.awaiting_fulfilment ?? 0;
  const pendingMartsCount = operations?.marts.pending_seller_decisions ?? 0;
  const overdueCount = operations?.attention.overdue_count ?? 0;
  const pendingActionsTotal = awaitingCount + pendingMartsCount;

  // KYC / Bank & Verification progress from live eligibility + proceeds state
  const isVerified =
    eligibility.data?.withdrawals_enabled === true || financial?.withdrawals_enabled === true;
  const showKycCard =
    Boolean(store.data) && !eligibility.isPending && !proceeds.isPending && !isVerified;
  const kycReviewNeeded = eligibility.data?.status === 'review_required';
  const bankConfigured = Boolean(eligibility.data?.bank_configured) || kycReviewNeeded;
  const kycBadgeLabel = kycReviewNeeded
    ? 'Review needed'
    : eligibility.data?.bank_setup_available
      ? 'Setup pending'
      : 'Action needed';

  // Sales & Order Activity chart series
  const series = operations?.series ?? [];
  const barValues = series.map((d) =>
    chartMetric === 'revenue' ? Number(d.total_minor) / 100 : d.order_count
  );
  const maxBarValue = Math.max(1, ...barValues);
  const activeBarIdx =
    hoveredBarIdx !== null && hoveredBarIdx < series.length
      ? hoveredBarIdx
      : series.length > 0
        ? barValues.indexOf(Math.max(...barValues))
        : null;
  const activeBar = activeBarIdx !== null ? series[activeBarIdx] : null;

  // Donut segments (Catalog Health vs Proceeds Split)
  const donutSegments =
    donutMode === 'catalog'
      ? [
          {
            label: 'Published',
            value: catalogHealth?.published ?? 0,
            display: String(catalogHealth?.published ?? 0),
            color: '#236747',
          },
          {
            label: 'Drafts',
            value: catalogHealth?.drafts ?? 0,
            display: String(catalogHealth?.drafts ?? 0),
            color: '#d96c06',
          },
          {
            label: 'Archived',
            value: catalogHealth?.archived ?? 0,
            display: String(catalogHealth?.archived ?? 0),
            color: '#9a958c',
          },
        ]
      : [
          {
            label: 'Available',
            value: Number(financial?.available_minor ?? '0'),
            display: formatProceedsMoney(financial?.available_minor),
            color: '#236747',
          },
          {
            label: 'Pending / held',
            value: Number(pendingHeldMinor ?? '0'),
            display: formatProceedsMoney(pendingHeldMinor),
            color: '#d96c06',
          },
          {
            label: 'Disputed',
            value: Number(financial?.disputed_minor ?? '0'),
            display: formatProceedsMoney(financial?.disputed_minor),
            color: '#b42318',
          },
        ];

  const donutTotal = donutSegments.reduce((sum, seg) => sum + seg.value, 0);
  const donutRadius = 44;
  const donutCircumference = 2 * Math.PI * donutRadius;
  let donutOffset = 0;

  const topProducts = operations?.top_lines ?? [];
  const deadlines = operations?.attention.deadlines ?? [];
  const sellerReviews = operations?.attention.seller_reviews ?? [];
  const lowStockVariants = catalogHealth?.low_stock_preview ?? [];

  const tabMeta: Record<TableTab, { title: string; sub: string }> = {
    products: {
      title: 'Top Selling Products',
      sub: `Ranked by gross sales in last ${reportPeriod} days`,
    },
    deadlines: {
      title: 'Order Deadlines',
      sub: 'Fulfilment & dispatch deadlines requiring action',
    },
    marts: {
      title: 'Marts Seller Reviews',
      sub: 'Buyer requests waiting for seller confirmation',
    },
    stock: {
      title: 'Low Stock Alerts',
      sub: `Variants at or below ${catalogHealth?.low_stock_threshold_base ?? '5'} base units`,
    },
  };

  return (
    <div className={styles.dashWrap}>
      {store.isPending && <PageLoadingSkeleton variant="workspace" label="Loading your store…" />}

      {store.isError && (
        <InlineAlert as="p" role="alert" className="text-red-500 my-4">
          Your store could not be loaded.{' '}
          <button onClick={() => void store.refetch()} className="underline text-[var(--orange)]">
            Try again
          </button>
        </InlineAlert>
      )}

      {store.data === null && (
        <section className={styles.dashboardStore}>
          <div>
            <h2>Your store starts here.</h2>
            <p className="text-sm text-[var(--muted)] mt-1">
              Set up your store identity, presence and inventory to start selling.
            </p>
          </div>
          <Link className={styles.primaryBtn} href="/create-store">
            Create your store
          </Link>
        </section>
      )}

      {store.data && (
        <>
          {/* Compact Header */}
          <header className={styles.dashHeader}>
            <div className={styles.dashHeaderLeft}>
              <div className={styles.dashStoreAvatar}>
                {publicImagePath(store.data.logo_url || '') ? (
                  <Image
                    src={publicImagePath(store.data.logo_url || '')!}
                    alt={store.data.store_name}
                    width={40}
                    height={40}
                    loader={publicImageLoader}
                    className="object-cover w-full h-full"
                  />
                ) : (
                  storeInitials
                )}
              </div>
              <h1 className={styles.dashTitle}>Dashboard</h1>
              <div className={styles.dashHeaderPills}>
                <span
                  className={`${styles.dashStatusPill} ${
                    store.data.store_status?.toUpperCase() === 'ACTIVE'
                      ? styles.dashStatusPillGreen
                      : ''
                  }`}
                >
                  Store {store.data.store_status?.toLowerCase() || 'unavailable'}
                </span>
                <span
                  className={`${styles.dashStatusPill} ${
                    store.data.merchant_presence === 'available'
                      ? styles.dashStatusPillGreen
                      : styles.dashStatusPillWarn
                  }`}
                >
                  {store.data.merchant_presence === 'available' ? 'Available' : 'Away'}
                </span>
                <span
                  className={`${styles.dashStatusPill} ${
                    store.data.accepting_orders
                      ? styles.dashStatusPillGreen
                      : styles.dashStatusPillWarn
                  }`}
                >
                  {store.data.accepting_orders ? 'Orders enabled' : 'Orders paused'}
                </span>
              </div>
            </div>

            <div className={styles.dashHeaderActions}>
              <div className={styles.dashSegControl} role="group" aria-label="Reporting window">
                {[7, 14, 30].map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => {
                      setReportPeriod(d);
                      setHoveredBarIdx(null);
                    }}
                    className={`${styles.dashSegBtn} ${
                      reportPeriod === d ? styles.dashSegBtnActive : ''
                    }`}
                  >
                    {d} days
                  </button>
                ))}
              </div>
              <button
                type="button"
                className={styles.btnSecondarySmall}
                onClick={() => setAvailabilityModalOpen(true)}
              >
                Manage availability
              </button>
              <Link href="/add-product" className={styles.dashBtnDark}>
                <Plus className="w-3.5 h-3.5" /> Add product
              </Link>
            </div>
          </header>

          {/* 4 Compact KPI Cards */}
          <section className={styles.dashKpiGrid} aria-label="Key store metrics">
            <article className={`${styles.dashKpiCard} ${styles.dashKpiCardHero}`}>
              <span className={styles.dashKpiLabel}>Total Revenue</span>
              <div className={styles.dashKpiValue}>
                {fulfilments.isPending ? (
                  <span
                    aria-label="Loading"
                    className="inline-block h-6 w-24 rounded-md bg-white/30 animate-pulse align-middle"
                  />
                ) : fulfilments.isError ? (
                  'Unavailable'
                ) : (
                  formatProceedsMoney(operations?.total_minor ?? '0')
                )}
              </div>
              <div className={styles.dashKpiFoot}>
                <span>
                  {periodOrderCount} {periodOrderCount === 1 ? 'order' : 'orders'}
                </span>
                <span className={styles.dashTagSoft}>
                  Avg {formatProceedsMoney(operations?.average_minor ?? '0')}
                </span>
              </div>
            </article>

            <Link href="/seller/payouts" className={styles.dashKpiCard}>
              <span className={styles.dashKpiLabel}>Available to Withdraw</span>
              <div className={styles.dashKpiValue}>
                {proceeds.isPending ? (
                  <span
                    aria-label="Loading"
                    className="inline-block h-6 w-24 rounded-md bg-[var(--story-bg)] animate-pulse align-middle"
                  />
                ) : (
                  formatProceedsMoney(financial?.available_minor)
                )}
              </div>
              <div className={styles.dashKpiFoot}>
                <span>Released</span>
                <span className={styles.dashTagSoft}>
                  {kycReviewNeeded
                    ? 'Under review'
                    : financial?.withdrawals_enabled
                      ? 'Payouts enabled'
                      : 'Setup needed'}
                </span>
              </div>
            </Link>

            <Link href="/seller/payouts" className={styles.dashKpiCard}>
              <span className={styles.dashKpiLabel}>Pending &amp; Processing</span>
              <div className={styles.dashKpiValue}>
                {proceeds.isPending ? (
                  <span
                    aria-label="Loading"
                    className="inline-block h-6 w-24 rounded-md bg-[var(--story-bg)] animate-pulse align-middle"
                  />
                ) : (
                  formatProceedsMoney(pendingHeldMinor)
                )}
              </div>
              <div className={styles.dashKpiFoot}>
                <span>Processing: {formatProceedsMoney(financial?.processing_minor)}</span>
                <span className={styles.dashTagSoft}>
                  Disputed: {formatProceedsMoney(financial?.disputed_minor)}
                </span>
              </div>
            </Link>

            <Link href="/seller/orders" className={styles.dashKpiCard}>
              <span className={styles.dashKpiLabel}>Pending Actions</span>
              <div className={styles.dashKpiValue}>
                {fulfilments.isPending ? '—' : pendingActionsTotal}
              </div>
              <div className={styles.dashKpiFoot}>
                <span>
                  {awaitingCount} orders · {pendingMartsCount} Marts
                </span>
                <span className={styles.dashTagSoft}>{overdueCount} overdue</span>
              </div>
            </Link>
          </section>

          {/* Conditional KYC / Bank & Verification 3-Step Card */}
          {showKycCard && (
            <section className={styles.dashKycCard} aria-label="Bank and verification status">
              <div className={styles.dashKycHead}>
                <div className={styles.dashKycTitleRow}>
                  <span className={styles.dashKycTitle}>Bank &amp; verification</span>
                  <span className={`${styles.dashBadge} ${styles.dashBadgeWarn}`}>
                    {kycBadgeLabel}
                  </span>
                </div>
                <div className={styles.dashKycSub}>
                  {eligibility.data?.message || 'Confirm your settlement bank to enable payouts.'}
                </div>
              </div>

              <div className={styles.dashKycSteps}>
                <div className={styles.dashKycLine} aria-hidden="true">
                  <div
                    className={styles.dashKycLineFill}
                    style={{ width: bankConfigured ? '50%' : '0%' }}
                  />
                </div>
                <div className={`${styles.dashKycStep} ${styles.dashKycStepDone}`}>
                  <div className={styles.dashKycNode} aria-hidden="true">
                    ✓
                  </div>
                  <div className={styles.dashKycStepName}>Store profile</div>
                </div>
                <div
                  className={`${styles.dashKycStep} ${
                    bankConfigured ? styles.dashKycStepDone : styles.dashKycStepCurrent
                  }`}
                >
                  <div className={styles.dashKycNode} aria-hidden="true">
                    {bankConfigured ? '✓' : '2'}
                  </div>
                  <div className={styles.dashKycStepName}>Settlement bank</div>
                </div>
                <div
                  className={`${styles.dashKycStep} ${
                    kycReviewNeeded ? styles.dashKycStepCurrent : ''
                  }`}
                >
                  <div className={styles.dashKycNode} aria-hidden="true">
                    3
                  </div>
                  <div className={styles.dashKycStepName}>
                    {kycReviewNeeded ? 'Financial review' : 'Payout readiness'}
                  </div>
                </div>
              </div>

              <div className={styles.dashKycActions}>
                <Link href="/seller/verification" className={styles.dashKycCta}>
                  {kycReviewNeeded ? 'Review details →' : 'Verify bank →'}
                </Link>
                <span className={styles.dashKycProgress}>
                  {kycReviewNeeded
                    ? 'Bank confirmed · review pending'
                    : bankConfigured
                      ? '2 of 3 complete'
                      : '1 of 3 complete'}
                </span>
              </div>
            </section>
          )}

          {/* Middle Section: Sales & Order Activity + Catalog Health / Proceeds Split */}
          <section className={styles.dashChartsGrid} aria-label="Charts">
            <div className={styles.dashPanel}>
              <div className={styles.dashPanelHead}>
                <div>
                  <h2 className={styles.dashPanelTitle}>Sales &amp; Order Activity</h2>
                  <div className={styles.dashPanelSub}>
                    {chartMetric === 'revenue' ? 'Revenue' : 'Orders'} across last {reportPeriod}{' '}
                    days
                  </div>
                </div>
                <div className={styles.dashMiniTabs} role="group" aria-label="Chart metric">
                  <button
                    type="button"
                    onClick={() => setChartMetric('revenue')}
                    className={`${styles.dashMiniTab} ${
                      chartMetric === 'revenue' ? styles.dashMiniTabActive : ''
                    }`}
                  >
                    Revenue (₦)
                  </button>
                  <button
                    type="button"
                    onClick={() => setChartMetric('orders')}
                    className={`${styles.dashMiniTab} ${
                      chartMetric === 'orders' ? styles.dashMiniTabActive : ''
                    }`}
                  >
                    Orders
                  </button>
                </div>
              </div>

              {fulfilments.isPending ? (
                <div className="space-y-3 py-4" role="status" aria-label="Loading sales activity">
                  <SkeletonBar className="h-32 w-full rounded-xl" />
                  <SkeletonBar className="h-4 w-48" />
                </div>
              ) : fulfilments.isError ? (
                <InlineAlert as="p" role="alert">
                  Sales activity could not be loaded.
                </InlineAlert>
              ) : series.length === 0 ? (
                <p className={styles.emptyStateNotice}>
                  No order activity recorded in the last {reportPeriod} days.
                </p>
              ) : (
                <div className={styles.dashChartWrap}>
                  {activeBar && (
                    <div className={styles.dashChartTooltip}>
                      <span className={styles.dashChartTooltipMuted}>
                        {formatShortDate(activeBar.date)}
                      </span>
                      <strong>{formatProceedsMoney(activeBar.total_minor)}</strong>
                      <span className={styles.dashChartTooltipMuted}>
                        {activeBar.order_count} {activeBar.order_count === 1 ? 'order' : 'orders'}
                      </span>
                    </div>
                  )}
                  <div
                    className={styles.dashBarsStage}
                    style={{ gridTemplateColumns: `repeat(${series.length}, minmax(0, 1fr))` }}
                  >
                    <div className={styles.dashGridLines}>
                      {[1, 0.5, 0].map((ratio) => {
                        const val = Math.round(maxBarValue * ratio);
                        const label =
                          chartMetric === 'revenue'
                            ? val >= 1000
                              ? `₦${Math.round(val / 1000)}k`
                              : `₦${val}`
                            : String(val);
                        return (
                          <div key={ratio} className={styles.dashGridLine}>
                            <span>{label}</span>
                          </div>
                        );
                      })}
                    </div>
                    {series.map((day, idx) => {
                      const val = barValues[idx];
                      const pct = val > 0 ? Math.max(8, Math.round((val / maxBarValue) * 100)) : 4;
                      return (
                        <div
                          key={day.date}
                          className={styles.dashBarCol}
                          onMouseEnter={() => setHoveredBarIdx(idx)}
                          onClick={() => setHoveredBarIdx(idx)}
                        >
                          <div className={styles.dashBarTrack}>
                            <div className={styles.dashBarFill} style={{ height: `${pct}%` }} />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                  <div
                    className={styles.dashBarsLabels}
                    style={{ gridTemplateColumns: `repeat(${series.length}, minmax(0, 1fr))` }}
                  >
                    {series.map((day, idx) => (
                      <span key={day.date}>
                        {idx === series.length - 1 ? 'Today' : formatShortDate(day.date)}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className={styles.dashPanel}>
              <div className={styles.dashPanelHead}>
                <div>
                  <h2 className={styles.dashPanelTitle}>
                    {donutMode === 'catalog' ? 'Catalog Health' : 'Proceeds Split'}
                  </h2>
                  <div className={styles.dashPanelSub}>
                    {donutMode === 'catalog'
                      ? `${catalogHealth?.total ?? 0} total · ${catalogHealth?.low_stock_count ?? 0} low stock`
                      : financial
                        ? `${financial.currency} accounting breakdown`
                        : 'Proceeds unavailable'}
                  </div>
                </div>
                <div className={styles.dashMiniTabs} role="group" aria-label="Breakdown view">
                  <button
                    type="button"
                    onClick={() => setDonutMode('catalog')}
                    className={`${styles.dashMiniTab} ${
                      donutMode === 'catalog' ? styles.dashMiniTabActive : ''
                    }`}
                  >
                    Catalog
                  </button>
                  <button
                    type="button"
                    onClick={() => setDonutMode('proceeds')}
                    className={`${styles.dashMiniTab} ${
                      donutMode === 'proceeds' ? styles.dashMiniTabActive : ''
                    }`}
                  >
                    Proceeds
                  </button>
                </div>
              </div>

              <div className={styles.dashDonutLayout}>
                <div className={styles.dashDonutSvgWrap}>
                  <svg viewBox="0 0 120 120" width="100%" height="100%" aria-hidden="true">
                    <circle
                      cx="60"
                      cy="60"
                      r={donutRadius}
                      fill="none"
                      stroke="#e8e4df"
                      strokeWidth="14"
                    />
                    {donutTotal > 0 &&
                      donutSegments.map((seg) => {
                        const len = (seg.value / donutTotal) * donutCircumference;
                        const currentOffset = donutOffset;
                        donutOffset += len;
                        return (
                          <circle
                            key={seg.label}
                            cx="60"
                            cy="60"
                            r={donutRadius}
                            fill="none"
                            stroke={seg.color}
                            strokeWidth="14"
                            strokeDasharray={`${len} ${donutCircumference - len}`}
                            strokeDashoffset={-currentOffset}
                            transform="rotate(-90 60 60)"
                          />
                        );
                      })}
                  </svg>
                  <div className={styles.dashDonutCenter}>
                    <strong>
                      {donutMode === 'catalog'
                        ? (catalogHealth?.total ?? '—')
                        : formatProceedsMoney(financial?.available_minor)}
                    </strong>
                    <span>{donutMode === 'catalog' ? 'Products' : 'Available'}</span>
                  </div>
                </div>

                <div className={styles.dashLegend}>
                  {donutSegments.map((seg) => (
                    <div key={seg.label} className={styles.dashLegendRow}>
                      <span className={styles.dashLegendLeft}>
                        <span
                          className={styles.dashSwatch}
                          style={{ backgroundColor: seg.color }}
                        />
                        {seg.label}
                      </span>
                      <span className={styles.dashLegendVal}>{seg.display}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </section>

          {/* Bottom Section: Desktop 4-Tab Table + Mobile Dropdown List */}
          <section className={styles.dashPanel} aria-label="Store tables">
            <div className={styles.dashPanelHead}>
              <div>
                <h2 className={styles.dashPanelTitle}>{tabMeta[activeTab].title}</h2>
                <div className={styles.dashPanelSub}>{tabMeta[activeTab].sub}</div>
              </div>

              <div className={styles.dashDesktopOnly}>
                <div className={styles.dashMiniTabs} role="group" aria-label="Table view">
                  <button
                    type="button"
                    onClick={() => setActiveTab('products')}
                    className={`${styles.dashMiniTab} ${
                      activeTab === 'products' ? styles.dashMiniTabActive : ''
                    }`}
                  >
                    Top Products ({topProducts.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('deadlines')}
                    className={`${styles.dashMiniTab} ${
                      activeTab === 'deadlines' ? styles.dashMiniTabActive : ''
                    }`}
                  >
                    Order Deadlines ({deadlines.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('marts')}
                    className={`${styles.dashMiniTab} ${
                      activeTab === 'marts' ? styles.dashMiniTabActive : ''
                    }`}
                  >
                    Marts Reviews ({sellerReviews.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('stock')}
                    className={`${styles.dashMiniTab} ${
                      activeTab === 'stock' ? styles.dashMiniTabActive : ''
                    }`}
                  >
                    Low Stock ({lowStockVariants.length})
                  </button>
                </div>
              </div>

              <div className={styles.dashMobileOnly}>
                <select
                  className={styles.dashMobileSelect}
                  aria-label="Select dashboard list"
                  value={activeTab}
                  onChange={(e) => setActiveTab(e.target.value as TableTab)}
                >
                  <option value="products">Top Products ({topProducts.length})</option>
                  <option value="deadlines">Deadlines ({deadlines.length})</option>
                  <option value="marts">Marts Reviews ({sellerReviews.length})</option>
                  <option value="stock">Low Stock ({lowStockVariants.length})</option>
                </select>
              </div>
            </div>

            {/* Desktop Table */}
            <div className={styles.dashDesktopOnly}>
              {activeTab === 'products' &&
                (topProducts.length > 0 ? (
                  <table className={styles.dashTable}>
                    <thead>
                      <tr>
                        <th>Product</th>
                        <th>Reference</th>
                        <th>Units</th>
                        <th className={styles.dashNum}>Amount</th>
                      </tr>
                    </thead>
                    <tbody>
                      {topProducts.map((item) => (
                        <tr key={`${item.reference}-${item.name}`}>
                          <td>{item.name}</td>
                          <td className="text-[var(--muted)]">{item.reference}</td>
                          <td>
                            {item.quantity} {item.unit}
                          </td>
                          <td className={styles.dashNum}>{formatProceedsMoney(item.totalMinor)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                ) : (
                  <p className={styles.emptyStateNotice}>
                    No product sales recorded in the last {reportPeriod} days.
                  </p>
                ))}

              {activeTab === 'deadlines' &&
                (deadlines.length > 0 ? (
                  <table className={styles.dashTable}>
                    <thead>
                      <tr>
                        <th>Order</th>
                        <th>Action</th>
                        <th>Due</th>
                        <th className={styles.dashNum}>Status</th>
                        <th className={styles.dashNum}>Link</th>
                      </tr>
                    </thead>
                    <tbody>
                      {deadlines.map((dl) => (
                        <tr key={`${dl.order_id}-${dl.kind}`}>
                          <td>{dl.reference}</td>
                          <td>{dl.kind}</td>
                          <td>{formatShortDate(dl.due_at)}</td>
                          <td className={styles.dashNum}>
                            <span
                              className={`${styles.dashBadge} ${
                                dl.overdue ? styles.dashBadgeDanger : styles.dashBadgeWarn
                              }`}
                            >
                              {dl.overdue
                                ? 'Overdue'
                                : dl.waiting_for_buyer
                                  ? 'Waiting on buyer'
                                  : 'Due soon'}
                            </span>
                          </td>
                          <td className={styles.dashNum}>
                            <Link
                              href={`/seller/orders/${dl.order_id}`}
                              className="text-[var(--orange)] font-bold"
                            >
                              Open →
                            </Link>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                ) : (
                  <p className={styles.emptyStateNotice}>No order deadlines pending.</p>
                ))}

              {activeTab === 'marts' &&
                (sellerReviews.length > 0 ? (
                  <table className={styles.dashTable}>
                    <thead>
                      <tr>
                        <th>Buyer</th>
                        <th>Product</th>
                        <th>Requested</th>
                        <th className={styles.dashNum}>Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {sellerReviews.map((rev) => (
                        <tr key={rev.conversation_id}>
                          <td>{rev.buyer_name}</td>
                          <td>{rev.product_name}</td>
                          <td>{formatShortDate(rev.requested_at)}</td>
                          <td className={styles.dashNum}>
                            <Link
                              href={`/seller/conversations?conversation_id=${rev.conversation_id}`}
                              className="text-[var(--orange)] font-bold"
                            >
                              Review →
                            </Link>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                ) : (
                  <p className={styles.emptyStateNotice}>
                    No Marts conversations waiting for your review.
                  </p>
                ))}

              {activeTab === 'stock' &&
                (lowStockVariants.length > 0 ? (
                  <table className={styles.dashTable}>
                    <thead>
                      <tr>
                        <th>Product</th>
                        <th>Product Code</th>
                        <th>Variant</th>
                        <th className={styles.dashNum}>Available</th>
                        <th className={styles.dashNum}>Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {lowStockVariants.map((v) => (
                        <tr key={`${v.productId}-${v.sku}`}>
                          <td>{v.productName}</td>
                          <td className="text-[var(--muted)]">{v.sku}</td>
                          <td>{v.variantName}</td>
                          <td className={styles.dashNum}>
                            <span
                              className={`${styles.dashBadge} ${
                                Number(v.availableCount) <= 0
                                  ? styles.dashBadgeDanger
                                  : styles.dashBadgeWarn
                              }`}
                            >
                              {v.availableCount} {v.baseUnit}
                            </span>
                          </td>
                          <td className={styles.dashNum}>
                            <Link href="/inventory" className="text-[var(--orange)] font-bold">
                              Restock →
                            </Link>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                ) : (
                  <p className={styles.emptyStateNotice}>
                    No active variants are below the low-stock threshold.
                  </p>
                ))}
            </div>

            {/* Mobile List Rows (Zero Horizontal Overflow) */}
            <div className={styles.dashMobileOnly}>
              <div className={styles.dashMobileList}>
                {activeTab === 'products' &&
                  (topProducts.length > 0 ? (
                    topProducts.map((item) => (
                      <div key={`${item.reference}-${item.name}`} className={styles.dashMobileRow}>
                        <div>
                          <div className="text-xs font-bold text-[var(--ink)]">{item.name}</div>
                          <div className="text-[11px] font-semibold text-[var(--muted)]">
                            {item.reference} · {item.quantity} {item.unit}
                          </div>
                        </div>
                        <div className="text-xs font-extrabold text-[var(--ink)]">
                          {formatProceedsMoney(item.totalMinor)}
                        </div>
                      </div>
                    ))
                  ) : (
                    <p className={styles.emptyStateNotice}>
                      No product sales recorded in the last {reportPeriod} days.
                    </p>
                  ))}

                {activeTab === 'deadlines' &&
                  (deadlines.length > 0 ? (
                    deadlines.map((dl) => (
                      <div key={`${dl.order_id}-${dl.kind}`} className={styles.dashMobileRow}>
                        <div>
                          <div className="text-xs font-bold text-[var(--ink)]">
                            {dl.reference} · {dl.kind}
                          </div>
                          <div className="text-[11px] font-semibold text-[var(--muted)]">
                            Due {formatShortDate(dl.due_at)}
                          </div>
                        </div>
                        <Link
                          href={`/seller/orders/${dl.order_id}`}
                          className="text-xs font-bold text-[var(--orange)]"
                        >
                          Open →
                        </Link>
                      </div>
                    ))
                  ) : (
                    <p className={styles.emptyStateNotice}>No order deadlines pending.</p>
                  ))}

                {activeTab === 'marts' &&
                  (sellerReviews.length > 0 ? (
                    sellerReviews.map((rev) => (
                      <div key={rev.conversation_id} className={styles.dashMobileRow}>
                        <div>
                          <div className="text-xs font-bold text-[var(--ink)]">
                            {rev.buyer_name} · {rev.product_name}
                          </div>
                          <div className="text-[11px] font-semibold text-[var(--muted)]">
                            Requested {formatShortDate(rev.requested_at)}
                          </div>
                        </div>
                        <Link
                          href={`/seller/conversations?conversation_id=${rev.conversation_id}`}
                          className="text-xs font-bold text-[var(--orange)]"
                        >
                          Review →
                        </Link>
                      </div>
                    ))
                  ) : (
                    <p className={styles.emptyStateNotice}>
                      No Marts conversations waiting for your review.
                    </p>
                  ))}

                {activeTab === 'stock' &&
                  (lowStockVariants.length > 0 ? (
                    lowStockVariants.map((v) => (
                      <div key={`${v.productId}-${v.sku}`} className={styles.dashMobileRow}>
                        <div>
                          <div className="text-xs font-bold text-[var(--ink)]">{v.productName}</div>
                          <div className="text-[11px] font-semibold text-[var(--muted)]">
                            {v.sku} · {v.variantName}
                          </div>
                        </div>
                        <span
                          className={`${styles.dashBadge} ${
                            Number(v.availableCount) <= 0
                              ? styles.dashBadgeDanger
                              : styles.dashBadgeWarn
                          }`}
                        >
                          {v.availableCount} {v.baseUnit}
                        </span>
                      </div>
                    ))
                  ) : (
                    <p className={styles.emptyStateNotice}>
                      No active variants are below the low-stock threshold.
                    </p>
                  ))}
              </div>
            </div>
          </section>
        </>
      )}

      {/* Manage Availability Modal Dialog */}
      {availabilityModalOpen && store.data && (
        <Modal
          className={styles.modalBackdrop}
          onDismiss={() => setAvailabilityModalOpen(false)}
          labelledBy="availability-dialog-title"
          padding={20}
        >
          <div className={styles.modalCard} onClick={(e) => e.stopPropagation()}>
            <div className={styles.modalHead}>
              <h2 id="availability-dialog-title" className={styles.modalTitle}>
                Your availability, clearly set
              </h2>
              <button
                type="button"
                className={styles.modalCloseBtn}
                onClick={() => setAvailabilityModalOpen(false)}
                aria-label="Close modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs text-[var(--muted)] mb-4 leading-relaxed">
              Your merchant presence and online order settings are independent. Being away doesn’t
              automatically pause orders.
            </p>

            <form onSubmit={saveAvailability}>
              <div className={styles.modalField}>
                <label htmlFor="merchant_presence_select">Merchant availability</label>
                <CustomSelect
                  label="Merchant Presence"
                  value={presence}
                  options={[
                    { value: 'available', label: 'Available' },
                    { value: 'away', label: 'Away' },
                  ]}
                  onChange={(value) => setPresence(value as 'available' | 'away')}
                />
              </div>

              <div className="flex items-center gap-3 mb-4">
                <input
                  type="checkbox"
                  id="accepting_orders_checkbox"
                  checked={acceptingOrders}
                  onChange={(e) => setAcceptingOrders(e.target.checked)}
                  className="w-4 h-4 accent-[var(--orange)]"
                />
                <label
                  htmlFor="accepting_orders_checkbox"
                  className="text-sm font-medium text-[var(--ink)] cursor-pointer"
                >
                  Accept online orders
                </label>
              </div>

              <p className="text-xs text-[var(--muted)] mb-4">
                Inactive stores cannot accept orders, even when this is enabled.{' '}
                <Link href="/create-store" className="text-[var(--orange)] underline">
                  Edit store status and opening hours
                </Link>
              </p>

              {message && (
                <p className="text-xs font-semibold mb-3 text-[var(--orange)]" role="status">
                  {message}
                </p>
              )}

              <div className={styles.modalActions}>
                <button
                  type="button"
                  className={styles.btnSecondarySmall}
                  onClick={() => setAvailabilityModalOpen(false)}
                >
                  Cancel
                </button>
                <button type="submit" disabled={busy} className={styles.primaryBtn}>
                  {busy ? 'Saving…' : 'Save availability'}
                </button>
              </div>
            </form>
          </div>
        </Modal>
      )}
    </div>
  );
}
