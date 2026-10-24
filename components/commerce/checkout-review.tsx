'use client';
import Link from 'next/link';
import { useMutation, useQuery } from '@tanstack/react-query';
import api from '@/config/axiosConfig';
import { Pickup, Delivery, DeliveryAddress, money } from '@/lib/fulfilment';
import { useAuth } from '@/hooks/useAuth';

type Review = {
  status: string;
  expires_at: string;
  snapshot: {
    store_name: string;
    merchandise_subtotal_minor: number;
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
      variant_name: string;
      unit_name: string;
      quantity: string;
      total_minor: number;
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
    refetchInterval: 30000,
  });
  const validation = useMutation({
    mutationKey: ['checkout-validation', user?.id, reviewId],
    mutationFn: async () =>
      (await api.post<Validation>(`/api/v1/commerce/cart/checkouts/${reviewId}/validate`)).data,
  });
  const data = review.data;
  return (
    <main className="mx-auto max-w-3xl space-y-5 p-6">
      <h1 className="text-3xl font-bold">Review checkout</h1>
      <Link href="/cart" className="underline">
        Back to your cart
      </Link>
      {isInitializing ? (
        <p role="status">Loading your session…</p>
      ) : !user ? (
        <Link className="underline" href="/login">
          Sign in to review checkout
        </Link>
      ) : (
        <>
          {review.isPending && <p role="status">Loading checkout…</p>}
          {review.isError && (
            <p role="alert">
              This checkout review could not be loaded. Return to your cart to review current
              availability.
            </p>
          )}
          {data && (
            <>
              <h2 className="text-xl font-semibold">{data.snapshot.store_name}</h2>
              <p>This is a fixed copy of your selected items and prices. Your cart is unchanged.</p>
              {data.snapshot.items.map((item) => (
                <article key={item.key} className="space-y-2 rounded border p-4">
                  <h3 className="font-semibold">{item.product_name}</h3>
                  <p>
                    {item.variant_name} · {item.quantity} {item.unit_name}
                  </p>
                  <p>
                    {money(item.total_minor)} ·{' '}
                    {item.agreement_id ? 'Agreed price' : 'Listed price at review'}
                  </p>
                  {item.terms?.conditions && <p>Conditions: {item.terms.conditions}</p>}
                  {item.terms?.delivery_note && <p>{item.terms.delivery_note}</p>}
                </article>
              ))}
              <p className="font-semibold">
                Merchandise subtotal: {money(data.snapshot.merchandise_subtotal_minor)}
              </p>
              {data.snapshot.fulfilment?.method && (
                <section aria-label="Selected fulfilment" className="space-y-2 rounded border p-4">
                  <h3 className="font-semibold">
                    {data.snapshot.fulfilment.method === 'pickup'
                      ? 'Store pickup'
                      : 'Seller delivery'}
                  </h3>
                  <p>
                    {data.snapshot.fulfilment_fee_minor === null
                      ? 'Fee needs confirmation'
                      : `Fulfilment fee: ${money(data.snapshot.fulfilment_fee_minor)}`}
                  </p>
                  {data.snapshot.known_total_minor !== null &&
                    data.snapshot.known_total_minor !== undefined && (
                      <p>Items and fulfilment: {money(data.snapshot.known_total_minor)}</p>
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
                          {data.snapshot.fulfilment.terms.estimated_min_days === null
                            ? 'Delivery timing needs confirmation.'
                            : `Seller estimates delivery ${data.snapshot.fulfilment.terms.estimated_min_days}–${data.snapshot.fulfilment.terms.estimated_max_days} days after dispatch.`}
                        </p>
                      </>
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
              <p>
                A final payable total is not available yet. Payment and any remaining charges must
                be confirmed before placing an order.
              </p>
              <section aria-label="Current availability" className="space-y-2 rounded border p-4">
                <h3 className="font-semibold">Check current availability</h3>
                <p>
                  This checks whether your saved review still matches. It does not reserve stock or
                  place an order.
                </p>
                <button
                  type="button"
                  className="rounded bg-emerald-800 p-2 text-white"
                  disabled={validation.isPending || data.status === 'expired'}
                  onClick={() => validation.mutate()}
                >
                  {validation.isPending ? 'Checking…' : 'Check prices and availability'}
                </button>
                {validation.isError && (
                  <p role="alert">Could not check this review. Try again or return to your cart.</p>
                )}
                {validation.data && !validation.isPending && !validation.isError && (
                  <div role="status">
                    <p>{validation.data.message}</p>
                    <p>
                      Checked {new Date(validation.data.checked_at).toLocaleString()}. Availability
                      can change before payment.
                    </p>
                    {validation.data.status !== 'current' && (
                      <Link href="/cart" className="underline">
                        Prepare a new review from your cart
                      </Link>
                    )}
                  </div>
                )}
              </section>
              <p>Review expires {new Date(data.expires_at).toLocaleString()}</p>
              {data.status === 'expired' && (
                <p role="status">
                  This review has expired. Return to your cart and prepare a new review.
                </p>
              )}
              <p>
                No order has been placed and no payment has been taken. Payment secures stock;
                availability must be checked again before payment.
              </p>
            </>
          )}
        </>
      )}
    </main>
  );
}
