'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { isAxiosError } from 'axios';
import {
  LayoutGrid,
  Store as StoreIcon,
  Package,
  ShoppingBag,
  ShieldCheck,
  Sparkles,
  Wallet,
  Bell,
  HelpCircle,
  ExternalLink,
  ArrowRight,
  Info,
  ChevronRight,
  Plus,
  X,
  Share2,
  Check,
} from 'lucide-react';
import { ChatIcon } from '@/components/icon/FeedIcons';
import api from '@/config/axiosConfig';
import { money } from '@/lib/fulfilment';
import { formatProceedsMoney } from '@/lib/proceeds';
import MerchantBenefits from './MerchantBenefits';
import { useAuth } from '@/hooks/useAuth';
import type { Product } from '@/components/products/ProductControls';
import styles from './MerchantDashboard.module.css';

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

type OrderItemLine = {
  product_name: string;
  variant_name: string;
  quantity: string;
  unit_name: string;
  total_minor: number;
};

type MerchantOrderItem = {
  id: string;
  reference: string;
  store_name: string;
  buyer_name: string;
  created_at: string;
  items?: OrderItemLine[];
  known_total_minor: number;
  tracking: {
    state: 'preparing' | 'packed' | 'dispatched';
    cancellation_requested?: boolean;
    payment_blocked?: boolean;
    handover_verified?: boolean;
    pickup_ready_at?: string | null;
    pickup_ready_notified?: boolean;
  };
};

type FulfilmentsResponse = {
  store_name: string;
  items: MerchantOrderItem[];
  total: number;
  page: number;
  page_size: number;
};

type MerchantBenefit = {
  status: string;
  waiver_ends_at: string | null;
};

