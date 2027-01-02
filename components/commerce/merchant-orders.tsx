'use client';

import { pollingInterval } from '@/lib/query-polling';
import { InlineAlert } from '@/components/ui/inline-alert';
import { PageLoadingSkeleton } from '@/components/ui/loading-skeletons';
import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { isAxiosError } from 'axios';
import { Info, ChevronRight, ArrowLeft } from 'lucide-react';
import api from '@/config/axiosConfig';
import { CancellationStatus } from './paid-cancellation';
import RetentionDealControls from './retention-deal';
import ItemDisputes, { type DisputeSummary } from './item-disputes';
import RefundCenter from './refund-center';
import { useAuth } from '@/hooks/useAuth';
import { money } from '@/lib/fulfilment';
import styles from './checkout.module.css';
import orders from './orders.module.css';
import formStyles from './merchant-orders.module.css';
import queueStyles from './MerchantOrdersQueue.module.css';
import {
  MerchantLifecycle,
  fulfilmentEventLabel,
  type FulfilmentTracking,
} from './fulfilment-lifecycle';
import { CourierMilestonesCard, type CourierParcelTracking } from './courier-milestones';
import LocalDispatchMerchantCard from './local-dispatch-merchant-card';
import { merchantRiderStatusLabel, type LocalDispatchMerchantInfo } from '@/lib/local-dispatch';

type Record = {
  completion?: {
    complete: boolean;
    all_items_refunded: boolean;
    review_required: boolean;
    refund_pending: boolean;
  } | null;
  id: string;
  reference: string;
  store_name: string;
  buyer_name: string;
  known_total_minor: number;
  store_credit?: { amount_minor: number };
  goods_subtotal_minor?: number;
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
  disputes?: DisputeSummary;
  shipping_booking?: {
    parcels?: (CourierParcelTracking & { local_dispatch?: LocalDispatchMerchantInfo | null })[];
    id: string;
    courier_name: string;
    courier_status: string;
    shipment_status?: string | null;
    state: string;
    tracking_reference?: string | null;
    tracking_url?: string | null;
    courier_phone?: string | null;
    courier_email?: string | null;
    checked_at?: string | null;
    wallet_debit_minor: number;
    tracking?: { state: string; last_lookup_at?: string | null };
    local_dispatch?: LocalDispatchMerchantInfo | null;
  } | null;
};
const localDispatchForBooking = (
  booking?: Record['shipping_booking']
): LocalDispatchMerchantInfo | null =>
  booking?.local_dispatch ??
  booking?.parcels?.find((parcel) => parcel.local_dispatch)?.local_dispatch ??
  null;
const path = '/api/v1/commerce/fulfilments/merchant';
const needsAttention = (i: Record) =>
  !i.completion?.complete &&
  (i.tracking.cancellation_requested ||
    i.tracking.cancellation_summary?.dispatch_paused ||
    i.tracking.payment_blocked ||
    Boolean(
      i.completion?.review_required ||
      i.completion?.refund_pending ||
      i.disputes?.has_more ||
      i.disputes?.cases.some((c) => !c.settlement_complete)
    ));
const stage = (item: Record) =>
  item.completion?.complete
    ? item.completion.all_items_refunded
      ? 'Refunded'
      : 'Completed'
    : item.disputes?.cases.some((c) => !c.settlement_complete)
      ? 'Item problem reported'
      : item.tracking.cancellation_requested || item.tracking.cancellation_summary?.dispatch_paused
        ? 'Cancellation requested'
        : item.tracking.handover_verified
          ? 'Handover verified'
          : localDispatchForBooking(item.shipping_booking)?.rider_status === 'delivered'
            ? 'Delivered · awaiting buyer'
            : item.tracking.pickup_ready_at
              ? item.tracking.pickup_ready_notified
                ? 'Ready for collection'
                : 'Ready · notice pending'
              : item.tracking.state === 'preparing'
                ? 'Preparing'
                : item.tracking.state === 'dispatched'
                  ? 'Courier collection recorded'
                  : item.fulfilment.method === 'delivery'
                    ? item.tracking.courier_booking?.state === 'booked'
                      ? 'Awaiting courier collection'
                      : 'Ready to book courier'
                    : 'Packed';
function message(error: unknown) {
  return isAxiosError(error) && typeof error.response?.data?.detail === 'string'
    ? error.response.data.detail
    : 'The result could not be confirmed. Refresh this order before retrying.';
}

