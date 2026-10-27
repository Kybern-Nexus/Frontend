'use client';
import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { isAxiosError } from 'axios';
import api from '@/config/axiosConfig';
import { useAuth } from '@/hooks/useAuth';
import { money } from '@/lib/fulfilment';
import CheckoutShell from './checkout-shell';
import styles from './checkout.module.css';
import orders from './orders.module.css';
import formStyles from './merchant-orders.module.css';
import {
  MerchantLifecycle,
  fulfilmentEventLabel,
  type FulfilmentTracking,
} from './fulfilment-lifecycle';

type Record = {
  id: string;
  reference: string;
  store_name: string;
  buyer_name: string;
  known_total_minor: number;
  items: {
    product_name: string;
    variant_name: string;
    quantity: string;
    unit_name: string;
    total_minor: number;
  }[];
  fulfilment: {
    method: 'pickup' | 'delivery';
    address?: {
      recipient: string;
      phone: string;
      line: string;
      city: string;
      state: string;
    } | null;
    terms: { address?: string };
  };
  tracking: FulfilmentTracking;
};
const path = '/api/v1/commerce/fulfilments/merchant';
const stage = (item: Record) =>
  item.tracking.cancellation_requested
    ? 'Cancellation requested'
    : item.tracking.handover_verified
      ? 'Handover verified'
      : item.tracking.pickup_ready_at
        ? item.tracking.pickup_ready_notified
          ? 'Ready for collection'
          : 'Ready · notice pending'
        : item.tracking.state === 'preparing'
          ? 'Preparing'
          : item.tracking.state === 'dispatched'
            ? 'Dispatch recorded'
            : item.fulfilment.method === 'delivery'
              ? 'Ready for dispatch'
              : 'Packed';
function message(error: unknown) {
  return isAxiosError(error) && typeof error.response?.data?.detail === 'string'
    ? error.response.data.detail
    : 'The result could not be confirmed. Refresh this order before retrying.';
}

function Action({ item, onSaved }: { item: Record; onSaved: (item: Record) => void }) {
  const [clientId] = useState(() => crypto.randomUUID());
  const packing = item.tracking.actions.includes('pack');
  const dispatch = item.tracking.actions.includes('dispatch');
  const action = useMutation({
    mutationFn: async (body: object) =>
      (await api.post<Record>(`${path}/${item.id}/${packing ? 'pack' : 'dispatch'}`, body)).data,
    onSuccess: onSaved,
  });
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    action.mutate({
      client_id: clientId,
      expected_revision: item.tracking.revision,
      ...(packing
        ? { selection_checked: fields.has('selection'), packed: fields.has('packing') }
        : {
            handed_to_carrier: fields.has('handed'),
            carrier: String(fields.get('carrier') || ''),
            tracking_reference: String(fields.get('tracking') || ''),
          }),
    });
  }
  if (!packing && !dispatch)
    return (
      <p>
        {item.tracking.cancellation_requested
          ? 'Cancellation and refund handling have been requested. Fulfilment is paused.'
          : item.tracking.handover_verified
            ? 'Physical handover has been verified.'
            : item.tracking.pickup_ready_at
              ? 'Readiness is recorded. Review collection and handover below.'
              : item.tracking.deadline_missed
                ? 'The promised deadline has passed. A new date needs the buyer’s agreement.'
                : item.tracking.payment_blocked
                  ? 'A payment issue needs review before fulfilment can continue.'
                  : item.fulfilment.method === 'pickup'
                    ? 'Packing is recorded. The collection clock has not started.'
                    : 'Dispatch is recorded. Buyer handover and receipt confirmation are separate events.'}
      </p>
    );
  return (
    <form
      onSubmit={submit}
      className={formStyles.form}
      aria-label={packing ? 'Check and pack this order' : 'Record carrier handover'}
    >
      <h2 className="font-bold text-xl">{packing ? 'Prepare the right items' : 'Ready to send'}</h2>
      <p>
        {packing
          ? 'Check the selection and quantity against the order before packing.'
          : 'Record dispatch only after the parcel has been handed to the delivery provider.'}
      </p>
      {packing ? (
        <>
          <label className={formStyles.ack}>
            <input type="checkbox" name="selection" required disabled={action.isPending} />I checked
            the ordered products and quantities.
          </label>
          <label className={formStyles.ack}>
            <input type="checkbox" name="packing" required disabled={action.isPending} />
            The goods are packed and ready.
          </label>
        </>
      ) : (
        <>
          <label>
            Carrier (optional)
            <input name="carrier" maxLength={100} disabled={action.isPending} />
          </label>
          <label>
            Tracking reference (optional)
            <input name="tracking" maxLength={100} disabled={action.isPending} />
          </label>
          <label className={formStyles.ack}>
            <input type="checkbox" name="handed" required disabled={action.isPending} />I handed the
            parcel to the delivery provider.
          </label>
        </>
      )}
      {action.isError && <p role="alert">{message(action.error)}</p>}
      <button className={styles.button} disabled={action.isPending}>
        {action.isPending ? 'Confirming…' : packing ? 'Mark items packed' : 'Record dispatch'}
      </button>
    </form>
  );
}