export default function MerchantDashboard() {
  const { user } = useAuth();
  const cache = useQueryClient();
  const [availabilityModalOpen, setAvailabilityModalOpen] = useState(false);
  const [presence, setPresence] = useState<'available' | 'away'>('away');
  const [acceptingOrders, setAcceptingOrders] = useState(true);
  const [reportPeriod, setReportPeriod] = useState<number>(7);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [copyError, setCopyError] = useState('');
  const dialog = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!availabilityModalOpen) return;
    const previous = document.activeElement;
    const element = dialog.current;
    const focusable = () =>
      Array.from(
        element?.querySelectorAll<HTMLElement>(
          'button:not(:disabled), input:not(:disabled), select:not(:disabled), a[href]'
        ) ?? []
      );
    focusable()[0]?.focus();
    function keydown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        event.preventDefault();
        setAvailabilityModalOpen(false);
      }
      if (event.key !== 'Tab') return;
      const nodes = focusable();
      const first = nodes[0];
      const last = nodes.at(-1);
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last?.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first?.focus();
      }
    }
    element?.addEventListener('keydown', keydown);
    return () => {
      element?.removeEventListener('keydown', keydown);
      if (previous instanceof HTMLElement) previous.focus();
    };
  }, [availabilityModalOpen]);

  // 1. Fetch Store Profile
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

  // 2. Fetch Catalog Products (Up to 100 for live dashboard metrics)
  const products = useQuery({
    queryKey: ['catalog', 'dashboard', user?.id],
    enabled: Boolean(store.data),
    retry: false,
    queryFn: async () => {
      const res = await api.get<{ items: Product[] }>('/api/v1/catalog/merchant/products', {
        params: { page: 1, size: 100 },
      });
      return res.data;
    },
  });

  // 3. Fetch Real Accounting Proceeds
  const proceeds = useQuery({
    queryKey: ['merchant-dashboard-proceeds', user?.id],
    enabled: Boolean(store.data),
    retry: false,
    queryFn: async () => {
      try {
        const res = await api.get<ProceedsSummary>('/api/v1/commerce/proceeds');
        return res.data;
      } catch (e) {
        if (isAxiosError(e) && (e.response?.status === 404 || e.response?.status === 403)) {
          throw e;
        }
        throw e;
      }
    },
  });

  // 4. Fetch Real Merchant Orders & Fulfilments
  const fulfilments = useQuery({
    queryKey: ['merchant-dashboard-fulfilments', user?.id],
    enabled: Boolean(store.data),
    retry: false,
    queryFn: async () => {
      try {
        const res = await api.get<FulfilmentsResponse>('/api/v1/commerce/fulfilments/merchant', {
          params: { page: 1 },
        });
        return res.data;
      } catch (e) {
        if (isAxiosError(e) && (e.response?.status === 404 || e.response?.status === 403)) {
          throw e;
        }
        throw e;
      }
    },
  });

  // 5. Fetch Launch Commission Benefits
  const benefits = useQuery({
    queryKey: ['merchant-dashboard-benefits', user?.id],
    enabled: Boolean(store.data),
    retry: false,
    queryFn: async () => {
      try {
        const res = await api.get<MerchantBenefit>('/api/v1/commerce/merchant-benefits');
        return res.data;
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

  async function handleCopyStoreLink() {
    if (!store.data?.id) return;
    setCopyError('');
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/store/${store.data.id}`);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      setCopiedLink(false);
      setCopyError('The link could not be copied. Open your storefront to copy its address.');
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

  // Missing or failed financial reads must not become apparently real zero balances.
  const financial = !proceeds.isError && !proceeds.isPending ? proceeds.data : null;
  const moneyCards = [
    {
      label: 'Available proceeds',
      amount: formatProceedsMoney(financial?.available_minor),
      desc: 'Released proceeds; bank payout is separate',
      href: '/seller/payouts',
      featured: true,
    },
    {
      label: 'Pending proceeds',
      amount: formatProceedsMoney(financial?.held_minor),
      desc: 'Awaiting release conditions',
      href: '/seller/payouts',
    },
    {
      label: 'Payouts processing',
      amount: formatProceedsMoney(financial?.processing_minor),
      desc: 'Already requested for bank payout',
      href: '/seller/payouts',
    },
    {
      label: 'Disputed / held',
      amount: formatProceedsMoney(financial?.disputed_minor),
      desc: 'Affected goods awaiting resolution',
      href: '/seller/orders?filter=dispute',
    },
  ];

  // Compute real catalog numbers
  const catalogItems = !products.isError && !products.isPending ? products.data?.items || [] : [];
  const publishedCount = catalogItems.filter((p) => p.state === 'published').length;
  const draftCount = catalogItems.filter((p) => p.state === 'draft').length;
  const totalProducts = catalogItems.length;
  const lowStockCount = catalogItems
    .flatMap((p) => p.variants || [])
    .filter((v) => {
      const onHand = parseFloat(v.on_hand_base || '0');
      const reserved = parseFloat(v.reserved_base || '0');
      return onHand - reserved < 5;
    }).length;

  // Real low stock variant list for shelf attention
  const lowStockVariants = catalogItems
    .flatMap((product) =>
      (product.variants || []).map((v) => {
        const onHand = parseFloat(v.on_hand_base || '0');
        const reserved = parseFloat(v.reserved_base || '0');
        return {
          productId: product.id,
          productName: product.name,
          sku: v.sku,
          variantName: Object.values(v.attributes || {}).join(' · ') || 'Standard',
          availableCount: onHand - reserved,
          image: product.image_url || null,
        };
      })
    )
    .filter((v) => v.availableCount < 5)
    .slice(0, 4);

  // Compute real order queues from backend fulfilments
  const orderItems =
    !fulfilments.isError && !fulfilments.isPending ? fulfilments.data?.items || [] : [];
  const awaitingCount = orderItems.filter(
    (o) => o.tracking?.state === 'preparing' || o.tracking?.state === 'packed'
  ).length;
  const inProgressCount = orderItems.filter(
    (o) => o.tracking?.state === 'dispatched' && !o.tracking?.handover_verified
  ).length;
  const disputedCount = null; // T-04 owns authoritative item disputes, not cancellation flags.

  // Compute real sales within report period and dynamic chart points
  const [referenceTime] = useState(() => Date.now());
  const periodOrders = orderItems.filter((o) => {
    if (!o.created_at) return false;
    if (o.tracking.cancellation_requested || o.tracking.payment_blocked) return false;
    const orderTime = new Date(o.created_at).getTime();
    return referenceTime - orderTime <= reportPeriod * 24 * 60 * 60 * 1000;
  });
  const totalPeriodSalesMinor = periodOrders.reduce(
    (sum, o) => sum + BigInt(o.known_total_minor || 0),
    BigInt(0)
  );
  const avgOrderMinor = periodOrders.length
    ? (totalPeriodSalesMinor + BigInt(Math.floor(periodOrders.length / 2))) /
      BigInt(periodOrders.length)
    : BigInt(0);

  // Dynamic sales chart points computed from actual orders
  const chartLength = reportPeriod === 1 ? 1 : reportPeriod;
  const chartPoints = Array.from({ length: chartLength }, (_, i) => {
    const dayIndex = chartLength - 1 - i;
    const dayStart = referenceTime - (dayIndex + 1) * 24 * 60 * 60 * 1000;
    const dayEnd = referenceTime - dayIndex * 24 * 60 * 60 * 1000;
    const dayOrders = periodOrders.filter((o) => {
      if (!o.created_at) return false;
      const t = new Date(o.created_at).getTime();
      return t >= dayStart && t < dayEnd;
    });
    const dayTotalMinor = dayOrders.reduce(
      (sum, o) => sum + BigInt(o.known_total_minor || 0),
      BigInt(0)
    );
    return {
      dayIndex,
      dayTotalMinor,
      orderCount: dayOrders.length,
      label: dayIndex === 0 ? 'Today' : `${dayIndex}d ago`,
    };
  });
  const maxDaySalesMinor = Math.max(1, ...chartPoints.map((p) => Number(p.dayTotalMinor)));
  const chartWidth = 660;
  const chartHeight = 150;
  const chartCoords = chartPoints.map((p, i) => {
    const x = chartLength === 1 ? chartWidth / 2 : 18 + (i * (chartWidth - 36)) / (chartLength - 1);
    const y = chartHeight - 12 - (Number(p.dayTotalMinor) / maxDaySalesMinor) * (chartHeight - 30);
    return { ...p, x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10 };
  });
  const polylinePoints = chartCoords.map((c) => `${c.x},${c.y}`).join(' ');
  const polygonPoints = `${polylinePoints} ${chartLength === 1 ? chartWidth / 2 : chartWidth - 18},160 ${chartLength === 1 ? chartWidth / 2 : 18},160`;

  // Individual recorded lines preserve units and never fabricate whole-store rankings.
  const topProductsList = periodOrders
    .flatMap((order) =>
      (order.items || []).map((line) => ({
        name: line.product_name,
        reference: order.reference,
        quantity: line.quantity,
        unit: line.unit_name || '',
        totalMinor: line.total_minor,
      }))
    )
    .sort((a, b) => b.totalMinor - a.totalMinor)
    .slice(0, 5);

  // Dynamic Verification Status
  const isVerified = false; // A public store badge cannot authorize KYC or bank payouts.
  const isPending = false; // Payout verification is not available until accepted provider integration.

  // Dynamic Next Steps based on live store facts
  const tasks = [];
  if (!store.data?.location || store.data.store_status !== 'ACTIVE') {
    tasks.push({
      icon: StoreIcon,
      title: 'Finish setting up your store',
      text: 'Check your store profile, location and opening hours.',
      href: '/create-store',
      cta: 'Continue setup',
    });
  }
  if (!isVerified) {
    tasks.push({
      icon: ShieldCheck,
      title: 'View payout readiness',
      text: isPending
        ? 'Your bank account and identity documents are currently being verified.'
        : 'Identity and bank verification are not available yet. Check payout readiness for updates.',
      href: '/seller/verification',
      cta: 'View payout readiness',
    });
  }
  if (draftCount > 0) {
    tasks.push({
      icon: Package,
      title: `${draftCount} product draft${draftCount === 1 ? ' is' : 's are'} waiting`,
      text: 'Review the details and publish when you’re ready.',
      href: '/inventory',
      cta: 'Review drafts',
    });
  }
  if (lowStockCount > 0) {
    tasks.push({
      icon: Package,
      title: `${lowStockCount} variant${lowStockCount === 1 ? ' needs' : 's need'} a stock check`,
      text: 'Review available quantities and record any stock movements.',
      href: '/inventory',
      cta: 'Check stock',
    });
  }
  if (products.isSuccess && totalProducts === 0) {
    tasks.push({
      icon: Plus,
      title: 'Add your first product',
      text: 'Bring your store to life with products customers can discover.',
      href: '/add-product',
      cta: 'Add product',
    });
  }

  const isWaiverActive = benefits.data?.status === 'waiver_active';

  return (
    <>
      <div className={styles.pageTop}>
        <div>
          <span className={styles.eyebrow}>YOUR STORE, IN FOCUS</span>
          <h1 className={styles.pageTitle}>Let’s make today a good one.</h1>
          <p className={styles.subheading}>
            A clear view of your shop, and what to take care of next.
          </p>
        </div>
        <Link href="/add-product" className={styles.primaryBtn}>
          <Plus className="w-4 h-4" /> Add product
        </Link>
      </div>

      {store.isPending && <p role="status">Loading your store…</p>}

      {store.isError && (
        <p role="alert" className="text-red-500 my-4">
          Your store could not be loaded.{' '}
          <button onClick={() => void store.refetch()} className="underline text-[var(--orange)]">
            Try again
          </button>
        </p>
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
          {/* Store Identity Banner */}
          <section className={styles.dashboardStore}>
            <div className={styles.storeIdentity}>
              {store.data.logo_url ? (
                <div className={styles.storeAvatar}>
                  <Image
                    src={store.data.logo_url}
                    alt={store.data.store_name}
                    width={64}
                    height={64}
                    className="object-cover w-full h-full"
                  />
                </div>
              ) : (
                <div className={styles.storeAvatar}>{storeInitials}</div>
              )}
              <div className={styles.storeMeta}>
                <h2>{store.data.store_name}</h2>
                <p>{store.data.location || 'Store location'}</p>
                <Link href={`/store/${store.data.id}`} className={styles.storefrontLink}>
                  View your storefront →
                </Link>
              </div>
            </div>

            <div className={styles.storeCardRight}>
              <div className={styles.dashboardStatus}>
                <span
                  className={`${styles.pill} ${
                    store.data.store_status?.toUpperCase() === 'ACTIVE' ? styles.pillGreen : ''
                  }`}
                >
                  Store {store.data.store_status?.toLowerCase() || 'unavailable'}
                </span>
                <span className={styles.pill}>You’re {store.data.merchant_presence}</span>
                <span
                  className={`${styles.pill} ${
                    store.data.accepting_orders ? styles.pillGreen : styles.pillOrange
                  }`}
                >
                  {store.data.accepting_orders ? 'Online orders enabled' : 'Online orders paused'}
                </span>
              </div>

              <button
                type="button"
                onClick={() => setAvailabilityModalOpen(true)}
                className={styles.btnSecondarySmall}
              >
                Manage availability
              </button>
            </div>
          </section>

          {/* Payout & Verification Prompt Card */}
          <section className={styles.dashboardVerificationPrompt}>
            <div className={styles.verificationIcon}>
              <ShieldCheck className="w-5 h-5 text-[var(--orange)]" />
            </div>
            <div className={styles.verificationBody}>
              <h2>
                {isVerified
                  ? 'Your payout checks are complete'
                  : isPending
                    ? 'Your verification is under review'
                    : 'Get ready to receive payouts'}
              </h2>
              <p>
                {isVerified
                  ? 'Bank account: Verified · Identity & business: Approved'
                  : isPending
                    ? 'Bank account and identity documents are under review.'
                    : 'Identity and bank verification are not available yet. A store verification badge does not verify payout eligibility.'}
              </p>
            </div>
            <Link href="/seller/verification" className={styles.btnSecondarySmall}>
              {isVerified
                ? 'Manage verification →'
                : isPending
                  ? 'View verification →'
                  : 'View payout readiness →'}
            </Link>
          </section>

          {/* Accounting Notice or Launch Benefit Banner */}
          <div className={styles.reportingNotice}>
            <Info className="w-4 h-4 flex-shrink-0 text-[var(--orange)]" />
            <span>
              <strong>Proceeds accounting</strong> ·{' '}
              {financial?.message ||
                (isWaiverActive
                  ? '30-day commission waiver is active. Receipt, release and bank payout are separate.'
                  : 'Accounting records of proceeds. Receipt, release and bank payout are separate.')}
            </span>
          </div>

          <MerchantBenefits />
          {proceeds.isError && (
            <p role="alert">
              Proceeds could not be loaded. Displayed balances are unavailable.{' '}
              <button onClick={() => void proceeds.refetch()}>Try again</button>
            </p>
          )}
          {financial?.reconciliation_required && (
            <p role="status">Some proceeds require financial review.</p>
          )}
          {/* Real Money Cards Grid */}
          <div className={styles.reportMoneyGrid} aria-label="Store proceeds overview">
            {moneyCards.map((card) => (
              <Link
                key={card.label}
                href={card.href}
                className={`${styles.moneyCard} ${card.featured ? styles.moneyFeatured : ''}`}
              >
                <div className={styles.moneyHeader}>
                  <span>{card.label}</span>
                  <ArrowRight />
                </div>
                <strong className={styles.moneyAmount}>{card.amount}</strong>
                <small className={styles.moneyDesc}>{card.desc}</small>
              </Link>
            ))}
          </div>

          {/* Proceeds Actions */}
          <div className={styles.dashboardFinanceActions}>
            <Link href="/seller/payouts" className={styles.storefrontLink}>
              View proceeds breakdown →
            </Link>
            <Link href="/seller/payouts" className={styles.btnSecondarySmall}>
              Request payout
            </Link>
          </div>

          <p className="text-xs text-[var(--muted)]">
            Catalog figures cover up to 100 products; order figures cover the latest 20 fulfilments,
            not a complete sales statement.
          </p>
          {fulfilments.isError && (
            <p role="alert">
              Order reporting could not be loaded. No complete sales report is available.
            </p>
          )}
          {products.isError && <p role="alert">Catalog reporting could not be loaded.</p>}
          {/* Real Sales Chart & Order Queues Grid */}
          <div className={styles.dashboardReportGrid}>
            <section className={styles.card}>
              <div className={styles.cardHead}>
                <div>
                  <h2>Recent order totals</h2>
                  <p>Latest 20 fulfilments · order totals include delivery; refunds excluded</p>
                </div>
                <select
                  className={styles.reportPeriodSelect}
                  value={reportPeriod}
                  onChange={(e) => setReportPeriod(Number(e.target.value))}
                  aria-label="Select reporting period"
                >
                  <option value={1}>Today</option>
                  <option value={7}>Last 7 days</option>
                  <option value={30}>Last 30 days</option>
                </select>
              </div>
              {fulfilments.isError || fulfilments.isPending ? (
                <p role="status">Recent order reporting is unavailable.</p>
              ) : (
                <>
                  <div className={styles.chartSummary}>
                    <strong className={styles.chartTotal}>
                      {formatProceedsMoney(totalPeriodSalesMinor.toString())}
                    </strong>
                    <span className={styles.chartMeta}>
                      {periodOrders.length} paid order{periodOrders.length === 1 ? '' : 's'} ·{' '}
                      {formatProceedsMoney(avgOrderMinor.toString())} average order
                    </span>
                  </div>
                  <svg
                    className={styles.salesChartSvg}
                    viewBox="0 0 660 175"
                    role="img"
                    aria-label={`Recent fulfilment chart for ${periodOrders.length} orders totaling ${formatProceedsMoney(totalPeriodSalesMinor.toString())}`}
                  >
                    <defs>
                      <linearGradient id="sales-shade-unique" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#c26516" stopOpacity="0.25" />
                        <stop offset="100%" stopColor="#c26516" stopOpacity="0" />
                      </linearGradient>
                    </defs>
                    <line
                      x1="0"
                      x2="660"
                      y1="35"
                      y2="35"
                      stroke="var(--line)"
                      strokeDasharray="4 5"
                    />
                    <line
                      x1="0"
                      x2="660"
                      y1="85"
                      y2="85"
                      stroke="var(--line)"
                      strokeDasharray="4 5"
                    />
                    <line
                      x1="0"
                      x2="660"
                      y1="135"
                      y2="135"
                      stroke="var(--line)"
                      strokeDasharray="4 5"
                    />
                    <polygon points={polygonPoints} fill="url(#sales-shade-unique)" />
                    <polyline
                      points={polylinePoints}
                      fill="none"
                      stroke="#b75a08"
                      strokeWidth="3"
                      strokeLinejoin="round"
                    />
                    {chartCoords.map((c, i) => (
                      <circle
                        key={i}
                        cx={c.x}
                        cy={c.y}
                        r="4"
                        fill="#b75a08"
                        className={styles.chartDot}
                      >
                        <title>{`${c.label}: ${formatProceedsMoney(c.dayTotalMinor.toString())} (${c.orderCount} orders)`}</title>
                      </circle>
                    ))}
                  </svg>
                  <div className={styles.chartAxis}>
                    <span>{reportPeriod === 1 ? 'Today' : `${reportPeriod - 1} days ago`}</span>
                    <span>Today</span>
                  </div>
                </>
              )}
            </section>

            <section className={styles.card}>
              <div className={styles.cardHead}>
                <h2>Orders to take care of</h2>
                <Link href="/seller/orders" className={styles.storefrontLink}>
                  View all →
                </Link>
              </div>
              <div className={styles.orderQueuesList}>
                <Link href="/seller/orders" className={styles.orderQueueItem}>
                  <span>Awaiting fulfilment</span>
                  <strong className={styles.queueCount}>
                    {fulfilments.isSuccess ? awaitingCount : 'Unavailable'}
                  </strong>
                </Link>
                <Link href="/seller/orders" className={styles.orderQueueItem}>
                  <span>In progress</span>
                  <strong className={styles.queueCount}>
                    {fulfilments.isSuccess ? inProgressCount : 'Unavailable'}
                  </strong>
                </Link>
                <Link href="/seller/orders?filter=dispute" className={styles.orderQueueItem}>
                  <span>Disputed</span>
                  <strong className={styles.queueCount}>{disputedCount ?? 'Unavailable'}</strong>
                </Link>
              </div>
            </section>
          </div>

          {/* Top Products (Computed from real orders) */}
          <section className={`${styles.card} ${styles.reportTopProducts}`}>
            <div className={styles.cardHead}>
              <div>
                <h2>Products in recent orders</h2>
                <p>By paid goods value · selected {reportPeriod}-day period</p>
              </div>
              <Link href="/seller/orders" className={styles.storefrontLink}>
                Order details →
              </Link>
            </div>
            {topProductsList.length > 0 ? (
              <div>
                {topProductsList.map((item, idx) => (
                  <div key={item.name} className={styles.reportProductRow}>
                    <span className={styles.reportProductRowRank}>{idx + 1}</span>
                    <div className={styles.reportProductRowMeta}>
                      <strong>{item.name}</strong>
                      <small>
                        {item.quantity} {item.unit} · {item.reference}
                      </small>
                    </div>
                    <strong className={styles.reportProductRowTotal}>
                      {money(item.totalMinor)}
                    </strong>
                  </div>
                ))}
              </div>
            ) : (
              <p className={styles.emptyStateNotice}>
                No products sold yet in this period. Once orders come in, your bestsellers will
                appear here.
              </p>
            )}
          </section>

          {/* Real Catalog Health */}
          <h2 className="text-xl font-bold mb-3 mt-6 text-[var(--ink)]">Catalog health</h2>
          <div className={styles.catalogHealthGrid}>
            <Link href="/inventory" className={styles.healthMetricBtn}>
              <span>Published products</span>
              <strong>{publishedCount}</strong>
              <small>Visible in your catalog</small>
            </Link>
            <Link href="/inventory" className={styles.healthMetricBtn}>
              <span>Product drafts</span>
              <strong>{draftCount}</strong>
              <small>Ready when you are</small>
            </Link>
            <Link href="/inventory" className={styles.healthMetricBtn}>
              <span>Low-stock variants</span>
              <strong>{lowStockCount}</strong>
              <small>Fewer than 5 available</small>
            </Link>
            <Link href="/inventory" className={styles.healthMetricBtn}>
              <span>Total products</span>
              <strong>{totalProducts}</strong>
              <small>Across unarchived products</small>
            </Link>
          </div>

          {/* Quick Tools */}
          <nav className={styles.dashboardQuickTools} aria-label="Merchant quick tools">
            {[
              { href: '/add-product', label: 'Add product', icon: Plus },
              { href: '/inventory', label: 'Manage inventory', icon: Package },
              { href: '/seller/orders', label: 'Review orders', icon: ShoppingBag },
              { href: '/seller/conversations', label: 'Conversations', icon: ChatIcon },
              { href: '/selling-preferences', label: 'Marts settings', icon: Sparkles },
              { href: `/store/${store.data.id}`, label: 'View storefront', icon: StoreIcon },
            ].map((tool) => {
              const Icon = tool.icon;
              return (
                <Link className={styles.toolButton} key={tool.label} href={tool.href}>
                  <Icon className={styles.toolIcon} />
                  <span>{tool.label}</span>
                </Link>
              );
            })}
          </nav>

          {/* Main Grid: Your Next Steps + Aside Shortcuts */}
          <div className={styles.dashboardMainGrid}>
            <section className={`${styles.card} ${styles.dashboardTasks}`}>
              <div className={styles.cardHead}>
                <div>
                  <h2>Your next steps</h2>
                  <p>A little attention goes a long way.</p>
                </div>
                <span className={`${styles.pill} ${tasks.length === 0 ? styles.pillGreen : ''}`}>
                  {tasks.length} task{tasks.length === 1 ? '' : 's'}
                </span>
              </div>
              {tasks.length > 0 ? (
                <div>
                  {tasks.map((task) => {
                    const Icon = task.icon;
                    return (
                      <div key={task.title} className={styles.taskItem}>
                        <span className={styles.taskIcon}>
                          <Icon className="w-4 h-4" />
                        </span>
                        <div className={styles.taskBody}>
                          <h3>{task.title}</h3>
                          <p>{task.text}</p>
                          <Link href={task.href} className={styles.taskAction}>
                            {task.cta} →
                          </Link>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="py-6 flex items-center gap-3">
                  <Check className="w-5 h-5 text-green-600" />
                  <div>
                    <h3 className="font-bold text-sm text-[var(--ink)]">
                      Your store is in good shape.
                    </h3>
                    <p className="text-xs text-[var(--muted)]">
                      No pending drafts, low-stock warnings, or missing setups.
                    </p>
                  </div>
                </div>
              )}
            </section>

            <aside className={styles.asideStack}>
              <section className={styles.card}>
                <h2 className="text-base font-bold mb-2">Keep the conversation going.</h2>
                <p className="text-xs text-[var(--muted)] mb-4 leading-relaxed">
                  Open your store conversations to respond to customers and review negotiation
                  activity.
                </p>
                <Link href="/seller/conversations" className={styles.primaryBtn}>
                  <ChatIcon size={16} className="w-4 h-4" /> Open conversations
                </Link>
              </section>

              <section className={styles.shareBanner}>
                <span className="text-[10px] font-bold text-[var(--orange)] tracking-wider uppercase">
                  BRING YOUR PEOPLE IN
                </span>
                <h2>Your store has a link. Make it travel.</h2>
                <p>
                  Share your storefront with customers who already know you—and those who are about
                  to.
                </p>
                <button
                  type="button"
                  onClick={handleCopyStoreLink}
                  className={styles.btnSecondarySmall}
                >
                  {copiedLink ? 'Link copied! ✓' : 'Copy storefront link →'}
                </button>
                {copyError && <p role="status">{copyError}</p>}
              </section>
            </aside>
          </div>

          {/* A Little Attention for Your Shelves (Real Low-Stock Variants) */}
          <section className={`${styles.card} ${styles.dashboardStock}`}>
            <div className={styles.cardHead}>
              <div>
                <h2>A little attention for your shelves.</h2>
                <p>Low stock means fewer than 5 available base units.</p>
              </div>
              <Link href="/inventory" className={styles.storefrontLink}>
                All inventory →
              </Link>
            </div>
            {lowStockVariants.length > 0 ? (
              <div className={styles.dashboardStockList}>
                {lowStockVariants.map((v) => (
                  <div key={`${v.productId}-${v.sku}`} className={styles.dashboardStockItem}>
                    <div className={styles.dashboardStockMeta}>
                      <strong>{v.productName}</strong>
                      <small>
                        {v.sku} · {v.variantName}
                      </small>
                    </div>
                    <span className={`${styles.pill} ${styles.pillOrange}`}>
                      {v.availableCount} available
                    </span>
                    <Link href="/inventory" className={styles.storefrontLink}>
                      Record movement →
                    </Link>
                  </div>
                ))}
              </div>
            ) : (
              <p className={styles.emptyStateNotice}>
                No low-stock variants right now. All variants have 5 or more units available.
              </p>
            )}
          </section>
        </>
      )}

      {/* Manage Availability Modal Dialog */}
      {availabilityModalOpen && store.data && (
        <div
          className={styles.modalBackdrop}
          onClick={() => setAvailabilityModalOpen(false)}
          ref={dialog}
          role="dialog"
          aria-modal="true"
          aria-labelledby="availability-dialog-title"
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
                <select
                  id="merchant_presence_select"
                  value={presence}
                  onChange={(e) => setPresence(e.target.value as 'available' | 'away')}
                >
                  <option value="available">Available</option>
                  <option value="away">Away</option>
                </select>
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
        </div>
      )}
    </>
  );
}