function Action({ item, onSaved }: { item: Record; onSaved: (item: Record) => void }) {
  const [clientId] = useState(() => crypto.randomUUID());
  const packing = item.tracking.actions.includes('pack');
  const dispatch =
    item.tracking.actions.includes('dispatch') &&
    item.tracking.courier_booking?.can_record_collection === true;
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
      expected_scope_version: item.tracking.scope_version,
      ...(packing
        ? { selection_checked: fields.has('selection'), packed: fields.has('packing') }
        : {
            handed_to_carrier: fields.has('handed'),
          }),
    });
  }
  if (!packing && !dispatch)
    return (
      <p>
        {item.tracking.dispatch_waiting_for_decision
          ? 'The seller-response decision must finish before dispatch or pickup handover.'
          : item.tracking.cancellation_requested ||
              item.tracking.cancellation_summary?.dispatch_paused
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
                      : item.tracking.state === 'dispatched'
                        ? 'Courier collection is recorded. Buyer handover and receipt confirmation are separate.'
                        : item.tracking.courier_booking?.state === 'review'
                          ? 'Courier booking needs review before collection can be recorded.'
                          : 'Book the courier first, then confirm collection after handing over the parcels.'}
      </p>
    );
  return (
    <form
      key={item.tracking.scope_version}
      onSubmit={submit}
      className={formStyles.form}
      aria-label={packing ? 'Check and pack this order' : 'Record carrier handover'}
    >
      <h2 className="font-bold text-xl">
        {packing ? 'Prepare the right items' : 'Confirm courier collection'}
      </h2>
      <p>
        {packing
          ? 'Check the selection and quantity against the order before packing.'
          : 'Confirm only after all listed parcels have been physically handed to the booked courier. This does not confirm delivery to the buyer.'}
      </p>
      {item.tracking.eligible_items && (
        <ul aria-label="Eligible packing quantities">
          {item.tracking.eligible_items.map((line) => (
            <li key={line.item_id}>
              {line.product_name} · {line.variant_name}: {line.quantity} {line.unit_name} eligible
              to pack (originally {line.original_quantity}).
            </li>
          ))}
        </ul>
      )}
      {item.tracking.packing_scope_changed && (
        <p>The affected quantities changed. Check and confirm the remaining packed items again.</p>
      )}
      {packing ? (
        <>
          <label className={formStyles.ack}>
            <input type="checkbox" name="selection" required disabled={action.isPending} />I checked
            the ordered products, quantities, and cushioned any fragile items.
          </label>
          <label className={formStyles.ack}>
            <input type="checkbox" name="packing" required disabled={action.isPending} />
            The parcel is sealed in waterproof nylon/carton with Order ID #{item.reference} written
            clearly on the package.
          </label>
        </>
      ) : (
        <>
          <label className={formStyles.ack}>
            <input type="checkbox" name="handed" required disabled={action.isPending} />I handed the
            listed parcels to the booked courier.
          </label>
        </>
      )}
      {action.isError && (
        <InlineAlert as="p" role="alert">
          {message(action.error)}
        </InlineAlert>
      )}
      <button className={styles.button} disabled={action.isPending}>
        {action.isPending
          ? 'Confirming…'
          : packing
            ? 'Mark items packed'
            : 'Confirm courier collection'}
      </button>
    </form>
  );
}

function AutoShipButton({ item, onSaved }: { item: Record; onSaved: (item: Record) => void }) {
  const ship = useMutation({
    mutationFn: async () =>
      (
        await api.post<Record>(
          `/api/v1/commerce/fulfilments/merchant/${item.id}/ship`,
          {
            client_id: crypto.randomUUID(),
            expected_revision: item.tracking.revision,
            expected_scope_version: item.tracking.scope_version,
          },
          { timeout: 30000 }
        )
      ).data,
    onSuccess: onSaved,
  });

  return (
    <div className="space-y-2">
      <button
        type="button"
        className={styles.button}
        disabled={ship.isPending}
        onClick={() => ship.mutate()}
      >
        {ship.isPending ? 'Booking MartsPlaza courier…' : 'Book MartsPlaza courier'}
      </button>
      {ship.isError && (
        <InlineAlert as="p" role="alert" className={styles.error}>
          {message(ship.error)}
        </InlineAlert>
      )}
    </div>
  );
}

