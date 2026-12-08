'use client';

import { pollingInterval } from '@/lib/query-polling';
import { InlineAlert } from '@/components/ui/inline-alert';
import { PageLoadingSkeleton } from '@/components/ui/loading-skeletons';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { useRef, useState } from 'react';
import axios from 'axios';
import { Package, ShieldCheck } from 'lucide-react';
import CheckoutShell from './checkout-shell';
import styles from './checkout.module.css';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import api from '@/config/axiosConfig';
import { Pickup, Delivery, DeliveryAddress, money } from '@/lib/fulfilment';
import HoursSummary from '@/components/store/hours-summary';
import { useAuth } from '@/hooks/useAuth';
import ReturnPolicySummary, { type PurchaseReturnPolicy } from './return-policy-summary';
import { publicImagePath, publicImageLoader } from '@/components/media/product-image';

type Review = {
  status: string;
  expires_at: string;
  snapshot: {
    return_policy?: PurchaseReturnPolicy;
    store_name: string;
    goods_subtotal_minor?: number;
    store_credit?: { amount_minor: number };
    merchandise_subtotal_minor: number;
    merchandise_before_discount_minor?: number;
    promotion?: { title: string; discount_minor: number; fee_validation: string } | null;
    fulfilment_fee_minor: number | null;
    known_total_minor: number | null;
    fulfilment?: {
      method: 'pickup' | 'delivery' | null;
      status: string;
      terms?: Pickup | Delivery;
      address?: DeliveryAddress | null;
    };
    items: {
      key: string;
      product_name: string;
      product_image_url?: string | null;
      variant_name: string;
      unit_name: string;
      quantity: string;
      total_minor: number;
      goods_total_minor?: number;
      store_credit_minor?: number;
      agreement_id: string | null;
      terms: { conditions: string; delivery_note: string } | null;
    }[];
  };
};

type Validation = {
  checked_at: string;
  status: 'current' | 'changed' | 'expired';
  message: string;
};