export default function MerchantOrders({ orderId }: { orderId?: string }) {
  const { user, isInitializing } = useAuth();
  const cache = useQueryClient();
  const [page, setPage] = useState(1);
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [saved, setSaved] = useState('');
  const enabled = Boolean(user && user.role === 'MERCHANT' && !isInitializing);
  const listing = useQuery({
    queryKey: ['merchant-orders', user?.id, page, filter, query],
    enabled: enabled && !orderId,
    retry: false,
    gcTime: 0,
    queryFn: async () =>
      (
        await api.get<{ items: Record[]; total: number; page_size: number }>(path, {
          params: { page, state: filter, q: query },
        })
      ).data,
  });
  const detail = useQuery({
    queryKey: ['merchant-order', user?.id, orderId],
    enabled: enabled && Boolean(orderId),
    retry: false,
    gcTime: 0,
    refetchInterval: 30000,
    queryFn: async () => (await api.get<Record>(`${path}/${orderId}`)).data,
  });
  const item = detail.data;
  return (
    <CheckoutShell>
      <main className={styles.main}>
        <div className={styles.top}>
          <div>
            <span className={styles.eyebrow}>Store fulfilment</span>
            <h1>{orderId ? 'Prepare this order' : 'Your store orders'}</h1>
            <p>Keep the right goods moving, with a clear record of every step.</p>
          </div>
          <Link className={styles.link} href={orderId ? '/seller/orders' : '/seller'}>
            {orderId ? 'Back to order queue' : 'Merchant dashboard'} →
          </Link>
        </div>
        {isInitializing ? (
          <p role="status">Checking your session…</p>
        ) : !enabled ? (
          <p>
            Please <Link href="/login">sign in as a merchant</Link> to view store orders.
          </p>
        ) : (
          <>
            {(orderId ? detail : listing).isPending && <p role="status">Loading your orders…</p>}
            {(orderId ? detail : listing).isError && (
              <p role="alert">
                {message((orderId ? detail : listing).error)}{' '}
                <button onClick={() => void (orderId ? detail.refetch() : listing.refetch())}>
                  Try again
                </button>
              </p>
            )}
            {!orderId && (
              <>
                <form
                  className={formStyles.search}
                  role="search"
                  onSubmit={(event) => {
                    event.preventDefault();
                    setQuery(search);
                    setPage(1);
                  }}
                >
                  <label>
                    Find an order
                    <input
                      type="search"
                      maxLength={100}
                      value={search}
                      onChange={(event) => setSearch(event.target.value)}
                      placeholder="Order number or product"
                    />
                  </label>
                  <label>
                    Stage
                    <select
                      value={filter}
                      onChange={(event) => {
                        setFilter(event.target.value);
                        setPage(1);
                      }}
                    >
                      <option value="all">All stages</option>
                      <option value="preparing">Preparing</option>
                      <option value="packed">Packed</option>
                      <option value="dispatched">Dispatch recorded</option>
                    </select>
                  </label>
                  <button className={`${styles.button} ${styles.secondary}`}>Search orders</button>
                </form>
                {listing.data && !listing.isError && (
                  <>
                    <div className={styles.stack}>
                      {listing.data.items.length === 0 ? (
                        <section className={styles.card}>
                          <h2 className="font-bold text-xl">No orders here yet</h2>
                          <p>
                            Confirmed paid orders with allocated items appear here. Try another
                            search if you expected an order.
                          </p>
                        </section>
                      ) : (
                        listing.data.items.map((row) => (
                          <article key={row.id} className={styles.card}>
                            <div className={styles.storeHead}>
                              <div>
                                <h2 className="font-bold text-xl">
                                  <Link href={`/seller/orders/${row.id}`}>{row.reference}</Link>
                                </h2>
                                <p>
                                  {row.buyer_name} ·{' '}
                                  {row.fulfilment.method === 'pickup'
                                    ? 'Store pickup'
                                    : 'Merchant delivery'}
                                </p>
                              </div>
                              <span className={styles.pill}>{stage(row)}</span>
                            </div>
                            <p>
                              {row.items
                                .map(
                                  (line) =>
                                    `${line.product_name} · ${line.quantity} ${line.unit_name}`
                                )
                                .join(', ')}
                            </p>
                            <Link className={styles.link} href={`/seller/orders/${row.id}`}>
                              Prepare order {row.reference} →
                            </Link>
                          </article>
                        ))
                      )}
                    </div>
                    <nav className={orders.pagination} aria-label="Order pages">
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
              </>
            )}
            {orderId && item && !detail.isError && (
              <div className={styles.columns}>
                <div className={styles.stack}>
                  <section className={styles.card}>
                    <div className={styles.storeHead}>
                      <div>
                        <span className={styles.eyebrow}>{item.store_name}</span>
                        <h2 className="font-bold text-xl">{item.reference}</h2>
                        <p>{item.buyer_name}</p>
                      </div>
                      <span className={styles.pill}>{stage(item)}</span>
                    </div>
                    <div className={orders.preview}>
                      {item.items.map((line, index) => (
                        <div className={orders.item} key={index}>
                          <div>
                            <h3 className="font-semibold">{line.product_name}</h3>
                            <p>
                              {line.variant_name} · {line.quantity} {line.unit_name}
                            </p>
                          </div>
                          <strong>{money(line.total_minor)}</strong>
                        </div>
                      ))}
                    </div>
                    <p className={styles.notice}>
                      Preparing or dispatching goods does not confirm buyer receipt or release
                      payment.
                    </p>
                  </section>
                  <section className={styles.card}>
                    {saved && <p role="status">{saved}</p>}
                    <Action
                      key={`${item.id}:${item.tracking.revision}`}
                      item={item}
                      onSaved={(next) => {
                        cache.setQueryData(['merchant-order', user?.id, orderId], next);
                        void cache.invalidateQueries({ queryKey: ['merchant-orders'] });
                        setSaved('Fulfilment activity recorded.');
                      }}
                    />
                  </section>
                  <MerchantLifecycle
                    orderId={item.id}
                    tracking={item.tracking}
                    disabled={detail.isFetching}
                    onRefresh={async () => {
                      await cache.invalidateQueries({
                        queryKey: ['merchant-order', user?.id, orderId],
                      });
                      await cache.invalidateQueries({ queryKey: ['merchant-orders'] });
                    }}
                  />
                  <section className={styles.card} aria-label="Store order timeline">
                    <h2 className="font-bold text-xl">Order activity</h2>
                    <ol className={orders.timeline}>
                      {item.tracking.timeline.map((event, index) => (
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
                  </section>
                </div>
                <aside
                  className={`${styles.card} ${formStyles.summary}`}
                  aria-label="Fulfilment summary"
                >
                  <h2 className="font-bold text-xl">Order summary</h2>
                  <p>
                    Goods and fulfilment: <strong>{money(item.known_total_minor)}</strong>
                  </p>
                  <p>
                    {item.fulfilment.method === 'pickup' ? 'Prepare pickup by' : 'Dispatch by'}
                    <br />
                    <time dateTime={item.tracking.action_due_at}>
                      {new Date(item.tracking.action_due_at).toLocaleString()}
                    </time>
                  </p>
                  {item.fulfilment.address ? (
                    <address>
                      {item.fulfilment.address.recipient}
                      <br />
                      {item.fulfilment.address.phone}
                      <br />
                      {item.fulfilment.address.line}
                      <br />
                      {item.fulfilment.address.city}, {item.fulfilment.address.state}
                    </address>
                  ) : (
                    <p>{item.fulfilment.terms.address}</p>
                  )}
                  <Link className={styles.link} href="/inventory">
                    View inventory →
                  </Link>
                  <Link className={styles.link} href="/messages">
                    Store conversations →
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
