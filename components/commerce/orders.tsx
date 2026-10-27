'use client';
import { FormEvent, useState } from 'react';
import Link from 'next/link';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Package } from 'lucide-react';
import axios from 'axios';
import api from '@/config/axiosConfig';
import { useAuth } from '@/hooks/useAuth';
import { money } from '@/lib/fulfilment';
import CheckoutShell from './checkout-shell';
import styles from './checkout.module.css';
import orderStyles from './orders.module.css';
import {
  BuyerLifecycle,
  fulfilmentEventLabel,
  type FulfilmentTracking,
} from './fulfilment-lifecycle';

type Order = {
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
  created_at: string;
  expires_at: string;
  retention_expires_at: string | null;
  snapshot: {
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
      {order.snapshot.items.map((item) => (
        <div className={orderStyles.item} key={item.key}>
          <span className={orderStyles.image}>
            <Package aria-hidden="true" />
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
      ))}
    </div>
  );
}
export default function Orders({ orderId }: { orderId?: string }) {
  const { user, isInitializing } = useAuth();
  const [page, setPage] = useState(1);
  const [state, setState] = useState('all');
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [confirm, setConfirm] = useState(false);
  const cache = useQueryClient();
  const listing = useQuery({
    queryKey: ['checkout-orders', user?.id, page, state, query],
    enabled: Boolean(user) && !isInitializing && !orderId,
    queryFn: async () =>
      (
        await api.get<{ items: Order[]; total: number; page_size: number }>(path, {
          params: { page, state, q: query },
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
  return (
    <CheckoutShell>
      <main className={styles.main}>
        <div className={styles.top}>
          <div>
            <span className={styles.eyebrow}>From good find to your doorstep</span>
            <h1>{orderId ? 'Your order' : 'Your orders'}</h1>
            <p className={styles.caption}>Keep up with each store, every step of the way.</p>
          </div>
          <Link href={orderId ? '/orders' : '/'} className={styles.link}>
            {orderId ? 'All your orders' : 'Discover more'}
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
                <form role="search" aria-label="Search your orders" onSubmit={find}>
                  <label>
                    Find an order
                    <input
                      type="search"
                      placeholder="Order number, store or product"
                      maxLength={100}
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                    />
                  </label>
                  <button className={styles.button}>Search</button>
                </form>
                <div className={orderStyles.tabs} role="group" aria-label="Filter orders">
                  {[
                    'all',
                    'unpaid',
                    'payment_pending',
                    'paid',
                    'cancelled',
                    'expired',
                    'refund_required',
                    'refunded',
                  ].map((value) => (
                    <button
                      key={value}
                      className={styles.pill}
                      aria-pressed={state === value}
                      onClick={() => {
                        setState(value);
                        setPage(1);
                      }}
                    >
                      {value === 'all' ? 'All' : names[value as keyof typeof names]}
                    </button>
                  ))}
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
                <p className={styles.caption}>{listing.data.total} matching orders</p>
                {listing.data.items.length === 0 ? (
                  <section className={styles.card}>
                    <h2 className="font-bold text-xl">
                      {query || state !== 'all'
                        ? 'No matching orders'
                        : 'Your first good find is still out there'}
                    </h2>
                    <p>Your checkout submissions will appear here.</p>
                    <Link href="/" className={styles.link}>
                      Explore products
                    </Link>
                  </section>
                ) : (
                  <div className={styles.stack}>
                    {listing.data.items.map((item) => (
                      <article className={styles.card} key={item.id}>
                        <div className={styles.storeHead}>
                          <div>
                            <p className={styles.caption}>{item.snapshot.store_name}</p>
                            <h2 className="font-bold">{item.reference}</h2>
                            <p className={styles.caption}>
                              Created {new Date(item.created_at).toLocaleString()}
                            </p>
                          </div>
                          <span className={styles.pill}>{names[item.status]}</span>
                        </div>
                        <Selections order={item} />
                        <div className={orderStyles.footer}>
                          <div>
                            <p className={styles.caption}>
                              {item.snapshot.fulfilment.method === 'pickup'
                                ? 'Store pickup'
                                : 'Seller delivery'}
                            </p>
                            <strong>
                              Goods subtotal: {money(item.snapshot.merchandise_subtotal_minor)}
                            </strong>
                          </div>
                          <Link className={styles.link} href={`/orders/${item.id}`}>
                            View order {item.reference}
                          </Link>
                        </div>
                      </article>
                    ))}
                  </div>
                )}
                <nav className={orderStyles.pagination} aria-label="Order pages">
                  <button disabled={page === 1} onClick={() => setPage(page - 1)}>
                    Previous orders
                  </button>
                  <span>Page {page}</span>
                  <button
                    disabled={page * listing.data.page_size >= listing.data.total}
                    onClick={() => setPage(page + 1)}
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
                      {order.buyer_taxes_minor !== null && (
                        <span className={styles.caption}>
                          {' '}
                          · additional buyer taxes {money(order.buyer_taxes_minor)}
                        </span>
                      )}
                    </p>
                  )}
                  <p className={styles.caption}>
                    {order.payment_status === 'unavailable'
                      ? 'Final payment charges still need confirmation. No payment has been taken.'
                      : order.payment_status === 'confirmed'
                        ? 'Payment confirmed.'
                        : order.payment_status === 'refunded'
                          ? 'Refund confirmed.'
                          : 'This payment needs confirmation or review. Do not pay again.'}
                  </p>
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