export default function CheckoutReview({ reviewId }: { reviewId: string }) {
  const { user, isInitializing } = useAuth();
  const review = useQuery({
    queryKey: ['checkout-review', user?.id, reviewId],
    enabled: Boolean(user) && !isInitializing,
    queryFn: async () =>
      (await api.get<Review>(`/api/v1/commerce/cart/checkouts/${reviewId}`)).data,
    gcTime: 0,
    retry: false,
    refetchInterval: pollingInterval(30000),
  });
  const validation = useMutation({
    mutationKey: ['checkout-validation', user?.id, reviewId],
    mutationFn: async () =>
      (await api.post<Validation>(`/api/v1/commerce/cart/checkouts/${reviewId}/validate`)).data,
  });
  const router = useRouter();
  const cache = useQueryClient();
  const nonce = useRef<string | null>(null);
  const [confirmed, setConfirmed] = useState(false);
  const submission = useMutation({
    mutationFn: async () => {
      nonce.current ??= crypto.randomUUID();
      return (
        await api.post<{ id: string; reference?: string }>(
          `/api/v1/commerce/cart/checkouts/${reviewId}/submit`,
          {
            client_id: nonce.current,
          }
        )
      ).data;
    },
    onSuccess: async (order) => {
      await cache.invalidateQueries({ queryKey: ['market-cart'] });
      await cache.invalidateQueries({ queryKey: ['checkout-orders', user?.id] });
      router.push(`/orders/${encodeURIComponent(order.reference || order.id)}`);
    },
  });
  const data = review.data;
  return (
    <CheckoutShell>
      <main className={styles.main}>
        <nav aria-label="Checkout breadcrumbs" className={styles.breadcrumb}>
          <Link href="/cart" className={styles.link}>
            Back to your cart
          </Link>
          <span aria-hidden="true">/</span>
          <span>Checkout review</span>
        </nav>
        <div className={styles.top}>
          <div>
            <span className={styles.eyebrow}>One shop. One clear order.</span>
            <h1>Review checkout</h1>
            {data && !review.isError && (
              <p className={styles.caption}>With {data.snapshot.store_name}</p>
            )}
          </div>
          <span className={styles.pill}>Review before payment</span>
        </div>
        <p className={styles.notice}>
          Approved refunds go to your MartsPlaza buyer wallet, held by the payment provider. Bank
          withdrawals are separate, start at ₦1,000 and include a provider fee shown before you
          confirm.
        </p>
        {isInitializing ? (
          <PageLoadingSkeleton variant="detail" label="Loading your session…" />
        ) : !user ? (
          <Link className={styles.link} href="/login">
            Sign in to review checkout
          </Link>
        ) : (
          <>
            {review.isPending && <PageLoadingSkeleton variant="detail" label="Loading checkout…" />}
            {review.isError && (
              <InlineAlert as="p" role="alert" className={styles.alert}>
                This checkout review could not be loaded. Return to your cart to review current
                availability.
              </InlineAlert>
            )}
            {data && !review.isError && (
              <div className={styles.columns}>
                <div className={styles.stack}>
                  <section className={styles.card}>
                    <h2 className={styles.step}>
                      <span className={styles.stepNumber}>1</span>Review your selection
                    </h2>
                    <p className={styles.caption}>
                      This is a fixed copy of your selected items and prices. Your cart is
                      unchanged.
                    </p>
                    <div className={styles.reviewItems}>
                      {data.snapshot.items.map((item) => (
                        <article key={item.key} className={styles.item}>
                          <span className={styles.productIcon}>
                            {(() => {
                              const raw = item.product_image_url;
                              const src = raw ? publicImagePath(raw) : null;
                              return src ? (
                                <Image
                                  src={src}
                                  alt={item.product_name}
                                  width={56}
                                  height={64}
                                  className="w-full h-full object-cover"
                                  loader={publicImageLoader}
                                />
                              ) : (
                                <Package size={21} aria-hidden="true" />
                              );
                            })()}
                          </span>
                          <div className={styles.itemDetails}>
                            <h3>{item.product_name}</h3>
                            <p>
                              {item.variant_name} · {item.quantity} {item.unit_name}
                            </p>
                            <p className={styles.caption}>
                              {item.agreement_id ? 'Agreed price' : 'Listed price at review'}
                            </p>
                            {item.terms?.conditions && <p>Conditions: {item.terms.conditions}</p>}
                            {item.terms?.delivery_note && <p>{item.terms.delivery_note}</p>}
                          </div>
                          <div className={styles.itemAction}>
                            <strong className={styles.price}>
                              {money(item.goods_total_minor ?? item.total_minor)}
                            </strong>
                          </div>
                        </article>
                      ))}
                    </div>
                  </section>
                  <section className={styles.card} aria-label="Receiving your items">
                    <h2 className={styles.step}>
                      <span className={styles.stepNumber}>2</span>How you’ll receive it
                    </h2>
                    {data.snapshot.fulfilment?.method && (
                      <section aria-label="Selected fulfilment" className={styles.fulfilment}>
                        <h3 className={styles.step}>
                          {data.snapshot.fulfilment.method === 'pickup'
                            ? 'Store pickup'
                            : 'MartsPlaza delivery'}
                        </h3>
                        <p>
                          {data.snapshot.fulfilment_fee_minor === null
                            ? 'Fee needs confirmation'
                            : `Fulfilment fee: ${money(data.snapshot.fulfilment_fee_minor)}`}
                        </p>
                        {data.snapshot.known_total_minor !== null &&
                          data.snapshot.known_total_minor !== undefined && (
                            <p>
                              {data.snapshot.store_credit
                                ? 'Cash items and fulfilment'
                                : 'Items and fulfilment'}
                              : {money(data.snapshot.known_total_minor)}
                            </p>
                          )}
                        {data.snapshot.fulfilment.terms &&
                          'address' in data.snapshot.fulfilment.terms && (
                            <p>Collect from {data.snapshot.fulfilment.terms.address}</p>
                          )}
                        {data.snapshot.fulfilment.terms &&
                          'ready_within_days' in data.snapshot.fulfilment.terms && (
                            <p>
                              {data.snapshot.fulfilment.terms.ready_within_days === null
                                ? 'Pickup timing needs confirmation.'
                                : `Seller prepares pickup within ${data.snapshot.fulfilment.terms.ready_within_days} days.`}
                            </p>
                          )}
                        {data.snapshot.fulfilment.terms &&
                          'dispatch_within_days' in data.snapshot.fulfilment.terms && (
                            <>
                              <p>
                                {data.snapshot.fulfilment.terms.dispatch_within_days === null
                                  ? 'Dispatch timing needs confirmation.'
                                  : `Seller dispatches within ${data.snapshot.fulfilment.terms.dispatch_within_days} days.`}
                              </p>
                              <p>
                                {data.snapshot.fulfilment.terms.delivery_estimate
                                  ? `Courier estimate: ${data.snapshot.fulfilment.terms.delivery_estimate}`
                                  : 'Courier delivery estimate is unavailable.'}
                              </p>
                              {data.snapshot.fulfilment.terms.delivery_fee_locked_on_payment && (
                                <p>Your delivery fee is fixed once payment succeeds.</p>
                              )}
                            </>
                          )}
                        {data.snapshot.fulfilment.method === 'pickup' &&
                          data.snapshot.fulfilment.terms && (
                            <HoursSummary
                              hours={(data.snapshot.fulfilment.terms as Pickup).business_hours}
                              timeZone={(data.snapshot.fulfilment.terms as Pickup).hours_timezone}
                            />
                          )}
                        {data.snapshot.fulfilment.terms?.instructions && (
                          <p>{data.snapshot.fulfilment.terms.instructions}</p>
                        )}
                        {data.snapshot.fulfilment.address && (
                          <>
                            <p>
                              {data.snapshot.fulfilment.address.recipient} ·{' '}
                              {data.snapshot.fulfilment.address.phone}
                            </p>
                            <p>
                              {data.snapshot.fulfilment.address.line},{' '}
                              {data.snapshot.fulfilment.address.city},{' '}
                              {data.snapshot.fulfilment.address.state}, Nigeria
                            </p>
                          </>
                        )}
                        {data.snapshot.fulfilment.status === 'requires_confirmation' && (
                          <p>The seller still needs to confirm fee or timing.</p>
                        )}
                      </section>
                    )}

                    {!data.snapshot.fulfilment?.method && (
                      <p className={styles.caption}>
                        Delivery or pickup has not been chosen. Return to your cart to choose how to
                        receive your items.
                      </p>
                    )}
                  </section>
                  <ReturnPolicySummary policy={data.snapshot.return_policy} />
                  <div className={styles.notice}>
                    <ShieldCheck className="inline mr-2 h-5 w-5" aria-hidden="true" />
                    No order has been placed and no payment has been taken. Payment secures stock by
                    default; an existing merchant-authorized reservation keeps its original
                    deadline. Availability must be checked again before payment.
                  </div>
                </div>
                <aside className={`${styles.card} ${styles.guide}`} aria-label="Checkout summary">
                  <span className={styles.eyebrow}>Your order review</span>
                  <h2>{data.snapshot.store_name}</h2>
                  <div className={styles.summary}>
                    {data.snapshot.promotion && (
                      <>
                        <div className={styles.summaryRow}>
                          <span>Goods before promotion</span>
                          <strong>{money(data.snapshot.merchandise_before_discount_minor!)}</strong>
                        </div>
                        <div className={styles.summaryRow}>
                          <span>{data.snapshot.promotion.title}</span>
                          <strong>−{money(data.snapshot.promotion.discount_minor)}</strong>
                        </div>
                        <p className={styles.caption}>
                          Promotion recorded for review. Provider charges still need confirmation
                          before payment.
                        </p>
                      </>
                    )}
                    {data.snapshot.store_credit && (
                      <>
                        <div className={styles.summaryRow}>
                          <span>Goods value</span>
                          <strong>{money(data.snapshot.goods_subtotal_minor!)}</strong>
                        </div>
                        <div className={styles.summaryRow}>
                          <span>Same-store refund credit</span>
                          <strong>−{money(data.snapshot.store_credit.amount_minor)}</strong>
                        </div>
                        <p className={styles.caption}>
                          This seller debt is reserved when you submit the order and used only when
                          payment is confirmed. It is separate from wallet cash.
                        </p>
                      </>
                    )}
                    <div className={styles.summaryRow}>
                      <span>Merchandise to pay in cash:</span>
                      <strong>{money(data.snapshot.merchandise_subtotal_minor)}</strong>
                    </div>
                    <div className={styles.summaryRow}>
                      <span>Fulfilment</span>
                      <strong>
                        {data.snapshot.fulfilment_fee_minor === null
                          ? 'Needs confirmation'
                          : money(data.snapshot.fulfilment_fee_minor)}
                      </strong>
                    </div>
                    {data.snapshot.known_total_minor !== null &&
                      data.snapshot.known_total_minor !== undefined && (
                        <div className={`${styles.summaryRow} ${styles.summaryTotal}`}>
                          <span>
                            {data.snapshot.store_credit
                              ? 'Cash items and fulfilment'
                              : 'Items and fulfilment'}
                          </span>
                          <strong>{money(data.snapshot.known_total_minor)}</strong>
                        </div>
                      )}
                  </div>
                  <p>
                    A final payable total is not available yet. Payment and any remaining charges
                    must be confirmed before placing an order.
                  </p>
                  <section aria-label="Current availability" className={styles.check}>
                    <h3 className="font-semibold">Check current availability</h3>
                    <p>
                      This checks whether your saved review still matches. It does not reserve stock
                      or place an order.
                    </p>
                    <button
                      type="button"
                      className={styles.button}
                      disabled={validation.isPending || data.status === 'expired'}
                      onClick={() => validation.mutate()}
                    >
                      {validation.isPending ? 'Checking…' : 'Check prices and availability'}
                    </button>
                    {validation.isError && (
                      <InlineAlert as="p" role="alert">
                        Could not check this review. Try again or return to your cart.
                      </InlineAlert>
                    )}
                    {validation.data && !validation.isPending && !validation.isError && (
                      <div role="status">
                        <p>{validation.data.message}</p>
                        <p>
                          Checked {new Date(validation.data.checked_at).toLocaleString()}.
                          Availability can change before payment.
                        </p>
                        {validation.data.status !== 'current' && (
                          <Link href="/cart" className={styles.link}>
                            Prepare a new review from your cart
                          </Link>
                        )}
                      </div>
                    )}
                  </section>

                  <section className={styles.check} aria-label="Submit unpaid order">
                    <h3 className="font-semibold">Save your unpaid order</h3>
                    <p>
                      Payment is not available yet. Saving moves this store’s selections out of your
                      cart into Your orders. This does not create or extend a reservation, and the
                      seller cannot prepare it until payment is confirmed.
                    </p>
                    {data.snapshot.fulfilment?.status !== 'confirmed' && (
                      <p>Choose confirmed delivery or pickup in your cart first.</p>
                    )}
                    <label>
                      <input
                        type="checkbox"
                        checked={confirmed}
                        onChange={(event) => setConfirmed(event.target.checked)}
                      />{' '}
                      I understand this order will be unpaid.
                    </label>
                    <button
                      type="button"
                      className={styles.button}
                      disabled={
                        !confirmed ||
                        submission.isPending ||
                        data.status === 'expired' ||
                        data.snapshot.fulfilment?.status !== 'confirmed'
                      }
                      onClick={() => submission.mutate()}
                    >
                      {submission.isPending ? 'Saving…' : 'Create unpaid order'}
                    </button>
                    {submission.isError && (
                      <InlineAlert as="p" role="alert">
                        {axios.isAxiosError(submission.error) &&
                        typeof submission.error.response?.data?.detail === 'string'
                          ? submission.error.response.data.detail
                          : 'Could not confirm your order was saved. Try again safely or check Your orders.'}
                      </InlineAlert>
                    )}
                  </section>
                  <p className={styles.caption}>
                    Review expires {new Date(data.expires_at).toLocaleString()}
                  </p>
                  {data.status === 'expired' && (
                    <p role="status" className={styles.notice}>
                      This review has expired. Return to your cart and prepare a new review.
                    </p>
                  )}
                </aside>
              </div>
            )}
          </>
        )}
      </main>
    </CheckoutShell>
  );
}
