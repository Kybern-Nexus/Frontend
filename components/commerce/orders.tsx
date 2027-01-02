'use client';

import { pollingInterval } from '@/lib/query-polling';

import Modal from '@/components/modal/modal';
import { InlineAlert } from '@/components/ui/inline-alert';
import { NotificationListSkeleton } from '@/components/ui/loading-skeletons';
import { FormEvent, useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowRight,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  ExternalLink,
  Mail,
  Package,
  Phone,
  Truck,
  X,
} from 'lucide-react';
import { BoxIcon } from '@/components/icon/FeedIcons';
import axios from 'axios';
import api from '@/config/axiosConfig';
import { useAuth } from '@/hooks/useAuth';
import { notify } from '@/lib/feedback';
import { money } from '@/lib/fulfilment';
import {
  copyToClipboard,
  formatDeliveryCode,
  formatDispatchTime,
  normalizeRiderStatus,
  riderShortStatusLabel,
  type LocalDispatchBuyerInfo,
} from '@/lib/local-dispatch';
import { publicImagePath, publicImageLoader } from '@/components/media/product-image';
import CheckoutShell from './checkout-shell';
import styles from './checkout.module.css';
import orderStyles from './orders.module.css';
import ReceiptConfirmation, { type ReceiptConfirmationData } from './receipt-confirmation';
import PaidCancellation from './paid-cancellation';
import ItemDisputes, { type DisputeSummary } from './item-disputes';
import RefundCenter from './refund-center';
import PaylukCheckout from './payluk-checkout';
import ReturnPolicySummary, { type PurchaseReturnPolicy } from './return-policy-summary';
import {
  BuyerLifecycle,
  fulfilmentEventLabel,
  type FulfilmentTracking,
} from './fulfilment-lifecycle';

export type BuyerOrderBucket =
  'All' | 'In progress' | 'Needs attention' | 'Completed' | 'Cancelled';

function fullyConfirmedQuantity(actual: string, expected: string) {
  const valid = /^\d+(?:\.\d{1,6})?$/;
  if (!valid.test(actual) || !valid.test(expected)) return false;
  const scaled = (value: string) => {
    const [whole, fraction = ''] = value.split('.');
    return BigInt(whole) * BigInt(1000000) + BigInt(fraction.padEnd(6, '0'));
  };
  return scaled(expected) > BigInt(0) && scaled(actual) === scaled(expected);
}

export function buyerOrderBucket(
  order: Order
): 'In progress' | 'Needs attention' | 'Completed' | 'Cancelled' {
  if (order.status === 'cancelled' || order.status === 'expired' || order.status === 'refunded') {
    return 'Cancelled';
  }
  if (!order.recovery_required && order.completion?.complete) {
    return order.completion.all_items_refunded ? 'Cancelled' : 'Completed';
  }
  if (
    order.recovery_required ||
    order.status === 'refund_required' ||
    order.fulfilment_tracking?.cancellation_summary?.dispatch_paused ||
    order.completion?.review_required ||
    order.completion?.refund_pending ||
    Boolean(
      order.disputes?.has_more || order.disputes?.cases.some((c) => !c.settlement_complete)
    ) ||
    order.fulfilment_tracking?.cancellation_summary?.refund_execution_pending
  ) {
    return 'Needs attention';
  }
  if (
    order.status === 'paid' &&
    (order.fulfilment_tracking?.handover_verified === true ||
      order.fulfilment_tracking?.carrier_delivery_reported === true) &&
    Boolean(order.receipt_confirmation?.items.length) &&
    order.receipt_confirmation!.items.every((item) =>
      fullyConfirmedQuantity(item.confirmed_quantity, item.quantity)
    )
  ) {
    return 'Completed';
  }
  return 'In progress';
}

function renderStatusBadge(order: Order) {
  if (order.status === 'refunded' || order.completion?.all_items_refunded)
    return <span className={orderStyles.badgeCancelled}>Refunded</span>;
  const bucket = buyerOrderBucket(order);
  if (bucket === 'Completed') {
    return <span className={orderStyles.badgeCompleted}>Completed</span>;
  }
  if (bucket === 'Cancelled') {
    return <span className={orderStyles.badgeCancelled}>Cancelled</span>;
  }
  if (bucket === 'Needs attention') {
    return <span className={orderStyles.badgeAttention}>Needs attention</span>;
  }
  return <span className={orderStyles.badgeInProgress}>In progress</span>;
}

export function formatOrderPlacedDate(dateStr: string): string {
  try {
    const d = new Date(dateStr);
    const day = d.toLocaleDateString('en-GB', { day: 'numeric', timeZone: 'Africa/Lagos' });
    const month = d.toLocaleDateString('en-GB', { month: 'short', timeZone: 'Africa/Lagos' });
    const hours = d.toLocaleTimeString('en-GB', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: false,
      timeZone: 'Africa/Lagos',
    });
    return `Placed ${day} ${month}, ${hours} WAT`;
  } catch {
    return `Placed ${new Date(dateStr).toLocaleDateString()}`;
  }
}

type Order = {
  completion?: {
    complete: boolean;
    all_items_refunded: boolean;
    refund_pending: boolean;
    review_required: boolean;
  } | null;
  id: string;
  reference: string;
  status:
    | 'unpaid'
    | 'expired'
    | 'cancelled'
    | 'payment_pending'
    | 'paid'
    | 'refund_required'
    | 'refunded';
  payment_status: string;
  payment_total_minor: number | null;
  buyer_taxes_minor: number | null;
  message: string;
  recovery_required: boolean;
  stock_secured: boolean;
  reservations: {
    product_name: string;
    quantity: string;
    unit_name: string;
    state: string;
    expires_at: string;
    stock_secured: boolean;
  }[];
  fulfilment_tracking?: FulfilmentTracking | null;
  receipt_confirmation?: ReceiptConfirmationData | null;
  disputes?: DisputeSummary | null;
  created_at: string;
  expires_at: string;
  payment_expires_at?: string | null;
  retention_expires_at: string | null;
  snapshot: {
    return_policy?: PurchaseReturnPolicy;
    goods_subtotal_minor?: number;
    store_credit?: { amount_minor: number };
    store_name: string;
    merchandise_subtotal_minor: number;
    fulfilment_fee_minor: number | null;
    known_total_minor: number | null;
    promotion?: { title: string; discount_minor: number } | null;
    fulfilment: {
      method: 'pickup' | 'delivery';
      address?: {
        recipient: string;
        phone: string;
        line: string;
        city: string;
        state: string;
      } | null;
      terms?: {
        address?: string;
        delivery_estimate?: string;
        delivery_fee_locked_on_payment?: boolean;
      };
    };
    items: {
      key: string;
      product_id: string;
      variant_id?: string;
      unit_id?: string;
      agreement_id?: string | null;
      product_name: string;
      variant_name: string;
      quantity: string;
      unit_name: string;
      total_minor: number;
      product_image?: string | null;
      product_image_url?: string | null;
    }[];
  };
  shipping_tracking?: {
    id: string;
    courier_name?: string | null;
    courier_status?: string | null;
    shipment_status?: string | null;
    tracking_reference?: string | null;
    tracking_url?: string | null;
    courier_phone?: string | null;
    courier_email?: string | null;
    checked_at?: string | null;
  }[];
  local_dispatch?: LocalDispatchBuyerInfo | null;
};