export default function MerchantOrders({ orderId }: { orderId?: string }) {
  const { user, isInitializing } = useAuth();
  const searchParams = useSearchParams();
  const isPickup = searchParams?.get('type') === 'pickup';
  const isDispute = searchParams?.get('filter') === 'dispute';
  const initialParam = searchParams?.get('filter') || searchParams?.get('state') || 'all';
  const validInitial = ['all', 'preparing', 'packed', 'dispatched', 'dispute'].includes(
    initialParam
  )
    ? initialParam
    : 'all';
  const cache = useQueryClient();
  const [page, setPage] = useState(1);
  const [filter, setFilter] = useState(validInitial);
  const routeKey = searchParams?.toString() || '';
  const [previousRoute, setPreviousRoute] = useState(routeKey);
  if (previousRoute !== routeKey) {
    setPreviousRoute(routeKey);
    setPage(1);
    setFilter(validInitial);
  }

  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [saved, setSaved] = useState('');
  const enabled = Boolean(user && user.role === 'MERCHANT' && !isInitializing);
  const backendState = filter === 'dispute' ? 'all' : filter;
  const listing = useQuery({
    queryKey: ['merchant-orders', user?.id, page, backendState, query, isPickup],
    enabled: enabled && !orderId,
    retry: false,
    staleTime: 15_000,
    queryFn: async () =>
      (
        await api.get<{ items: Record[]; total: number; page_size: number }>(path, {
          params: { page, state: backendState, q: query, method: isPickup ? 'pickup' : 'all' },
        })
      ).data,
  });
  const detail = useQuery({
    queryKey: ['merchant-order', user?.id, orderId],
    enabled: enabled && Boolean(orderId),
    retry: false,
    staleTime: 15_000,
    refetchInterval: pollingInterval(30000),
    queryFn: async () => (await api.get<Record>(`${path}/${orderId}`)).data,
  });
  const item = detail.data;
  return (
    <div>
      {orderId && (
        <div className={styles.top}>
          <div>
            <span className={styles.eyebrow}>Store fulfilment</span>
            <h1>Prepare this order</h1>
            <p>Keep the right goods moving, with a clear record of every step.</p>
          </div>
          <Link className={styles.link} href="/seller/orders">
            Back to order queue →
          </Link>
        </div>
      )}
      {isInitializing ? (
        <PageLoadingSkeleton variant="workspace" label="Checking your session…" />
      ) : !enabled ? (
        <p>
          Please <Link href="/login">sign in as a merchant</Link> to view store orders.
        </p>
      ) : (
        <>
          {(orderId ? detail : listing).isPending && (
            <PageLoadingSkeleton variant="workspace" label="Loading your orders…" />
          )}
          {(orderId ? detail : listing).isError && (
            <InlineAlert as="p" role="alert">
              {message((orderId ? detail : listing).error)}{' '}
              <button onClick={() => void (orderId ? detail.refetch() : listing.refetch())}>
                Try again
              </button>
            </InlineAlert>
          )}
          {!orderId && (
            <>
              {isPickup ? (
                /* Pickup Orders View */
                <div className={queueStyles.container}>
                  <div className={queueStyles.pageTop}>
                    <div>
                      <span className={queueStyles.eyebrow}>A GOOD FIND, READY TO COLLECT</span>
                      <h1 className={queueStyles.title}>Pickup orders</h1>
                      <p className={queueStyles.subheading}>
                        Prepare, notify and confirm physical handover.
                      </p>
                    </div>
                  </div>

                  <section className={queueStyles.card}>
                    <div className={queueStyles.cardHeader}>
                      <h2 className={queueStyles.cardTitle}>Collection queue</h2>
                    </div>

                    <div className={queueStyles.ordersLedger}>
                      {listing.data?.items.filter((i) => i.fulfilment.method === 'pickup')
                        .length ? (
                        listing.data.items
                          .filter((i) => i.fulfilment.method === 'pickup')
                          .map((row) => (
                            <Link
                              key={row.id}
                              href={`/seller/orders/${encodeURIComponent(row.reference || row.id)}`}
                              className={queueStyles.orderRow}
                            >
                              <div className={queueStyles.orderMain}>
                                <span className={queueStyles.orderRef}>{row.reference}</span>
                                <span className={queueStyles.orderSub}>
                                  {row.items[0]?.product_name || 'Store item'}
                                </span>
                              </div>
                              <div className={queueStyles.orderRight}>
                                <span
                                  className={`${queueStyles.orderPill} ${queueStyles.orderPillOrange}`}
                                >
                                  {stage(row)}
                                </span>
                                <ChevronRight className={queueStyles.orderChevron} />
                              </div>
                            </Link>
                          ))
                      ) : (
                        <div className={queueStyles.emptyState}>
                          <p>No pickup orders on this page.</p>
                        </div>
                      )}
                    </div>
                  </section>
                </div>
              ) : isDispute ? (
                /* Order Issues & Returns View */
                <div className={queueStyles.container}>
                  <div className={queueStyles.pageTop}>
                    <div>
                      <span className={queueStyles.eyebrow}>TAKE CARE OF WHAT NEEDS CARE</span>
                      <h1 className={queueStyles.title}>Order issues &amp; returns</h1>
                      <p className={queueStyles.subheading}>
                        Review affected items, respond clearly and track the next step.
                      </p>
                    </div>
                    <Link href="/seller/orders" className={queueStyles.topRightLink}>
                      All orders →
                    </Link>
                  </div>

                  <section className={queueStyles.card}>
                    <div className={queueStyles.cardHeader}>
                      <h2 className={queueStyles.cardTitle}>Orders needing attention</h2>
                    </div>

                    <div className={queueStyles.ordersLedger}>
                      {listing.data?.items.filter((i) => needsAttention(i)).length ? (
                        listing.data.items
                          .filter((i) => needsAttention(i))
                          .map((row) => (
                            <Link
                              key={row.id}
                              href={`/seller/orders/${encodeURIComponent(row.reference || row.id)}`}
                              className={queueStyles.orderRow}
                            >
                              <div className={queueStyles.orderMain}>
                                <span className={queueStyles.orderRef}>{row.reference}</span>
                                <span className={queueStyles.orderSub}>
                                  {row.buyer_name} · {row.items[0]?.product_name || 'Product'}
                                </span>
                              </div>
                              <div className={queueStyles.orderRight}>
                                <span
                                  className={`${queueStyles.orderPill} ${queueStyles.orderPillOrange}`}
                                >
                                  Open
                                </span>
                                <span className={queueStyles.orderAmount}>
                                  {money(row.known_total_minor)}
                                </span>
                              </div>
                            </Link>
                          ))
                      ) : (
                        <div className={queueStyles.emptyState}>
                          <p>No cancellation or payment-review flags on this page.</p>
                        </div>
                      )}
                    </div>
                    <p className={queueStyles.cardFootnote}>
                      These are cancellation and payment-review requests. An item cancellation holds
                      only the affected quantities. Formal item disputes are available on the order.
                      Return execution is not available yet.
                    </p>
                  </section>
                </div>
              ) : (
                /* Default Order Queues View */
                <div className={queueStyles.container}>
                  <div className={queueStyles.pageTop}>
                    <div>
                      <Link href="/seller" className={queueStyles.backLink}>
                        <ArrowLeft className="w-3.5 h-3.5" /> Merchant overview
                      </Link>
                      <h1 className={queueStyles.title}>Order queues</h1>
                    </div>
                  </div>

                  {/* Orders to take care of */}
                  <section className={queueStyles.card}>
                    <div className={queueStyles.cardHeader}>
                      <h2 className={queueStyles.cardTitle}>Orders to take care of</h2>
                      <div className={queueStyles.cardLinks}>
                        <Link href="/seller/orders?type=pickup" className={queueStyles.cardLink}>
                          Pickup orders →
                        </Link>
                        <Link href="/seller/orders" className={queueStyles.cardLink}>
                          View all →
                        </Link>
                      </div>
                    </div>

                    <div className={queueStyles.queuesList}>
                      <Link href="/seller/orders?stage=preparing" className={queueStyles.queueRow}>
                        <span className={queueStyles.queueLabel}>Awaiting fulfilment</span>
                        <div className={queueStyles.queueRight}>
                          <span className={queueStyles.queueCount}>
                            {listing.data?.items.filter((i) => i.tracking.state === 'preparing')
                              .length || 0}
                          </span>
                          <ChevronRight className={queueStyles.queueChevron} />
                        </div>
                      </Link>

                      <Link href="/seller/orders?stage=dispatched" className={queueStyles.queueRow}>
                        <span className={queueStyles.queueLabel}>In progress</span>
                        <div className={queueStyles.queueRight}>
                          <span className={queueStyles.queueCount}>
                            {listing.data?.items.filter(
                              (i) =>
                                i.tracking.state === 'dispatched' ||
                                i.tracking.state === 'packed' ||
                                i.tracking.handover_verified
                            ).length || 0}
                          </span>
                          <ChevronRight className={queueStyles.queueChevron} />
                        </div>
                      </Link>

                      <Link href="/seller/orders?filter=dispute" className={queueStyles.queueRow}>
                        <span className={queueStyles.queueLabel}>Needs attention</span>
                        <div className={queueStyles.queueRight}>
                          <span className={queueStyles.queueCount}>
                            {listing.data?.items.filter((i) => needsAttention(i)).length || 0}
                          </span>
                          <ChevronRight className={queueStyles.queueChevron} />
                        </div>
                      </Link>
                    </div>
                  </section>

                  {/* All orders */}
                  <section className={queueStyles.card}>
                    <div className={queueStyles.cardHeader}>
                      <h2 className={queueStyles.cardTitle}>All orders</h2>
                    </div>

                    <div className={queueStyles.ordersLedger}>
                      {listing.data?.items.length ? (
                        listing.data.items.map((row) => (
                          <Link
                            key={row.id}
                            href={`/seller/orders/${encodeURIComponent(row.reference || row.id)}`}
                            className={queueStyles.orderRow}
                          >
                            <div className={queueStyles.orderMain}>
                              <span className={queueStyles.orderRef}>{row.reference}</span>
                              <span className={queueStyles.orderSub}>
                                {row.buyer_name} · {row.items[0]?.product_name || 'Purchased goods'}
                              </span>
                            </div>
                            <span className={queueStyles.orderPill}>{stage(row)}</span>
                            <div className={queueStyles.orderRight}>
                              <span className={queueStyles.orderAmount}>
                                {money(row.known_total_minor)}
                              </span>
                              <ChevronRight className={queueStyles.orderChevron} />
                            </div>
                          </Link>
                        ))
                      ) : (
                        <div className={queueStyles.emptyState}>
                          <p>No orders received yet.</p>
                        </div>
                      )}
                    </div>
                  </section>
                </div>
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
                  {item.fulfilment.method === 'delivery' &&
                    item.tracking.actions.includes('dispatch') &&
                    item.tracking.courier_booking?.can_book && (
                      <div className="mb-4 rounded-xl border border-[var(--line)] bg-[var(--surface)] p-3 space-y-2">
                        <p className="text-xs font-semibold text-[var(--ink)]">
                          MartsPlaza courier booking
                        </p>
                        <p className="text-xs text-[var(--muted)]">
                          Books the courier selected by MartsPlaza. Confirm collection separately
                          after the parcels are physically handed over.
                        </p>
                        <AutoShipButton
                          item={item}
                          onSaved={(next) => {
                            cache.setQueryData(['merchant-order', user?.id, orderId], next);
                            void cache.invalidateQueries({ queryKey: ['merchant-orders'] });
                            setSaved('Courier booked. Physical collection has not been confirmed.');
                          }}
                        />
                      </div>
                    )}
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
                {(() => {
                  const localDispatch = localDispatchForBooking(item.shipping_booking);
                  return localDispatch ? (
                    <LocalDispatchMerchantCard dispatch={localDispatch} />
                  ) : null;
                })()}
                {item.tracking.cancellation_summary && (
                  <CancellationStatus data={item.tracking.cancellation_summary} />
                )}
                {item.tracking.cancellation_summary?.requests.map((request) => (
                  <RetentionDealControls
                    key={`${user?.id}:${request.id}`}
                    orderId={item.id}
                    request={request}
                    proposal={request.proposal}
                    acceptance={request.acceptance}
                    merchant={true}
                    disabled={detail.isFetching}
                    onRefresh={async () => {
                      await cache.invalidateQueries({
                        queryKey: ['merchant-order', user?.id, orderId],
                      });
                      await cache.invalidateQueries({ queryKey: ['merchant-orders'] });
                    }}
                  />
                ))}
                <RefundCenter orderId={item.id} principal={user?.id} merchant />
                {item.disputes && (
                  <ItemDisputes
                    key={`${user?.id}:${item.id}`}
                    orderId={item.id}
                    data={item.disputes}
                    merchant={true}
                    principalKey={user?.id}
                    disabled={detail.isFetching}
                    onRefresh={async () => {
                      await cache.invalidateQueries({
                        queryKey: ['merchant-order', user?.id, orderId],
                      });
                      await cache.invalidateQueries({ queryKey: ['merchant-orders'] });
                    }}
                  />
                )}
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
                        <strong>{fulfilmentEventLabel(event.kind, event.source)}</strong>
                        <time dateTime={event.occurred_at}>
                          {new Date(event.occurred_at).toLocaleString()}
                        </time>
                        {event.carrier && <span>Carrier: {event.carrier}</span>}
                        {event.tracking_reference && (
                          <span>Tracking reference: {event.tracking_reference}</span>
                        )}
                      </li>
                    ))}
                    {(item.shipping_booking?.parcels?.length
                      ? item.shipping_booking.parcels
                      : item.shipping_booking
                        ? [item.shipping_booking]
                        : []
                    )
                      .filter(
                        (parcel) =>
                          !('local_dispatch' in parcel && parcel.local_dispatch) &&
                          !item.shipping_booking?.local_dispatch
                      )
                      .map((parcel) => (
                        <li key={`courier:${parcel.id}`}>
                          <strong>{parcel.courier_status || 'Courier tracking active'}</strong>
                          {parcel.checked_at && (
                            <time dateTime={parcel.checked_at}>
                              {new Date(parcel.checked_at).toLocaleString()}
                            </time>
                          )}
                          {parcel.courier_name && <span>Carrier: {parcel.courier_name}</span>}
                          {parcel.tracking_reference && (
                            <span>Tracking reference: {parcel.tracking_reference}</span>
                          )}
                        </li>
                      ))}
                  </ol>
                  {(() => {
                    if (!item.shipping_booking || item.shipping_booking.local_dispatch) return null;
                    const courierParcels = (
                      item.shipping_booking.parcels?.length
                        ? item.shipping_booking.parcels
                        : [item.shipping_booking]
                    ).filter((parcel) => !('local_dispatch' in parcel && parcel.local_dispatch));
                    return courierParcels.length ? (
                      <CourierMilestonesCard parcels={courierParcels} />
                    ) : null;
                  })()}
                </section>
              </div>
              <aside
                className={`${styles.card} ${formStyles.summary}`}
                aria-label="Fulfilment summary"
              >
                <h2 className="font-bold text-xl">Order summary</h2>
                {item.store_credit && (
                  <div className={styles.notice}>
                    <p>Goods value: {money(item.goods_subtotal_minor!)}</p>
                    <p>
                      Buyer used {money(item.store_credit.amount_minor)} of refund credit owed by
                      your store. The cash payment excludes this amount; it is not a promotional
                      discount or a new wallet deposit.
                    </p>
                  </div>
                )}
                <p>
                  {item.store_credit ? 'Cash items and fulfilment' : 'Goods and fulfilment'}:{' '}
                  <strong>{money(item.known_total_minor)}</strong>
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
                {item.fulfilment.method === 'delivery' && (
                  <div className={formStyles.notice}>
                    {(() => {
                      const localDispatch = localDispatchForBooking(item.shipping_booking);
                      if (localDispatch) {
                        return (
                          <div className="mb-1">
                            <p>
                              <strong>{localDispatch.partner_name || 'Local dispatch'}</strong> ·{' '}
                              {merchantRiderStatusLabel(localDispatch.rider_status)}
                            </p>
                          </div>
                        );
                      }
                      if (item.shipping_booking) {
                        return (
                          <>
                            {(item.shipping_booking.parcels ?? [item.shipping_booking]).map(
                              (parcel, index, parcels) => (
                                <div key={parcel.id} className="mb-2">
                                  <p>
                                    <strong>
                                      {parcels.length > 1 ? `Parcel ${index + 1}: ` : ''}
                                      {parcel.courier_name}
                                    </strong>{' '}
                                    · {parcel.courier_status}
                                  </p>
                                  {parcel.tracking_reference && (
                                    <p className="text-xs">
                                      Tracking ref: <code>{parcel.tracking_reference}</code>
                                    </p>
                                  )}
                                </div>
                              )
                            )}
                          </>
                        );
                      }
                      if (!item.completion?.complete) {
                        return (
                          <p className="text-xs text-[var(--muted)]">
                            Book the MartsPlaza courier before confirming collection for this order.
                          </p>
                        );
                      }
                      return null;
                    })()}
                  </div>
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
    </div>
  );
}

export { Action as MerchantCollectionAction, AutoShipButton as CourierBookingButton };
export type { Record as MerchantOrderRecord };
