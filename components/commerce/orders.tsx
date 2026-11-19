'use client';
import { FormEvent, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowRight, Package } from 'lucide-react';
import { BoxIcon } from '@/components/icon/FeedIcons';
import axios from 'axios';
import api from '@/config/axiosConfig';
import { useAuth } from '@/hooks/useAuth';
import { money } from '@/lib/fulfilment';
import { publicImagePath, publicImageLoader } from '@/components/media/product-image';
import CheckoutShell from './checkout-shell';
import styles from './checkout.module.css';
import orderStyles from './orders.module.css';
import ReceiptConfirmation, { type ReceiptConfirmationData } from './receipt-confirmation';
import PaidCancellation from './paid-cancellation';
import ItemDisputes, { type DisputeSummary } from './item-disputes';
import RefundCenter from './refund-center';
import PaylukTestCheckout from './payluk-test-checkout';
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
    order.fulfilment_tracking?.handover_verified === true &&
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
      terms?: { address?: string };
    };
    items: {
      key: string;
      product_id: string;
      product_name: string;
      variant_name: string;
      quantity: string;
      unit_name: string;
      total_minor: number;
      product_image?: string | null;
      product_image_url?: string | null;
    }[];
  };
};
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
    <div className={orderStyles.preview}>
      {order.snapshot.items.map((item) => {
        const rawImg = item.product_image_url ?? item.product_image;
        const img = rawImg ? publicImagePath(rawImg) : null;
        return (
          <div className={orderStyles.item} key={item.key}>
            <span className={orderStyles.image}>
              {img ? (
                <Image
                  src={img}
                  alt={item.product_name}
                  width={56}
                  height={64}
                  className={orderStyles.thumbnail}
                  loader={publicImageLoader}
                />
              ) : (
                <Package aria-hidden="true" />
              )}
            </span>
            <div>
              <Link href={`/product/${item.product_id}`} className="font-bold">
                {item.product_name}
              </Link>
              <p className={styles.caption}>
                {item.variant_name} · {item.quantity} {item.unit_name}
              </p>
            </div>
            <strong className={orderStyles.amount}>{money(item.total_minor)}</strong>
          </div>
        );
      })}
    </div>
  );
}
export default function Orders({ orderId }: { orderId?: string }) {
  const { user, isInitializing } = useAuth();
  const [page, setPage] = useState(1);
  const [selectedFilter, setSelectedFilter] = useState<BuyerOrderBucket>('All');
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [confirm, setConfirm] = useState(false);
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
    gcTime: 0,
  });
  const detail = useQuery({
    queryKey: ['checkout-order', user?.id, orderId],
    enabled: Boolean(user) && !isInitializing && Boolean(orderId),
    queryFn: async () => (await api.get<Order>(`${path}/${orderId}`)).data,
    retry: false,
    gcTime: 0,
    refetchInterval: 30000,
  });
  const validation = useMutation({
    mutationFn: async () =>
      (await api.post<{ status: string; message: string }>(`${path}/${orderId}/validate`)).data,
  });
  const cancel = useMutation({
    mutationFn: async () => (await api.post<Order>(`${path}/${orderId}/cancel`)).data,
    onSuccess: async () => {
      setConfirm(false);
      await cache.invalidateQueries({ queryKey: ['checkout-order', user?.id, orderId] });
      await cache.invalidateQueries({ queryKey: ['checkout-orders', user?.id] });
    },
  });
  const active = orderId ? detail : listing;
  const order = detail.data;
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
          <p role="status">Loading your session…</p>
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
            {active.isPending && <p role="status">Loading your orders…</p>}
            {active.isError && (
              <p role="alert" className={styles.notice}>
                Your {orderId ? 'order' : 'orders'} could not be loaded. Reload to try again.
              </p>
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
                            <h3 className={orderStyles.orderRef}>{item.reference}</h3>
                            <p className={orderStyles.orderDate}>
                              {formatOrderPlacedDate(item.created_at)}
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
                            href={`/orders/${item.id}`}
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
              <div className={styles.columns}>
                <div className={styles.stack}>
                  <section className={styles.card}>
                    <div className={styles.storeHead}>
                      <div>
                        <p className={styles.caption}>{order.snapshot.store_name}</p>
                        <h2 className="font-bold">{order.reference}</h2>
                      </div>
                      <span className={styles.pill}>{names[order.status]}</span>
                    </div>
                    <Selections order={order} />
                  </section>
                  <section className={styles.card} aria-label="Order fulfilment">
                    <h2 className="font-bold text-xl">
                      {order.snapshot.fulfilment.method === 'pickup'
                        ? 'Store pickup'
                        : 'Seller delivery'}
                    </h2>
                    {order.snapshot.fulfilment.terms?.address && (
                      <p>{order.snapshot.fulfilment.terms.address}</p>
                    )}
                    {order.snapshot.fulfilment.address && (
                      <address className="not-italic">
                        {order.snapshot.fulfilment.address.recipient}
                        <br />
                        {order.snapshot.fulfilment.address.phone}
                        <br />
                        {order.snapshot.fulfilment.address.line}
                        <br />
                        {order.snapshot.fulfilment.address.city},{' '}
                        {order.snapshot.fulfilment.address.state}
                      </address>
                    )}
                    <p className={styles.caption}>
                      The seller can prepare this order only after payment is confirmed.
                    </p>
                  </section>
                  {order.fulfilment_tracking && (
                    <section className={styles.card} aria-label="Fulfilment timeline">
                      <h2 className="font-bold text-xl">Your order’s progress</h2>
                      <p className={styles.caption}>
                        {order.fulfilment_tracking.method === 'pickup'
                          ? 'Preparation promised by'
                          : 'Dispatch promised by'}{' '}
                        <time dateTime={order.fulfilment_tracking.action_due_at}>
                          {new Date(order.fulfilment_tracking.action_due_at).toLocaleString()}
                        </time>
                      </p>
                      {order.fulfilment_tracking.deadline_missed && (
                        <p role="status">
                          The promised time has passed. Review the available deadline or
                          cancellation actions below.
                        </p>
                      )}
                      {order.fulfilment_tracking.payment_blocked && (
                        <p role="alert">
                          A payment issue needs review before fulfilment can continue.
                        </p>
                      )}
                      <ol className={orderStyles.timeline}>
                        {order.fulfilment_tracking.timeline.map((event, index) => (
                          <li key={`${event.kind}:${index}`}>
                            <strong>{fulfilmentEventLabel(event.kind)}</strong>
                            <time dateTime={event.occurred_at}>
                              {new Date(event.occurred_at).toLocaleString()}
                            </time>
                            {event.carrier && <span>Carrier: {event.carrier}</span>}
                            {event.tracking_reference && (
                              <span>Tracking reference: {event.tracking_reference}</span>
                            )}
                          </li>
                        ))}
                      </ol>
                      <p className={styles.caption}>
                        {order.fulfilment_tracking.handover_verified
                          ? 'Handover verified.'
                          : 'Delivery or collection has not been verified. Packing and dispatch do not confirm receipt or release payment.'}
                      </p>
                    </section>
                  )}
                  {order.fulfilment_tracking && (
                    <BuyerLifecycle
                      orderId={order.id}
                      tracking={order.fulfilment_tracking}
                      disabled={detail.isFetching}
                      onRefresh={async () => {
                        await cache.invalidateQueries({
                          queryKey: ['checkout-order', user?.id, orderId],
                        });
                        await cache.invalidateQueries({ queryKey: ['checkout-orders', user?.id] });
                      }}
                    />
                  )}
                  {order.receipt_confirmation && (
                    <ReceiptConfirmation
                      orderId={order.id}
                      data={order.receipt_confirmation}
                      disabled={detail.isFetching}
                      onRefresh={async () => {
                        await cache.invalidateQueries({
                          queryKey: ['checkout-order', user?.id, orderId],
                        });
                        await cache.invalidateQueries({ queryKey: ['checkout-orders', user?.id] });
                      }}
                    />
                  )}
                  {order.fulfilment_tracking?.cancellation_summary && (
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
                        await cache.invalidateQueries({ queryKey: ['checkout-orders', user?.id] });
                      }}
                    />
                  )}
                  {order.snapshot.store_credit && (
                    <div className={styles.notice}>
                      <p>Goods value: {money(order.snapshot.goods_subtotal_minor!)}</p>
                      <p>
                        Same-store credit selected:{' '}
                        {money(order.snapshot.store_credit.amount_minor)}. Used only on confirmed
                        payment; released after a confirmed failure or cancellation.
                      </p>
                      <p>
                        Cash items and fulfilment: {money(order.snapshot.known_total_minor ?? 0)}. A
                        later refund restores the used credit separately from its confirmed cash
                        refund.
                      </p>
                    </div>
                  )}
                  <ReturnPolicySummary policy={order.snapshot.return_policy} />
                  {order.status === 'paid' && (
                    <RefundCenter orderId={order.id} principal={user?.id} merchant={false} />
                  )}
                  {order.disputes && (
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
                        await cache.invalidateQueries({ queryKey: ['checkout-orders', user?.id] });
                      }}
                    />
                  )}
                  {order.fulfilment_tracking?.cancellation_summary?.requests.some(
                    (request) => request.state === 'deal_accepted'
                  ) && (
                    <p className={styles.notice}>
                      Original payment totals remain in the order summary. Accepted revised prices
                      and refunds due are listed separately above.
                    </p>
                  )}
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
                      {order.recovery_required && ' A payment requires review. Do not pay again.'}
                    </p>
                  </section>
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
                        Reservation expiry and agreed-price expiry are separate. No reservation is
                        extended by refreshing this page.
                      </p>
                    </section>
                  )}
                </div>
                <aside className={styles.card} aria-label="Order summary">
                  <span className={styles.eyebrow}>Your order summary</span>
                  <h2 className="font-bold text-xl mt-3">{order.snapshot.store_name}</h2>
                  {order.snapshot.promotion && (
                    <p className={styles.caption}>
                      {order.snapshot.promotion.title}: −
                      {money(order.snapshot.promotion.discount_minor)}
                    </p>
                  )}
                  <p className="my-3">
                    Goods subtotal:{' '}
                    <strong>{money(order.snapshot.merchandise_subtotal_minor)}</strong>
                  </p>
                  <p>
                    Delivery or pickup:{' '}
                    {order.snapshot.fulfilment_fee_minor === null
                      ? 'Needs confirmation'
                      : money(order.snapshot.fulfilment_fee_minor)}
                  </p>
                  {order.payment_total_minor !== null && (
                    <p>
                      Payment total: <strong>{money(order.payment_total_minor)}</strong>
                      {order.buyer_taxes_minor !== null && order.buyer_taxes_minor > 0 && (
                        <span className={styles.caption}>
                          {' '}
                          · additional buyer taxes {money(order.buyer_taxes_minor)}
                        </span>
                      )}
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
                  <PaylukTestCheckout key={order.id} orderId={order.id} status={order.status} />
                  {['unpaid', 'payment_pending'].includes(order.status) && (
                    <p className={styles.caption}>
                      Payment deadline: {new Date(order.expires_at).toLocaleString()}
                    </p>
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
                        <p role="alert">
                          {errorMessage(
                            validation.error,
                            'Availability could not be checked. Please try again.'
                          )}
                        </p>
                      )}
                      {validation.data && !validation.isError && !validation.isPending && (
                        <p role="status">{validation.data.message}</p>
                      )}
                    </section>
                  )}
                  {order.fulfilment_tracking?.handover_verified && (
                    <Link className={styles.link} href={`/orders/${order.id}/review`}>
                      Review your purchase
                    </Link>
                  )}
                  <button type="button" className={styles.link} onClick={exportOrder}>
                    Download order details
                  </button>
                  {order.status === 'unpaid' && (
                    <section className={styles.check}>
                      <label>
                        <input
                          type="checkbox"
                          checked={confirm}
                          onChange={(e) => setConfirm(e.target.checked)}
                        />{' '}
                        Cancel this unpaid order
                      </label>
                      <button
                        className={styles.button}
                        disabled={!confirm || cancel.isPending}
                        onClick={() => cancel.mutate()}
                      >
                        {cancel.isPending ? 'Cancelling…' : 'Confirm cancellation'}
                      </button>
                      {cancel.isError && (
                        <p role="alert">
                          {errorMessage(
                            cancel.error,
                            'Cancellation could not be confirmed. Reload before trying again.'
                          )}
                        </p>
                      )}
                    </section>
                  )}
                  <p className={styles.caption}>
                    {order.retention_expires_at ? (
                      <>
                        These unpaid checkout details may be removed after{' '}
                        {new Date(order.retention_expires_at).toLocaleDateString()}. Download a copy
                        if you need it.
                      </>
                    ) : (
                      'Payment audit records are retained for reconciliation. Download your order details if you need a copy.'
                    )}
                  </p>
                  <Link className={styles.link} href="/cart">
                    Back to your cart
                  </Link>
                </aside>
              </div>
            )}
          </>
        )}
      </main>
    </CheckoutShell>
  );
}