function BuyerDeliveryCodeCard({
  partnerName,
  code,
}: {
  partnerName?: string | null;
  code: string;
}) {
  const [copied, setCopied] = useState(false);
  const formatted = formatDeliveryCode(code);
  if (!formatted) return null;

  async function handleCopy() {
    const ok = await copyToClipboard(code.replace(/\D/g, '') || code.trim());
    if (ok) {
      setCopied(true);
      notify.success('Delivery code copied.');
      window.setTimeout(() => setCopied(false), 2500);
    } else {
      notify.error('Could not copy delivery code.');
    }
  }

  return (
    <section
      aria-label="6-digit delivery code"
      className={`${styles.card} border-[var(--orange)]/40 bg-[var(--peach)]/45 space-y-3`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--orange)]">
            Delivery code{partnerName ? ` · ${partnerName}` : ''}
          </p>
          <h2 className="mt-0.5 text-base font-extrabold text-[var(--ink)]">
            6-digit delivery code
          </h2>
        </div>
        <button
          type="button"
          onClick={() => void handleCopy()}
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[var(--line-strong)] bg-[var(--surface)] px-3 py-1.5 text-xs font-semibold text-[var(--ink)] hover:border-[var(--orange)] hover:text-[var(--orange)] transition-colors cursor-pointer"
        >
          {copied ? (
            <Check className="h-3.5 w-3.5 text-[var(--green)]" aria-hidden="true" />
          ) : (
            <Copy className="h-3.5 w-3.5" aria-hidden="true" />
          )}
          <span>{copied ? 'Copied' : 'Copy code'}</span>
        </button>
      </div>
      <output
        aria-label="Delivery code"
        className="block rounded-xl border border-[var(--line)] bg-[var(--surface)] px-4 py-3 text-center text-3xl font-extrabold tracking-[0.22em] tabular-nums text-[var(--ink)]"
      >
        {formatted}
      </output>
      <p className="text-xs leading-relaxed text-[var(--muted)]">
        <strong>Step 1:</strong> Call out this 6-digit code to your rider at delivery so they can
        verify handover. <strong>Step 2:</strong> Inspect your items and tap{' '}
        <strong>Confirm Receipt</strong>.
      </p>
    </section>
  );
}

const SHIPBUBBLE_MILESTONES = [
  { key: 'pending', label: 'Pending', detail: 'Awaiting courier confirmation' },
  { key: 'confirmed', label: 'Confirmed', detail: 'Courier confirmed booking' },
  { key: 'picked_up', label: 'Picked up', detail: 'Parcel collected by courier' },
  { key: 'in_transit', label: 'In transit', detail: 'On the way to your address' },
  { key: 'delivered', label: 'Delivered', detail: 'Carrier reports delivery' },
] as const;

function courierMilestoneIndex(status?: string | null): number {
  const normalized = status === 'completed' ? 'delivered' : status;
  return SHIPBUBBLE_MILESTONES.findIndex((m) => m.key === normalized);
}
const names = {
  unpaid: 'Unpaid',
  expired: 'Expired',
  cancelled: 'Cancelled',
  payment_pending: 'Payment pending',
  paid: 'Paid',
  refund_required: 'Payment needs recovery',
  refunded: 'Refund confirmed',
};
const path = '/api/v1/commerce/orders';
function errorMessage(error: unknown, fallback: string) {
  return axios.isAxiosError(error) && typeof error.response?.data?.detail === 'string'
    ? error.response.data.detail
    : fallback;
}
function Selections({ order }: { order: Order }) {
  return (
    <div className="mt-5 divide-y divide-[var(--line)]">
      {order.snapshot.items.map((item) => {
        const rawImg = item.product_image_url ?? item.product_image;
        const img = rawImg ? publicImagePath(rawImg) : null;
        return (
          <div
            className="flex items-center justify-between gap-4 py-4 first:pt-0 last:pb-0"
            key={item.key}
          >
            <div className="flex items-center gap-3.5 min-w-0">
              <span className="h-16 w-16 shrink-0 overflow-hidden rounded-xl border border-[var(--line)] bg-[var(--paper)] flex items-center justify-center text-[var(--muted)]">
                {img ? (
                  <Image
                    src={img}
                    alt={item.product_name}
                    width={64}
                    height={64}
                    className="h-full w-full object-cover"
                    loader={publicImageLoader}
                  />
                ) : (
                  <Package className="h-5 w-5" aria-hidden="true" />
                )}
              </span>
              <div className="min-w-0">
                <Link
                  href={`/product/${item.product_id}`}
                  className="block truncate text-[15px] font-bold text-[var(--ink)] hover:text-[var(--orange)] transition-colors"
                >
                  {item.product_name}
                </Link>
                <p className="mt-0.5 text-xs text-[var(--muted)]">
                  {item.variant_name} · {item.quantity} {item.unit_name}
                </p>
              </div>
            </div>
            <strong className="shrink-0 text-[15px] font-extrabold tabular-nums text-[var(--ink)]">
              {money(item.total_minor)}
            </strong>
          </div>
        );
      })}
    </div>
  );
}
export default function Orders({ orderId }: { orderId?: string }) {
  const router = useRouter();
  const { user, isInitializing } = useAuth();
  const [page, setPage] = useState(1);
  const [selectedFilter, setSelectedFilter] = useState<BuyerOrderBucket>('All');
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [confirm, setConfirm] = useState(false);
  const [activeModal, setActiveModal] = useState<'cancel' | 'dispute' | null>(null);
  const [showMoreDetails, setShowMoreDetails] = useState(false);
  const [clock, setClock] = useState(() => Date.now());
  useEffect(() => {
    if (!orderId) return;
    const timer = setInterval(() => setClock(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [orderId]);
  const cache = useQueryClient();
  const listing = useQuery({
    queryKey: ['checkout-orders', user?.id, page, query],
    enabled: Boolean(user) && !isInitializing && !orderId,
    queryFn: async () =>
      (
        await api.get<{ items: Order[]; total: number; page_size: number }>(path, {
          params: { page, state: 'all', q: query },
        })
      ).data,
    retry: false,
    staleTime: 15_000,
  });
  const detail = useQuery({
    queryKey: ['checkout-order', user?.id, orderId],
    enabled: Boolean(user) && !isInitializing && Boolean(orderId),
    queryFn: async () => (await api.get<Order>(`${path}/${orderId}`)).data,
    retry: false,
    staleTime: 15_000,
    refetchInterval: (q) =>
      pollingInterval(q.state.data?.status === 'payment_pending' ? 4000 : 30000)(q),
  });
  const validation = useMutation({
    mutationFn: async () => {
      if (!detail.data?.id) throw new Error('Load your order before validating it.');
      return (
        await api.post<{ status: string; message: string }>(`${path}/${detail.data.id}/validate`)
      ).data;
    },
  });
  const cancel = useMutation({
    mutationFn: async () => {
      if (!detail.data?.id) throw new Error('Load your order before cancelling it.');
      return (await api.post<Order>(`${path}/${detail.data.id}/cancel`)).data;
    },
    onSuccess: async () => {
      setConfirm(false);
      await cache.invalidateQueries({ queryKey: ['checkout-order', user?.id, orderId] });
      await cache.invalidateQueries({ queryKey: ['checkout-orders', user?.id] });
    },
  });
  const active = orderId ? detail : listing;
  const order = detail.data;
  const reorder = useMutation({
    mutationFn: async () => {
      if (!order) return;
      let revision = (await api.get<{ revision: number }>('/api/v1/commerce/cart')).data.revision;
      for (const item of order.snapshot.items) {
        if (!item.variant_id || !item.unit_id) {
          throw new Error('This order cannot be re-added automatically. Open the product page.');
        }
        const updated = (
          await api.put<{ revision: number }>('/api/v1/commerce/cart/items', {
            expected_revision: revision,
            product_id: item.product_id,
            variant_id: item.variant_id,
            unit_id: item.unit_id,
            quantity: item.quantity,
            agreement_id: item.agreement_id ?? null,
          })
        ).data;
        revision = updated.revision;
      }
    },
    onSuccess: async () => {
      await cache.invalidateQueries({ queryKey: ['commerce-cart'] });
      router.push('/cart');
    },
  });
  function find(event: FormEvent) {
    event.preventDefault();
    setPage(1);
    setQuery(search.trim());
  }
  function exportOrder() {
    if (!order) return;
    const url = URL.createObjectURL(
      new Blob([JSON.stringify(order, null, 2)], { type: 'application/json' })
    );
    const link = document.createElement('a');
    link.href = url;
    link.download = `${order.reference}.json`;
    link.click();
    URL.revokeObjectURL(url);
  }

  const allOrders = listing.data?.items ?? [];
  const counts = {
    All: listing.data?.total ?? allOrders.length,
    'In progress': allOrders.filter((o) => buyerOrderBucket(o) === 'In progress').length,
    'Needs attention': allOrders.filter((o) => buyerOrderBucket(o) === 'Needs attention').length,
    Completed: allOrders.filter((o) => buyerOrderBucket(o) === 'Completed').length,
    Cancelled: allOrders.filter((o) => buyerOrderBucket(o) === 'Cancelled').length,
  };
  const displayedOrders = allOrders.filter((o) => {
    if (selectedFilter === 'All') return true;
    return buyerOrderBucket(o) === selectedFilter;
  });

  return (
    <CheckoutShell>
      <main className={styles.main}>
        <div className={styles.top}>
          <div>
            <span className={styles.eyebrow}>From good find to your doorstep</span>
            <h1>{orderId ? 'Your order' : 'Your orders'}</h1>
            <p className={styles.caption}>Keep up with each store, every step of the way.</p>
          </div>
          <Link
            href={orderId ? '/orders' : '/'}
            className="inline-flex items-center gap-1.5 text-[var(--orange)] font-semibold text-sm hover:underline"
          >
            <span>{orderId ? 'All your orders' : 'Discover more'}</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
        {isInitializing ? (
          <NotificationListSkeleton />
        ) : !user ? (
          <Link href="/login" className={styles.link}>
            Sign in to see your orders
          </Link>
        ) : (
          <>
            {!orderId && (
              <div className={orderStyles.tools}>
                <form
                  role="search"
                  aria-label="Search your orders"
                  onSubmit={find}
                  className={orderStyles.searchForm}
                >
                  <label className={orderStyles.searchLabel}>
                    <span>Find an order</span>
                    <input
                      type="search"
                      placeholder="Order number, store or product"
                      maxLength={100}
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      className={orderStyles.searchInput}
                    />
                  </label>
                  <button type="submit" className={orderStyles.searchButton}>
                    Search
                  </button>
                </form>
                <div className={orderStyles.tabs} role="group" aria-label="Filter orders">
                  {(
                    ['All', 'In progress', 'Needs attention', 'Completed', 'Cancelled'] as const
                  ).map((tab) => {
                    const isActive = selectedFilter === tab;
                    return (
                      <button
                        key={tab}
                        type="button"
                        className={`${orderStyles.tab} ${isActive ? orderStyles.tabActive : ''}`}
                        aria-pressed={isActive}
                        onClick={() => {
                          setSelectedFilter(tab);
                        }}
                      >
                        <span>{tab}</span>
                        <span className={orderStyles.tabCount}>{counts[tab]}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
            {active.isPending && <NotificationListSkeleton />}
            {active.isError && (
              <InlineAlert as="div" role="alert" className={styles.notice}>
                <span>
                  Your {orderId ? 'order' : 'orders'} could not be loaded right now. This may be due
                  to a slow or unstable network connection.
                </span>{' '}
                <button
                  type="button"
                  onClick={() => void active.refetch()}
                  className="font-semibold underline ml-1 cursor-pointer"
                >
                  Try again
                </button>
              </InlineAlert>
            )}
            {!orderId && listing.data && !listing.isError && (
              <>
                {allOrders.length === 0 ? (
                  query ? (
                    <section className={orderStyles.emptyFilterCard}>
                      <h2 className="font-bold text-xl">No orders found</h2>
                      <p className="text-[var(--muted)] text-sm">
                        Try another store, product or order number.
                      </p>
                      <button
                        type="button"
                        className={orderStyles.clearFiltersButton}
                        onClick={() => {
                          setSelectedFilter('All');
                          setSearch('');
                          setQuery('');
                          setPage(1);
                        }}
                      >
                        Show all orders
                      </button>
                    </section>
                  ) : (
                    <section className="text-center py-12 px-6 max-w-lg mx-auto">
                      <div className="w-[70px] h-[70px] rounded-[20px] bg-[var(--peach)] text-[var(--orange)] flex items-center justify-center mx-auto mb-6">
                        <BoxIcon size={28} className="w-7 h-7" />
                      </div>
                      <h2 className="text-2xl sm:text-3xl font-extrabold text-[var(--ink)] mb-3 tracking-tight">
                        Your first good find is still out there
                      </h2>
                      <p className="text-xs sm:text-sm text-[var(--muted)] mb-6 max-w-sm mx-auto leading-relaxed">
                        Your orders will appear here after checkout. Explore products from stores to
                        find your next purchase.
                      </p>
                      <Link
                        href="/"
                        className="inline-block px-6 py-3 rounded-xl bg-[var(--action-bg)] text-[var(--action-text)] text-xs font-bold hover:brightness-110 transition shadow-sm"
                      >
                        Explore marketplace
                      </Link>
                    </section>
                  )
                ) : displayedOrders.length === 0 ? (
                  <section className={orderStyles.emptyFilterCard}>
                    <h2 className="font-bold text-xl">No orders found</h2>
                    <p className="text-[var(--muted)] text-sm">
                      Try another store, product or order number.
                    </p>
                    <button
                      type="button"
                      className={orderStyles.clearFiltersButton}
                      onClick={() => {
                        setSelectedFilter('All');
                        setSearch('');
                        setQuery('');
                        setPage(1);
                      }}
                    >
                      Show all orders
                    </button>
                  </section>
                ) : (
                  <div className={orderStyles.orderList}>
                    {displayedOrders.map((item) => (
                      <article className={orderStyles.orderCard} key={item.id}>
                        <div className={orderStyles.orderTop}>
                          <div>
                            <span className={orderStyles.storeLink}>
                              {item.snapshot.store_name}
                            </span>
                            <h3 className={orderStyles.orderRef}>
                              {item.snapshot.items[0]?.product_name ?? item.reference}
                              {item.snapshot.items.length > 1
                                ? ` + ${item.snapshot.items.length - 1} more`
                                : ''}
                            </h3>
                            <p className={orderStyles.orderDate}>
                              Order #{item.reference} · {formatOrderPlacedDate(item.created_at)}
                            </p>
                          </div>
                          {renderStatusBadge(item)}
                        </div>
                        <div className={orderStyles.preview}>
                          {item.snapshot.items.slice(0, 3).map((line) => {
                            const rawImg = line.product_image_url ?? line.product_image;
                            const img = rawImg ? publicImagePath(rawImg) : null;
                            return (
                              <div className={orderStyles.item} key={line.key}>
                                <div className={orderStyles.imageWrapper}>
                                  {img ? (
                                    <Image
                                      src={img}
                                      alt={line.product_name}
                                      width={70}
                                      height={78}
                                      className={orderStyles.thumbnail}
                                      loader={publicImageLoader}
                                    />
                                  ) : (
                                    <span className={orderStyles.imageFallback}>
                                      <Package className="w-6 h-6" aria-hidden="true" />
                                    </span>
                                  )}
                                </div>
                                <div className={orderStyles.itemInfo}>
                                  <strong className={orderStyles.itemName}>
                                    <Link
                                      href={`/product/${line.product_id}`}
                                      className="hover:underline"
                                    >
                                      {line.product_name}
                                    </Link>
                                  </strong>
                                  <small className={orderStyles.itemMeta}>
                                    {line.quantity} {line.unit_name || 'item'} ·{' '}
                                    {line.variant_name || 'Standard'}
                                  </small>
                                </div>
                              </div>
                            );
                          })}
                          {item.snapshot.items.length > 3 && (
                            <p className={orderStyles.moreSelections}>
                              + {item.snapshot.items.length - 3} more selections
                            </p>
                          )}
                        </div>
                        <div className={orderStyles.cardFooter}>
                          <div>
                            <span className={orderStyles.fulfilmentLabel}>
                              {item.snapshot.fulfilment.method === 'pickup'
                                ? 'Store pickup'
                                : 'Delivery'}{' '}
                              · {item.snapshot.items.length} selection
                              {item.snapshot.items.length === 1 ? '' : 's'}
                            </span>
                            <strong className={orderStyles.totalPrice}>
                              {money(
                                item.payment_total_minor ??
                                  item.snapshot.known_total_minor ??
                                  item.snapshot.merchandise_subtotal_minor
                              )}
                            </strong>
                          </div>
                          <Link
                            className={orderStyles.viewOrderButton}
                            href={`/orders/${encodeURIComponent(item.reference || item.id)}`}
                            aria-label={`View order ${item.reference}`}
                          >
                            View order <ArrowRight className="w-4 h-4" />
                          </Link>
                        </div>
                      </article>
                    ))}
                  </div>
                )}
                <nav className={orderStyles.pagination} aria-label="Order pages">
                  <button disabled={page === 1} onClick={() => setPage((p) => p - 1)}>
                    Previous orders
                  </button>
                  <span>Page {page}</span>
                  <button
                    disabled={page * (listing.data?.page_size ?? 20) >= (listing.data?.total ?? 0)}
                    onClick={() => setPage((p) => p + 1)}
                  >
                    More orders
                  </button>
                </nav>
              </>
            )}
            {orderId && order && !detail.isError && (
              <div className={styles.orderColumns}>
                <section className={`${styles.card} ${styles.orderPrimary}`}>
                  <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[var(--line)] pb-4">
                    <div className="min-w-0">
                      <span className="text-xs font-bold uppercase tracking-wider text-[var(--orange)]">
                        {order.snapshot.store_name}
                      </span>
                      <h2 className="mt-1 text-xl font-extrabold tracking-tight text-[var(--ink)]">
                        {order.snapshot.items[0]?.product_name ?? order.reference}
                        {order.snapshot.items.length > 1
                          ? ` + ${order.snapshot.items.length - 1} more`
                          : ''}
                      </h2>
                      <p className="mt-1 text-xs text-[var(--muted)]">
                        Order #{order.reference} · {formatOrderPlacedDate(order.created_at)}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      {renderStatusBadge(order)}
                      <span className={styles.pill}>{names[order.status]}</span>
                    </div>
                  </div>
                  <Selections order={order} />
                </section>
                <div className={styles.orderDetails}>
                  <section className={styles.card} aria-label="Order fulfilment">
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                      <h2 className="font-bold text-lg text-[var(--ink)]">
                        {order.snapshot.fulfilment.method === 'pickup'
                          ? 'Store pickup'
                          : 'MartsPlaza delivery'}
                      </h2>
                      {order.snapshot.fulfilment.terms?.delivery_estimate && (
                        <span className="inline-flex items-center rounded-full bg-[var(--paper)] border border-[var(--line)] px-2.5 py-1 text-xs font-semibold text-[var(--muted)]">
                          {order.snapshot.fulfilment.terms.delivery_estimate}
                        </span>
                      )}
                    </div>
                    {(order.snapshot.fulfilment.terms?.address ||
                      order.snapshot.fulfilment.address) && (
                      <div className="rounded-xl border border-[var(--line)] bg-[var(--paper)] p-4 text-sm leading-relaxed text-[var(--ink)]">
                        {order.snapshot.fulfilment.terms?.address && (
                          <p>{order.snapshot.fulfilment.terms.address}</p>
                        )}
                        {order.snapshot.fulfilment.address && (
                          <address className="not-italic space-y-0.5">
                            <p className="font-bold text-[var(--ink)]">
                              {order.snapshot.fulfilment.address.recipient}
                            </p>
                            <p className="text-xs text-[var(--muted)]">
                              {order.snapshot.fulfilment.address.phone}
                            </p>
                            <p className="pt-1 text-sm text-[var(--ink)]">
                              {order.snapshot.fulfilment.address.line}
                            </p>
                            <p className="text-xs text-[var(--muted)]">
                              {order.snapshot.fulfilment.address.city},{' '}
                              {order.snapshot.fulfilment.address.state}
                            </p>
                          </address>
                        )}
                      </div>
                    )}
                    {order.snapshot.fulfilment.terms?.delivery_fee_locked_on_payment && (
                      <p className={`${styles.caption} mt-2.5`}>
                        Your delivery fee is fixed once payment succeeds.
                      </p>
                    )}
                    {(order.status === 'unpaid' || order.status === 'payment_pending') && (
                      <p className={`${styles.caption} mt-2`}>
                        The seller can prepare this order only after payment is confirmed.
                      </p>
                    )}
                  </section>
                  {(() => {
                    const localDispatch = order.local_dispatch ?? null;
                    const localStatus = localDispatch
                      ? normalizeRiderStatus(localDispatch.rider_status)
                      : null;
                    const partnerName = localDispatch?.partner_name?.trim() || 'Local dispatch';
                    const allItemsConfirmed = Boolean(
                      order.completion?.complete ||
                      (order.receipt_confirmation?.items.length &&
                        order.receipt_confirmation.items.every((item) =>
                          fullyConfirmedQuantity(item.confirmed_quantity, item.quantity)
                        ))
                    );
                    const receiptCardShown = Boolean(
                      order.receipt_confirmation &&
                      (order.receipt_confirmation.handover_verified ||
                        order.receipt_confirmation.carrier_delivery_reported === true) &&
                      !(
                        order.receipt_confirmation.handover_verified &&
                        order.receipt_confirmation.items.length > 0 &&
                        order.receipt_confirmation.items.every(
                          (item) => !/[1-9]/.test(item.remaining_quantity)
                        )
                      )
                    );
                    const deliveredTimeLabel = formatDispatchTime(localDispatch?.delivered_at);
                    return (
                      <>
                        {localDispatch && localStatus === 'delivered' && !allItemsConfirmed && (
                          <section
                            role="status"
                            aria-label="Parcel marked delivered"
                            className="rounded-[18px] border border-[var(--orange)]/45 bg-[var(--peach)] p-5 space-y-3"
                          >
                            <div className="flex items-start gap-3">
                              <span
                                aria-hidden="true"
                                className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--action-bg)] text-[var(--action-text)]"
                              >
                                <Truck className="h-4 w-4" />
                              </span>
                              <div className="min-w-0 space-y-1">
                                <p className="text-sm font-extrabold leading-snug text-[var(--ink)]">
                                  Your parcel was marked delivered — inspect your items and tap
                                  Confirm Receipt
                                </p>
                                <p className="text-xs leading-relaxed text-[var(--muted)]">
                                  {partnerName}
                                  {deliveredTimeLabel ? ` · ${deliveredTimeLabel}` : ''}. Payment
                                  stays protected until you confirm receipt.
                                </p>
                              </div>
                            </div>
                            <button
                              type="button"
                              className={`${styles.button} w-full sm:w-auto`}
                              onClick={() => {
                                if (receiptCardShown) {
                                  const el = document.getElementById('confirm-receipt');
                                  if (el) {
                                    el.scrollIntoView({ behavior: 'smooth', block: 'start' });
                                    el.focus({ preventScroll: true });
                                    return;
                                  }
                                }
                                void detail.refetch();
                              }}
                            >
                              Confirm Receipt
                            </button>
                          </section>
                        )}
                        {localDispatch?.delivery_code &&
                          localStatus !== 'delivered' &&
                          !allItemsConfirmed && (
                            <BuyerDeliveryCodeCard
                              partnerName={localDispatch.partner_name}
                              code={localDispatch.delivery_code}
                            />
                          )}
                        {receiptCardShown && order.receipt_confirmation && (
                          <ReceiptConfirmation
                            orderId={order.id}
                            data={order.receipt_confirmation}
                            disabled={detail.isFetching}
                            localDispatchPartnerName={localDispatch?.partner_name}
                            onRefresh={async () => {
                              await cache.invalidateQueries({
                                queryKey: ['checkout-order', user?.id, orderId],
                              });
                              await cache.invalidateQueries({
                                queryKey: ['checkout-orders', user?.id],
                              });
                            }}
                          />
                        )}
                      </>
                    );
                  })()}
                  {order.fulfilment_tracking && (
                    <section className={styles.card} aria-label="Fulfilment timeline">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <h2 className="font-bold text-xl">Your order’s progress</h2>
                          <p className={styles.caption}>
                            {order.fulfilment_tracking.method === 'pickup'
                              ? 'Preparation promised by'
                              : 'Dispatch promised by'}{' '}
                            <time dateTime={order.fulfilment_tracking.action_due_at}>
                              {new Date(order.fulfilment_tracking.action_due_at).toLocaleString()}
                            </time>
                          </p>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          {order.local_dispatch && (
                            <span
                              className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ${
                                normalizeRiderStatus(order.local_dispatch.rider_status) ===
                                'delivered'
                                  ? 'bg-[var(--green-soft)] text-[var(--green)]'
                                  : 'bg-[var(--peach)] text-[var(--orange)]'
                              }`}
                            >
                              {order.local_dispatch.partner_name?.trim() || 'Local dispatch'} ·{' '}
                              {riderShortStatusLabel(order.local_dispatch.rider_status)}
                            </span>
                          )}
                          <span className="inline-flex items-center rounded-full bg-[var(--peach)] px-2.5 py-1 text-xs font-semibold text-[var(--orange)]">
                            {order.fulfilment_tracking.method === 'pickup'
                              ? 'Store pickup'
                              : 'Delivery'}
                          </span>
                        </div>
                      </div>

                      {order.fulfilment_tracking.deadline_missed && (
                        <p role="status">
                          The promised time has passed. Review the available deadline or
                          cancellation actions below.
                        </p>
                      )}
                      {order.fulfilment_tracking.payment_blocked && (
                        <InlineAlert as="p" role="alert">
                          A payment issue needs review before fulfilment can continue.
                        </InlineAlert>
                      )}

                      {(() => {
                        const tl = order.fulfilment_tracking.timeline;
                        const firstParcel = order.shipping_tracking?.[0] ?? null;
                        const findTime = (kinds: string[]) => {
                          const ev = tl.find((e) => kinds.includes(e.kind));
                          return ev ? new Date(ev.occurred_at).toLocaleString() : null;
                        };
                        const isPickup = order.fulfilment_tracking.method === 'pickup';
                        const localDispatch = order.local_dispatch ?? null;
                        const localPartnerName =
                          localDispatch?.partner_name?.trim() || 'Local dispatch';
                        const localStatus = localDispatch
                          ? normalizeRiderStatus(localDispatch.rider_status)
                          : null;
                        const localPickedUpTime = formatDispatchTime(localDispatch?.picked_up_at);
                        const localDeliveredTime = formatDispatchTime(localDispatch?.delivered_at);
                        const paidTime = findTime(['paid', 'preparing']);
                        const packedTime = findTime(['packed', 'pickup_ready', 'ready_for_pickup']);
                        const dispatchedTime = findTime([
                          'dispatched',
                          'courier_collected',
                          'in_transit',
                        ]);
                        const deliveredTime = findTime([
                          'carrier_delivered',
                          'delivered',
                          'handover_verified',
                        ]);
                        const hasReceiptProof = Boolean(
                          order.receipt_confirmation?.handover_verified ||
                          order.receipt_confirmation?.carrier_delivery_reported ||
                          order.fulfilment_tracking.handover_verified ||
                          order.fulfilment_tracking.carrier_delivery_reported
                        );
                        const receiptDone =
                          Boolean(order.completion?.complete) ||
                          Boolean(
                            hasReceiptProof &&
                            order.receipt_confirmation?.items?.length &&
                            order.receipt_confirmation.items.every(
                              (it) =>
                                Number(it.confirmed_quantity) > 0 &&
                                Number(it.remaining_quantity) <= 0
                            )
                          );

                        const steps = isPickup
                          ? [
                              {
                                key: 'paid',
                                label: 'Payment confirmed · preparing',
                                detail: paidTime || 'Order confirmed',
                                done: true,
                              },
                              {
                                key: 'packed',
                                label: 'Ready for store pickup',
                                detail: packedTime || 'Waiting for store to prepare your items',
                                done: Boolean(
                                  packedTime ||
                                  order.fulfilment_tracking.pickup_ready_at ||
                                  order.fulfilment_tracking.handover_verified ||
                                  receiptDone
                                ),
                              },
                              {
                                key: 'handover',
                                label: 'Pickup handover verified',
                                detail:
                                  deliveredTime || 'Show your 6-digit pickup code at the store',
                                done: Boolean(
                                  order.fulfilment_tracking.handover_verified || receiptDone
                                ),
                              },
                              {
                                key: 'receipt',
                                label: 'Buyer receipt confirmation',
                                detail: receiptDone
                                  ? 'Receipt confirmed'
                                  : 'Confirm once you’ve checked your item',
                                done: receiptDone,
                              },
                            ]
                          : [
                              {
                                key: 'paid',
                                label: 'Payment confirmed · preparing',
                                detail: paidTime || 'Order confirmed',
                                done: true,
                              },
                              {
                                key: 'packed',
                                label: 'Seller packed your items',
                                detail: packedTime || 'Waiting for seller to pack',
                                done: Boolean(
                                  packedTime || dispatchedTime || deliveredTime || receiptDone
                                ),
                              },
                              {
                                key: 'dispatched',
                                label: 'Picked up by courier',
                                detail: localDispatch
                                  ? localStatus === 'picked_up' || localStatus === 'delivered'
                                    ? localPickedUpTime ||
                                      dispatchedTime ||
                                      `Picked up by ${localPartnerName}`
                                    : `Pending pickup by ${localPartnerName}`
                                  : dispatchedTime ||
                                    (firstParcel?.courier_name
                                      ? `${firstParcel.courier_name} · ${firstParcel.tracking_reference || 'Confirmed'}`
                                      : 'Pending courier pickup'),
                                done: Boolean(
                                  dispatchedTime ||
                                  localPickedUpTime ||
                                  localStatus === 'picked_up' ||
                                  localStatus === 'delivered' ||
                                  deliveredTime ||
                                  localDeliveredTime ||
                                  receiptDone
                                ),
                              },
                              {
                                key: 'transit',
                                label: 'In transit',
                                detail:
                                  localStatus === 'picked_up' ||
                                  localStatus === 'delivered' ||
                                  dispatchedTime ||
                                  deliveredTime ||
                                  receiptDone
                                    ? localDispatch
                                      ? `On the way with ${localPartnerName}`
                                      : 'On the way to your delivery address'
                                    : 'Updates appear once in transit',
                                done: Boolean(
                                  dispatchedTime ||
                                  localPickedUpTime ||
                                  localStatus === 'picked_up' ||
                                  localStatus === 'delivered' ||
                                  deliveredTime ||
                                  localDeliveredTime ||
                                  receiptDone
                                ),
                              },
                              {
                                key: 'delivered',
                                label:
                                  order.fulfilment_tracking.carrier_delivery_reported ||
                                  localStatus === 'delivered'
                                    ? 'Courier marked delivered'
                                    : 'Carrier reports delivery',
                                detail:
                                  localStatus === 'delivered' ||
                                  order.fulfilment_tracking.carrier_delivery_reported
                                    ? localDeliveredTime || deliveredTime
                                      ? `Delivered · ${localDeliveredTime || deliveredTime}`
                                      : 'Delivered · Confirm received items below'
                                    : 'Courier will report upon delivery',
                                done: Boolean(
                                  order.fulfilment_tracking.carrier_delivery_reported ||
                                  localStatus === 'delivered' ||
                                  deliveredTime ||
                                  localDeliveredTime ||
                                  receiptDone
                                ),
                              },
                              {
                                key: 'receipt',
                                label: 'Buyer receipt confirmation',
                                detail: receiptDone
                                  ? 'Receipt confirmed'
                                  : 'Confirm once you’ve checked your item',
                                done: receiptDone,
                              },
                            ];

                        const lastDoneIndex = steps.reduce(
                          (acc, s, idx) => (s.done ? idx : acc),
                          0
                        );

                        return (
                          <ol
                            className="relative mt-4 space-y-0"
                            aria-label={
                              isPickup ? 'Order pickup milestones' : 'Courier delivery milestones'
                            }
                          >
                            {steps.map((step, stepIdx) => {
                              const isLast = stepIdx === steps.length - 1;
                              const nextDone = !isLast && steps[stepIdx + 1].done;
                              const isCurrent = stepIdx === lastDoneIndex;
                              return (
                                <li
                                  key={step.key}
                                  aria-current={isCurrent ? 'step' : undefined}
                                  className="relative flex items-start gap-3 pb-5 last:pb-0"
                                >
                                  {!isLast && (
                                    <span
                                      aria-hidden="true"
                                      className={`absolute left-[9px] top-5 bottom-0 w-0.5 ${
                                        step.done && nextDone
                                          ? 'bg-[var(--orange)]'
                                          : step.done
                                            ? 'bg-[var(--orange)]/40'
                                            : 'bg-[var(--line)]'
                                      }`}
                                    />
                                  )}
                                  <span
                                    aria-hidden="true"
                                    className={`relative z-10 mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-colors ${
                                      step.done
                                        ? 'border-[var(--orange)] bg-[var(--orange)] text-white'
                                        : 'border-[var(--line)] bg-[var(--surface)] text-transparent'
                                    }`}
                                  >
                                    <Check className="h-3 w-3 stroke-[3]" />
                                  </span>
                                  <div className="min-w-0 flex-1 leading-tight">
                                    <div
                                      className={`text-sm font-semibold ${
                                        step.done ? 'text-[var(--ink)]' : 'text-[var(--muted)]'
                                      }`}
                                    >
                                      {step.label}
                                    </div>
                                    <div className="mt-0.5 text-xs text-[var(--muted)]">
                                      {step.detail}
                                    </div>
                                  </div>
                                </li>
                              );
                            })}
                          </ol>
                        );
                      })()}

                      {(() => {
                        const visibleTracking = (order.shipping_tracking ?? []).filter(
                          (parcel) =>
                            !order.local_dispatch ||
                            Boolean(
                              parcel.courier_phone ||
                              parcel.courier_email ||
                              parcel.tracking_url ||
                              parcel.tracking_reference
                            )
                        );
                        if (!visibleTracking.length) return null;
                        return (
                          <div className="mt-4 space-y-2 border-t border-[var(--line)] pt-4">
                            {visibleTracking.map((parcel, idx) => (
                              <div
                                key={parcel.id}
                                className="rounded-xl border border-[var(--line)] bg-[var(--paper)] p-3.5 text-xs space-y-2"
                              >
                                <div className="flex items-center justify-between gap-2 flex-wrap">
                                  <div>
                                    <strong className="text-sm text-[var(--ink)] block">
                                      {parcel.courier_name || `Parcel ${idx + 1}`}
                                    </strong>
                                    {parcel.tracking_reference && (
                                      <span className="text-[var(--muted)]">
                                        Tracking reference:{' '}
                                        <code className="text-[var(--ink)] font-semibold">
                                          {parcel.tracking_reference}
                                        </code>
                                      </span>
                                    )}
                                  </div>
                                  <span className="inline-flex items-center rounded-full bg-[var(--peach)] px-2.5 py-1 text-[11px] font-semibold text-[var(--orange)]">
                                    {parcel.courier_status || 'Tracking active'}
                                  </span>
                                </div>

                                {(parcel.courier_phone ||
                                  parcel.courier_email ||
                                  parcel.tracking_url) && (
                                  <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[var(--line)]">
                                    {parcel.courier_phone && (
                                      <a
                                        href={`tel:${parcel.courier_phone}`}
                                        className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--line)] bg-[var(--surface)] px-2.5 py-1.5 text-[11px] font-semibold text-[var(--ink)] hover:border-[var(--orange)] hover:text-[var(--orange)] transition-colors"
                                      >
                                        <Phone className="h-3 w-3" aria-hidden="true" />
                                        {parcel.courier_phone}
                                      </a>
                                    )}
                                    {parcel.courier_email && (
                                      <a
                                        href={`mailto:${encodeURIComponent(parcel.courier_email)}`}
                                        className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--line)] bg-[var(--surface)] px-2.5 py-1.5 text-[11px] font-semibold text-[var(--ink)] hover:border-[var(--orange)] hover:text-[var(--orange)] transition-colors"
                                      >
                                        <Mail className="h-3 w-3" aria-hidden="true" />
                                        {parcel.courier_email}
                                      </a>
                                    )}
                                    {parcel.tracking_url && (
                                      <a
                                        href={parcel.tracking_url}
                                        referrerPolicy="no-referrer"
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--line)] bg-[var(--surface)] px-2.5 py-1.5 text-[11px] font-semibold text-[var(--orange)] hover:border-[var(--orange)] transition-colors"
                                      >
                                        <ExternalLink className="h-3 w-3" aria-hidden="true" />
                                        Track with courier
                                      </a>
                                    )}
                                  </div>
                                )}
                              </div>
                            ))}
                          </div>
                        );
                      })()}

                      {order.local_dispatch?.support_phone && (
                        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--line)] bg-[var(--paper)] px-3.5 py-2.5 text-xs">
                          <span className="text-[var(--muted)]">
                            Need help with delivery? Contact{' '}
                            <strong className="text-[var(--ink)]">
                              {order.local_dispatch.partner_name || 'Local dispatch'}
                            </strong>
                          </span>
                          <a
                            href={`tel:${order.local_dispatch.support_phone.replace(/[^\d+]/g, '')}`}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--line)] bg-[var(--surface)] px-2.5 py-1.5 text-[11px] font-semibold text-[var(--ink)] hover:border-[var(--orange)] hover:text-[var(--orange)] transition-colors"
                          >
                            <Phone className="h-3 w-3" aria-hidden="true" />
                            {order.local_dispatch.support_phone}
                          </a>
                        </div>
                      )}

                      <p className={`${styles.caption} mt-3`}>
                        {order.fulfilment_tracking.handover_verified
                          ? 'Handover verified.'
                          : order.fulfilment_tracking.carrier_delivery_reported ||
                              order.local_dispatch?.rider_status === 'delivered'
                            ? 'Courier marked delivered. Confirm received items or report a problem below; payment has not been released by this update.'
                            : 'Delivery or collection has not been verified. Packing and dispatch do not confirm receipt or release payment.'}
                      </p>
                    </section>
                  )}
                  {(() => {
                    const allItemsReceived = Boolean(
                      (order.receipt_confirmation?.handover_verified ||
                        order.receipt_confirmation?.carrier_delivery_reported) &&
                      order.receipt_confirmation.items.length > 0 &&
                      order.receipt_confirmation.items.every((item) =>
                        fullyConfirmedQuantity(item.confirmed_quantity, item.quantity)
                      )
                    );
                    const canCancel = Boolean(
                      !allItemsReceived && order.fulfilment_tracking?.cancellation_summary
                    );
                    const canReport = Boolean(
                      order.disputes &&
                      (!allItemsReceived ||
                        order.disputes.can_open ||
                        order.disputes.cases.length > 0)
                    );
                    return (
                      <>
                        {!allItemsReceived && order.fulfilment_tracking && (
                          <BuyerLifecycle
                            orderId={order.id}
                            tracking={order.fulfilment_tracking}
                            disabled={detail.isFetching}
                            onRefresh={async () => {
                              await cache.invalidateQueries({
                                queryKey: ['checkout-order', user?.id, orderId],
                              });
                              await cache.invalidateQueries({
                                queryKey: ['checkout-orders', user?.id],
                              });
                            }}
                          />
                        )}
                        {(canCancel || canReport) && (
                          <section
                            className={`${styles.card} flex flex-wrap items-center justify-between gap-3`}
                            aria-label="Order actions"
                          >
                            <div>
                              <h2 className="text-sm font-semibold">Need help with this order?</h2>
                              <p className="text-xs text-[var(--muted)]">
                                {allItemsReceived
                                  ? order.disputes?.change_of_mind?.available &&
                                    order.disputes.change_of_mind.due_at
                                    ? `You can report an issue or return eligible items until ${new Date(
                                        order.disputes.change_of_mind.due_at
                                      ).toLocaleDateString()}.`
                                    : 'Report an issue with your received items.'
                                  : 'Cancel an eligible order or report an issue with your items.'}
                              </p>
                            </div>
                            <div className="flex flex-wrap gap-2">
                              {canCancel && (
                                <button
                                  type="button"
                                  className={`${styles.button} ${styles.secondary}`}
                                  onClick={() => setActiveModal('cancel')}
                                >
                                  Cancel order
                                </button>
                              )}
                              {canReport && (
                                <button
                                  type="button"
                                  className={`${styles.button} ${styles.secondary}`}
                                  onClick={() => setActiveModal('dispute')}
                                >
                                  Report an issue
                                </button>
                              )}
                            </div>
                          </section>
                        )}
                      </>
                    );
                  })()}
                  {order.recovery_required && (
                    <section className={styles.notice} aria-label="Order status">
                      <p>{order.message} A payment requires review. Do not pay again.</p>
                    </section>
                  )}
                  <div className="pt-1">
                    <button
                      type="button"
                      className={`${styles.button} ${styles.secondary} inline-flex w-full items-center justify-between`}
                      aria-expanded={showMoreDetails}
                      onClick={() => setShowMoreDetails((prev) => !prev)}
                    >
                      <span>More order details &amp; policy</span>
                      {showMoreDetails ? (
                        <ChevronUp className="h-4 w-4" aria-hidden="true" />
                      ) : (
                        <ChevronDown className="h-4 w-4" aria-hidden="true" />
                      )}
                    </button>
                  </div>
                  {showMoreDetails && (
                    <div className="space-y-4">
                      {order.snapshot.store_credit && (
                        <div className={styles.notice}>
                          <p>Goods value: {money(order.snapshot.goods_subtotal_minor!)}</p>
                          <p>
                            Same-store credit selected:{' '}
                            {money(order.snapshot.store_credit.amount_minor)}. Used only on
                            confirmed payment; released after a confirmed failure or cancellation.
                          </p>
                          <p>
                            Cash items and fulfilment:{' '}
                            {money(order.snapshot.known_total_minor ?? 0)}. A later refund restores
                            the used credit separately from its confirmed cash refund.
                          </p>
                        </div>
                      )}
                      <ReturnPolicySummary policy={order.snapshot.return_policy} />
                      {order.status === 'paid' && (
                        <RefundCenter orderId={order.id} principal={user?.id} merchant={false} />
                      )}
                      {order.fulfilment_tracking?.cancellation_summary?.requests.some(
                        (request) => request.state === 'deal_accepted'
                      ) && (
                        <p className={styles.notice}>
                          Original payment totals remain in the order summary. Accepted revised
                          prices and refunds due are listed separately above.
                        </p>
                      )}
                      {!order.recovery_required && (
                        <section
                          className={styles.notice}
                          aria-label={
                            ['unpaid', 'cancelled', 'expired'].includes(order.status)
                              ? 'Unpaid order status'
                              : 'Order status'
                          }
                        >
                          <p>
                            {order.message}{' '}
                            {order.status === 'unpaid' &&
                              (order.reservations.some((hold) => hold.stock_secured)
                                ? 'Only the selections marked as reserved below have a temporary hold.'
                                : 'Stock is not reserved and may change before payment.')}
                          </p>
                        </section>
                      )}
                      {order.reservations.length > 0 && (
                        <section className={styles.card} aria-label="Item reservations">
                          <h2 className="font-bold text-xl">Item reservations</h2>
                          {order.reservations.map((hold, index) => (
                            <p key={index}>
                              {hold.product_name} · {hold.quantity} {hold.unit_name}:{' '}
                              {hold.state === 'consumed' ? (
                                'Allocated after confirmed payment.'
                              ) : (
                                <>
                                  {hold.stock_secured
                                    ? 'Reserved until '
                                    : 'Reservation no longer active. Original deadline: '}
                                  {new Date(hold.expires_at).toLocaleString()}
                                </>
                              )}
                            </p>
                          ))}
                          <p className={styles.caption}>
                            Reservation expiry and agreed-price expiry are separate. No reservation
                            is extended by refreshing this page.
                          </p>
                        </section>
                      )}
                    </div>
                  )}
                  {activeModal && (
                    <Modal
                      label={activeModal === 'cancel' ? 'Cancel order' : 'Report an issue'}
                      onDismiss={() => setActiveModal(null)}
                      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
                    >
                      <div
                        className="relative max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-6 text-[var(--ink)] shadow-2xl"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="mb-4 flex items-center justify-between gap-4">
                          <h2 className="text-lg font-bold">
                            {activeModal === 'cancel' ? 'Cancel order' : 'Report an issue'}
                          </h2>
                          <button
                            type="button"
                            className="rounded-lg border border-[var(--line)] p-1.5 text-[var(--muted)] hover:text-[var(--ink)]"
                            aria-label="Close modal"
                            onClick={() => setActiveModal(null)}
                          >
                            <X className="h-4 w-4" aria-hidden="true" />
                          </button>
                        </div>
                        {activeModal === 'cancel' &&
                          order.fulfilment_tracking?.cancellation_summary && (
                            <PaidCancellation
                              key={order.id}
                              orderId={order.id}
                              principalKey={user?.id}
                              data={order.fulfilment_tracking.cancellation_summary}
                              disabled={detail.isFetching}
                              onRefresh={async () => {
                                await cache.invalidateQueries({
                                  queryKey: ['checkout-order', user?.id, orderId],
                                });
                                await cache.invalidateQueries({
                                  queryKey: ['checkout-orders', user?.id],
                                });
                              }}
                            />
                          )}
                        {activeModal === 'dispute' && order.disputes && (
                          <ItemDisputes
                            key={`${user?.id}:${order.id}`}
                            orderId={order.id}
                            data={order.disputes}
                            merchant={false}
                            principalKey={user?.id}
                            disabled={detail.isFetching}
                            onRefresh={async () => {
                              await cache.invalidateQueries({
                                queryKey: ['checkout-order', user?.id, orderId],
                              });
                              await cache.invalidateQueries({
                                queryKey: ['checkout-orders', user?.id],
                              });
                            }}
                          />
                        )}
                      </div>
                    </Modal>
                  )}
                </div>
                <aside
                  className={`${styles.card} ${styles.orderAside} space-y-4`}
                  aria-label="Order summary"
                >
                  <div>
                    <span className={styles.eyebrow}>Your order summary</span>
                    <h2 className="mt-2 text-xl font-bold">{order.snapshot.store_name}</h2>
                  </div>

                  <div className="space-y-2 border-b border-[var(--line)] pb-4 text-sm">
                    {order.snapshot.promotion && (
                      <p className={styles.caption}>
                        {order.snapshot.promotion.title}: −
                        {money(order.snapshot.promotion.discount_minor)}
                      </p>
                    )}
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[var(--muted)]">Goods subtotal</span>
                      <strong>{money(order.snapshot.merchandise_subtotal_minor)}</strong>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[var(--muted)]">Delivery or pickup</span>
                      <span>
                        {order.snapshot.fulfilment_fee_minor === null
                          ? 'Needs confirmation'
                          : money(order.snapshot.fulfilment_fee_minor)}
                      </span>
                    </div>
                    {order.snapshot.known_total_minor !== null && (
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[var(--muted)]">
                          {order.snapshot.fulfilment.method === 'delivery'
                            ? 'Items and delivery'
                            : 'Items and pickup'}
                        </span>
                        <strong>{money(order.snapshot.known_total_minor)}</strong>
                      </div>
                    )}
                    {order.payment_total_minor !== null && (
                      <div className="flex items-center justify-between gap-2 pt-1 text-base">
                        <span className="font-semibold">Payment total</span>
                        <strong>{money(order.payment_total_minor)}</strong>
                      </div>
                    )}
                    {order.buyer_taxes_minor !== null && order.buyer_taxes_minor > 0 && (
                      <p className={styles.caption}>
                        Additional buyer taxes: {money(order.buyer_taxes_minor)}
                      </p>
                    )}
                    {(order.payment_status !== 'unavailable' || order.recovery_required) && (
                      <p className={styles.caption}>
                        {order.payment_status === 'confirmed'
                          ? 'Payment confirmed.'
                          : order.payment_status === 'refunded'
                            ? 'Refund confirmed.'
                            : order.recovery_required ||
                                ['unknown', 'review', 'refund_required'].includes(
                                  order.payment_status
                                )
                              ? 'This payment needs review. Do not pay again.'
                              : 'Complete payment below or refresh status if you already paid.'}
                      </p>
                    )}
                  </div>

                  <PaylukCheckout
                    key={order.id}
                    orderId={order.id}
                    status={order.status}
                    expiresAt={order.payment_expires_at ?? order.expires_at}
                    defaultPhone={order.snapshot.fulfilment.address?.phone}
                  />
                  {['unpaid', 'payment_pending', 'expired'].includes(order.status) &&
                    new Date(order.payment_expires_at ?? order.expires_at).getTime() <= clock && (
                      <button
                        type="button"
                        className={`${styles.button} w-full`}
                        disabled={reorder.isPending}
                        onClick={() => reorder.mutate()}
                      >
                        {reorder.isPending ? 'Adding to cart…' : 'Add items back to cart'}
                      </button>
                    )}
                  {reorder.isError && (
                    <InlineAlert as="p" role="alert" className={styles.caption}>
                      {errorMessage(
                        reorder.error,
                        'Could not add items back to cart. Open the product page to add them manually.'
                      )}
                    </InlineAlert>
                  )}
                  {['unpaid', 'payment_pending', 'expired'].includes(order.status) && (
                    <div className="border-t border-[var(--line)] pt-3">
                      <p className={styles.caption}>
                        {new Date(order.payment_expires_at ?? order.expires_at).getTime() <= clock
                          ? `Payment window expired: ${new Date(order.payment_expires_at ?? order.expires_at).toLocaleString()}`
                          : `Payment deadline: ${new Date(order.payment_expires_at ?? order.expires_at).toLocaleString()}`}
                      </p>
                    </div>
                  )}
                  {order.status === 'unpaid' && (
                    <section className={styles.check} aria-label="Order availability">
                      <h3 className="font-semibold">Check current availability</h3>
                      <p>
                        Recheck the saved selections without changing your cart. This does not
                        reserve stock or authorize payment.
                      </p>
                      <button
                        type="button"
                        className={styles.button}
                        disabled={validation.isPending}
                        onClick={() => validation.mutate()}
                      >
                        {validation.isPending ? 'Checking…' : 'Check order availability'}
                      </button>
                      {validation.isError && (
                        <InlineAlert as="p" role="alert">
                          {errorMessage(
                            validation.error,
                            'Availability could not be checked. Please try again.'
                          )}
                        </InlineAlert>
                      )}
                      {validation.data && !validation.isError && !validation.isPending && (
                        <p role="status">{validation.data.message}</p>
                      )}
                    </section>
                  )}
                  {(order.status === 'unpaid' ||
                    (order.status === 'payment_pending' &&
                      new Date(order.payment_expires_at ?? order.expires_at).getTime() <=
                        clock)) && (
                    <section className={styles.check}>
                      <label>
                        <input
                          type="checkbox"
                          checked={confirm}
                          onChange={(e) => setConfirm(e.target.checked)}
                        />{' '}
                        {order.status === 'payment_pending'
                          ? 'Cancel this expired order'
                          : 'Cancel this unpaid order'}
                      </label>
                      <button
                        className={styles.button}
                        disabled={!confirm || cancel.isPending}
                        onClick={() => cancel.mutate()}
                      >
                        {cancel.isPending ? 'Cancelling…' : 'Confirm cancellation'}
                      </button>
                      {cancel.isError && (
                        <InlineAlert as="p" role="alert">
                          {errorMessage(
                            cancel.error,
                            'Cancellation could not be confirmed. Reload before trying again.'
                          )}
                        </InlineAlert>
                      )}
                    </section>
                  )}
                  {order.retention_expires_at && (
                    <p className={styles.caption}>
                      These unpaid checkout details may be removed after{' '}
                      {new Date(order.retention_expires_at).toLocaleDateString()}.
                    </p>
                  )}
                  <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-[var(--line)] pt-3">
                    {(order.fulfilment_tracking?.handover_verified ||
                      order.fulfilment_tracking?.carrier_delivery_reported) && (
                      <Link
                        className={styles.link}
                        href={`/orders/${encodeURIComponent(order.reference || order.id)}/review`}
                      >
                        Review your purchase
                      </Link>
                    )}
                    <Link className={styles.link} href="/cart">
                      Back to your cart
                    </Link>
                  </div>
                </aside>
              </div>
            )}
          </>
        )}
      </main>
    </CheckoutShell>
  );
}
