'use client';

import { pollingInterval } from '@/lib/query-polling';
import { InlineAlert } from '@/components/ui/inline-alert';
import { FormEvent, useRef, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import axios from 'axios';
import Link from 'next/link';
import { AddToCart } from '@/components/commerce/cart';
import api from '@/config/axiosConfig';

export type Terms = {
  product_name: string;
  variant_name: string;
  quantity: string;
  unit_name: string;
  conditions: string;
  delivery_note: string;
  stock_policy: string;
  reservation_minutes?: number;
};
export type Offer = {
  id: string;
  issuer: string;
  total_minor: number;
  terms: Terms;
  expires_at: string;
  status: string;
  created_at: string;
};
export type Agreement = {
  id: string;
  total_minor: number;
  terms: Terms;
  status: string;
  expires_at: string;
  stock_secured: boolean;
  reservation_expires_at: string | null;
  reservation_state: string | null;
};
export type Summary = { offer: Offer; summary_token: string };
export type Negotiation = {
  id: string;
  epoch: number;
  policy_token: string;
  state: string;
  pricepal_can_act: boolean;
  reviews: { id: string; status: string; conditions: string | null }[];
};

export function formatOfferDate(time: string | number | Date): string {
  try {
    return (
      new Date(time).toLocaleString('en-NG', {
        day: 'numeric',
        month: 'short',
        hour: 'numeric',
        minute: '2-digit',
        timeZone: 'Africa/Lagos',
      }) + ' WAT'
    );
  } catch {
    return new Date(time).toLocaleString();
  }
}

export function money(value: number | bigint) {
  const amount = BigInt(value);
  return `₦${(amount / BigInt(100)).toLocaleString('en-NG')}.${(amount % BigInt(100)).toString().padStart(2, '0')}`;
}

function TermsCard({ offer }: { offer: Pick<Offer, 'terms' | 'total_minor' | 'expires_at'> }) {
  return (
    <div className="space-y-1.5 text-xs text-[var(--ink)]">
      <p className="font-extrabold text-[var(--ink)] text-sm">
        {offer.terms.product_name} · {offer.terms.variant_name}
      </p>
      <p className="text-base font-black text-[var(--ink)]">
        {offer.terms.quantity} {offer.terms.unit_name} · {money(offer.total_minor)}
      </p>
      {offer.terms.conditions && (
        <p className="text-[var(--muted)]">Conditions: {offer.terms.conditions}</p>
      )}
      <p className="text-[var(--muted)]">{offer.terms.delivery_note}</p>
      <p className="text-[var(--muted)]">Valid until {formatOfferDate(offer.expires_at)}</p>
      <div className="rounded-lg bg-[var(--surface)] border border-[var(--line)] p-2.5 text-[11px] text-[var(--muted)] mt-2">
        {offer.terms.stock_policy === 'payment'
          ? 'Payment secures stock. This agreement does not hold stock; availability is checked again at checkout.'
          : `Accepting reserves this quantity for up to ${offer.terms.reservation_minutes ?? 30} minutes. The reservation and price have separate expiry times.`}
      </div>
    </div>
  );
}
export default function Offers({
  negotiation,
  viewer,
  viewerId,
  requestedSummary,
  isGuest = false,
  conversationId,
}: {
  negotiation: Negotiation;
  viewer: 'buyer' | 'seller';
  isGuest?: boolean;
  conversationId?: string;
  viewerId: string;
  requestedSummary?: { offerId: string; negotiationId: string; requestKey: string } | null;
}) {
  const cache = useQueryClient();
  const [page, setPage] = useState(1);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [manualSummary, setSummary] = useState<Summary | null>(null);
  const [requestedDismissed, setRequestedDismissed] = useState(false);
  const [pending, setPending] = useState(false);
  const [sellerPending, setSellerPending] = useState(false);
  const command = useRef<{
    decision: {
      client_id: string;
      expected_epoch: number;
      policy_token: string;
      bid_total_minor?: number;
      ready_if_approved: boolean;
      consent_to_wait: boolean;
    };
    offer?: { client_id: string; expected_epoch: number; decision_id: string };
  } | null>(null);
  const sellerCommand = useRef<{
    client_id: string;
    expected_epoch: number;
    review_id?: string;
    seller_total_minor?: number;
    conditions?: string;
    conditions_confirmed: true;
  } | null>(null);
  const requestedMatches = requestedSummary?.negotiationId === negotiation.id && viewer === 'buyer';
  const requested = useQuery({
    queryKey: ['requested-deal-summary', viewerId, negotiation.id, requestedSummary?.requestKey],
    enabled: !isGuest && requestedMatches && !requestedDismissed,
    retry: false,
    refetchOnWindowFocus: false,
    refetchOnMount: false,
    queryFn: async ({ signal }) =>
      (
        await api.post<Summary>(
          `/api/v1/conversations/offers/${requestedSummary!.offerId}/summary`,
          undefined,
          { signal }
        )
      ).data,
  });
  const summary =
    manualSummary ?? (requestedMatches && !requestedDismissed ? (requested.data ?? null) : null);
  function closeSummary() {
    setSummary(null);
    setRequestedDismissed(true);
  }
  const offers = useQuery({
    queryKey: ['negotiation-offers', viewerId, negotiation.id, negotiation.epoch, page],
    queryFn: async () =>
      (
        await api.get<{ items: Offer[]; agreement: Agreement | null; has_more: boolean }>(
          `/api/v1/conversations/negotiations/${negotiation.id}/offers?page=${page}`
        )
      ).data,
    refetchInterval: pollingInterval(10000),
    refetchIntervalInBackground: false,
  });
  async function run(action: () => Promise<void>) {
    setBusy(true);
    setMessage('');
    try {
      await action();
      setPage(1);
      await cache.invalidateQueries({ queryKey: ['negotiation-offers', viewerId, negotiation.id] });
      await cache.invalidateQueries({ queryKey: ['conversations', viewerId] });
    } catch (error) {
      closeSummary();
      setMessage(
        axios.isAxiosError(error) && typeof error.response?.data?.detail === 'string'
          ? error.response.data.detail
          : 'Could not confirm the change. Check offers before retrying.'
      );
    } finally {
      setBusy(false);
    }
  }
  function requestOffer(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!command.current) {
      const form = new FormData(event.currentTarget);
      const amount = String(form.get('bid') ?? '').trim();
      let bid: number | undefined;
      if (amount) {
        if (!/^\d+(\.\d{1,2})?$/.test(amount)) {
          setMessage('Enter a valid offer in naira.');
          return;
        }
        const [whole, fraction = ''] = amount.split('.');
        const exact = BigInt(whole) * BigInt(100) + BigInt(fraction.padEnd(2, '0'));
        if (exact <= BigInt(0) || exact > BigInt(Number.MAX_SAFE_INTEGER)) {
          setMessage('Enter an amount within the supported range.');
          return;
        }
        bid = Number(exact);
      }
      command.current = {
        decision: {
          client_id: crypto.randomUUID(),
          expected_epoch: negotiation.epoch,
          policy_token: negotiation.policy_token,
          ready_if_approved: form.get('ready_if_approved') === 'on',
          consent_to_wait: form.get('consent_to_wait') === 'on',
          ...(bid === undefined ? {} : { bid_total_minor: bid }),
        },
      };
      setPending(true);
    }
    void run(async () => {
      const current = command.current!;
      if (!current.offer) {
        const decision = (
          await api.post<{ decision_id: string; epoch: number; decision: { action: string } }>(
            `/api/v1/conversations/negotiations/${negotiation.id}/evaluate`,
            current.decision
          )
        ).data;
        if (!['counter', 'price_authorized'].includes(decision.decision.action)) {
          command.current = null;
          setPending(false);
          setMessage(
            decision.decision.action === 'ask_readiness'
              ? 'Would you be ready to buy if the seller approved your offer? Confirm readiness below before requesting review.'
              : decision.decision.action === 'ask_wait'
                ? 'The seller must review that request. Confirm that you agree to wait before continuing.'
                : 'Your request is waiting for seller review. No deal has been accepted or stock held.'
          );
          return;
        }
        current.offer = {
          client_id: crypto.randomUUID(),
          expected_epoch: decision.epoch,
          decision_id: decision.decision_id,
        };
      }
      await api.post(`/api/v1/conversations/negotiations/${negotiation.id}/offers`, current.offer);
      command.current = null;
      setPending(false);
      setMessage('Offer ready. Review the terms before accepting.');
    });
  }
  return (
    <section
      aria-label="Offers and deal summaries"
      className="space-y-5 rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-6"
    >
      <div className="flex items-center justify-between pb-2 border-b border-[var(--line)]">
        <h3 className="text-base font-extrabold text-[var(--ink)]">Offers and agreements</h3>
        {offers.isFetching && (
          <span className="text-xs text-[var(--orange)] animate-pulse">Refreshing…</span>
        )}
      </div>

      {requested.isFetching && (
        <p role="status" className="text-xs text-[var(--orange)] animate-pulse">
          Preparing your deal summary…
        </p>
      )}
      {requested.isError && !requestedDismissed && (
        <p className="text-xs text-[var(--muted)]">
          That summary is no longer available. Refresh the offers and review the current terms.
        </p>
      )}
      {offers.isError && (
        <p className="text-xs text-red-400">
          Offers could not be loaded. Refresh the conversation to try again.
        </p>
      )}

      {viewer === 'buyer' &&
        negotiation.state === 'open' &&
        (negotiation.pricepal_can_act || pending) && (
          <form
            onSubmit={requestOffer}
            className="space-y-3 rounded-xl border border-[var(--line)] bg-[var(--paper)] p-4 text-xs"
          >
            <label className="block text-[var(--ink)] font-semibold">
              Your offer (₦, optional)
              <input
                name="bid"
                placeholder="e.g. 85000"
                className="mt-1 block w-full rounded-lg border border-[var(--line-strong)] bg-[var(--surface)] p-2 text-xs text-[var(--ink)] outline-none focus:border-[var(--orange)]"
                disabled={pending}
              />
            </label>
            <p className="text-[var(--muted)]">
              Leave blank to ask for a price. Requesting an offer does not accept a deal.
            </p>
            <label className="flex items-center gap-2 cursor-pointer text-[var(--ink)]">
              <input
                name="ready_if_approved"
                type="checkbox"
                className="rounded accent-[var(--orange)]"
                disabled={pending}
              />
              <span>I’m ready to buy if the seller approves my offer.</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer text-[var(--ink)]">
              <input
                name="consent_to_wait"
                type="checkbox"
                className="rounded accent-[var(--orange)]"
                disabled={pending}
              />
              <span>I’m willing to wait for seller review of this offer.</span>
            </label>
            <p className="text-[11px] text-[var(--muted)]">
              These confirmations do not accept a deal, guarantee seller approval or hold stock.
            </p>
            <div className="flex gap-2 pt-1">
              <button
                className="rounded-lg bg-[var(--action-bg)] text-[var(--action-text)] px-4 py-2 font-bold hover:brightness-110 transition disabled:opacity-50"
                disabled={busy}
              >
                {pending ? 'Retry offer request' : 'Request price offer'}
              </button>
              {pending && (
                <button
                  type="button"
                  disabled={busy}
                  className="rounded-lg border border-[var(--line)] bg-[var(--surface)] text-[var(--ink)] px-3 py-2 text-xs font-semibold hover:bg-[var(--line)]"
                  onClick={() => {
                    command.current = null;
                    setPending(false);
                    setMessage('Request cleared. Check existing offers before creating another.');
                  }}
                >
                  Clear request after checking offers
                </button>
              )}
            </div>
          </form>
        )}

      {viewer === 'seller' && negotiation.state === 'open' && (
        <form
          className="space-y-3 rounded-xl border border-[var(--line)] bg-[var(--paper)] p-4 text-xs"
          onSubmit={(event) => {
            event.preventDefault();
            if (sellerCommand.current?.review_id) {
              setMessage('Retry or clear the pending approval request first.');
              return;
            }
            if (!sellerCommand.current) {
              const values = new FormData(event.currentTarget);
              const amount = String(values.get('seller-price') ?? '').trim();
              if (!/^\d+(\.\d{1,2})?$/.test(amount)) {
                setMessage('Enter a valid seller price in naira.');
                return;
              }
              const [whole, fraction = ''] = amount.split('.');
              const exact = BigInt(whole) * BigInt(100) + BigInt(fraction.padEnd(2, '0'));
              if (exact <= BigInt(0) || exact > BigInt(Number.MAX_SAFE_INTEGER)) {
                setMessage('Enter a price within the supported range.');
                return;
              }
              sellerCommand.current = {
                client_id: crypto.randomUUID(),
                expected_epoch: negotiation.epoch,
                seller_total_minor: Number(exact),
                conditions: String(values.get('seller-conditions') ?? ''),
                conditions_confirmed: true,
              };
              setSellerPending(true);
            }
            void run(async () => {
              await api.post(
                `/api/v1/conversations/negotiations/${negotiation.id}/offers`,
                sellerCommand.current
              );
              sellerCommand.current = null;
              setSellerPending(false);
              setMessage('Seller offer issued for 24 hours.');
            });
          }}
        >
          <h4 className="font-extrabold text-[var(--ink)] text-xs uppercase tracking-wider text-[var(--orange)]">
            Make a seller offer
          </h4>
          <label className="block text-[var(--ink)] font-semibold">
            Seller price (₦)
            <input
              name="seller-price"
              className="mt-1 block w-full rounded-lg border border-[var(--line-strong)] bg-[var(--surface)] p-2 text-xs text-[var(--ink)] outline-none focus:border-[var(--orange)]"
              maxLength={20}
              disabled={sellerPending}
              required
            />
          </label>
          <label className="block text-[var(--ink)] font-semibold">
            Offer conditions
            <input
              name="seller-conditions"
              className="mt-1 block w-full rounded-lg border border-[var(--line-strong)] bg-[var(--surface)] p-2 text-xs text-[var(--ink)] outline-none focus:border-[var(--orange)]"
              maxLength={1000}
              disabled={sellerPending}
            />
          </label>
          <label className="flex items-start gap-2 cursor-pointer text-[var(--ink)]">
            <input type="checkbox" required className="mt-0.5 rounded accent-[var(--orange)]" />
            <span>
              I authorize this exact price, selected product, quantity and conditions for this buyer
              for 24 hours. This does not change my product minimum.
            </span>
          </label>
          <div className="flex gap-2 pt-1">
            <button
              disabled={busy}
              className="rounded-lg bg-[var(--action-bg)] text-[var(--action-text)] px-4 py-2 font-bold hover:brightness-110 transition disabled:opacity-50"
            >
              {sellerPending ? 'Retry seller offer' : 'Issue seller offer'}
            </button>
            {sellerPending && (
              <button
                type="button"
                disabled={busy}
                className="rounded-lg border border-[var(--line)] bg-[var(--surface)] text-[var(--ink)] px-3 py-2 text-xs font-semibold hover:bg-[var(--line)]"
                onClick={() => {
                  sellerCommand.current = null;
                  setSellerPending(false);
                  setMessage('Check existing offers before confirming again.');
                }}
              >
                Clear seller request after checking offers
              </button>
            )}
          </div>
        </form>
      )}

      {viewer === 'seller' &&
        negotiation.state === 'open' &&
        negotiation.reviews
          .filter((r) => r.status === 'approved')
          .map((review) => (
            <form
              key={review.id}
              className="space-y-3 rounded-xl border border-[var(--line)] bg-[var(--paper)] p-4 text-xs"
              onSubmit={(event) => {
                event.preventDefault();
                if (sellerCommand.current && sellerCommand.current.review_id !== review.id) {
                  setMessage(
                    'Check the previous offer request before confirming another approval.'
                  );
                  return;
                }
                setSellerPending(true);
                sellerCommand.current ??= {
                  client_id: crypto.randomUUID(),
                  expected_epoch: negotiation.epoch,
                  review_id: review.id,
                  conditions_confirmed: true,
                };
                void run(async () => {
                  await api.post(
                    `/api/v1/conversations/negotiations/${negotiation.id}/offers`,
                    sellerCommand.current
                  );
                  sellerCommand.current = null;
                  setSellerPending(false);
                  setMessage('Seller offer issued for 24 hours.');
                });
              }}
            >
              <p className="font-semibold text-[var(--ink)]">
                Approved terms: {review.conditions || 'This selected product and quantity only.'}
              </p>
              <label className="flex items-start gap-2 cursor-pointer text-[var(--ink)]">
                <input type="checkbox" required className="mt-0.5 rounded accent-[var(--orange)]" />
                <span>
                  I confirm these conditions are satisfied and authorize these exact terms for this
                  buyer and quantity for the next 24 hours.
                </span>
              </label>
              <div className="flex gap-2 pt-1">
                <button
                  disabled={busy}
                  className="rounded-lg bg-[var(--action-bg)] text-[var(--action-text)] px-4 py-2 font-bold hover:brightness-110 transition disabled:opacity-50"
                >
                  Confirm terms and issue seller offer
                </button>
                <button
                  type="button"
                  disabled={busy}
                  className="rounded-lg border border-[var(--line)] bg-[var(--surface)] text-[var(--ink)] px-3 py-2 text-xs font-semibold hover:bg-[var(--line)]"
                  onClick={() => {
                    sellerCommand.current = null;
                    setSellerPending(false);
                    setMessage('Check offer history before confirming again.');
                  }}
                >
                  Clear request after checking history
                </button>
              </div>
            </form>
          ))}

      {offers.data?.items.map((offer) => (
        <article
          key={offer.id}
          className="space-y-3 rounded-xl border border-[var(--line)] bg-[var(--paper)] p-5 transition hover:border-[var(--line-strong)]"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[var(--orange)] uppercase tracking-wider">
              {offer.issuer === 'seller' ? 'Seller offer' : 'Marts offer'} ·{' '}
              {offer.status.replaceAll('_', ' ')}
            </span>
            <span className="text-xs text-[var(--muted)]">
              Issued {formatOfferDate(offer.created_at)}
            </span>
          </div>

          <TermsCard offer={offer} />

          {offer.status === 'unavailable' && (
            <p className="text-xs text-[var(--muted)]">
              Refresh or ask the seller for current terms and availability.
            </p>
          )}

          {viewer === 'buyer' && offer.status === 'active' && isGuest && (
            <Link
              className="font-semibold underline"
              href={
                '/login?next=' +
                encodeURIComponent(
                  conversationId
                    ? '/messages?conversation_id=' +
                        conversationId +
                        '&negotiation_id=' +
                        negotiation.id
                    : '/messages'
                )
              }
            >
              Sign in to review this deal
            </Link>
          )}
          {viewer === 'buyer' && offer.status === 'active' && !isGuest && (
            <button
              className="rounded-lg bg-[var(--action-bg)] text-[var(--action-text)] px-4 py-2 text-xs font-bold hover:brightness-110 transition cursor-pointer"
              disabled={busy}
              onClick={() =>
                void run(async () => {
                  setSummary(
                    (await api.post<Summary>(`/api/v1/conversations/offers/${offer.id}/summary`))
                      .data
                  );
                })
              }
            >
              Review deal summary
            </button>
          )}
        </article>
      ))}

      <div className="flex gap-3 pt-2">
        <button
          type="button"
          disabled={busy || page === 1}
          onClick={() => setPage((p) => p - 1)}
          className="rounded-lg border border-[var(--line)] bg-[var(--paper)] px-3 py-1.5 text-xs font-semibold text-[var(--ink)] hover:border-[var(--line-strong)] transition disabled:opacity-40"
        >
          Newer offers
        </button>
        <button
          type="button"
          disabled={busy || !offers.data?.has_more}
          onClick={() => setPage((p) => p + 1)}
          className="rounded-lg border border-[var(--line)] bg-[var(--paper)] px-3 py-1.5 text-xs font-semibold text-[var(--ink)] hover:border-[var(--line-strong)] transition disabled:opacity-40"
        >
          Older offers
        </button>
      </div>

      {summary && (
        <form
          aria-label="Deal summary"
          className="space-y-4 rounded-2xl border-2 border-[var(--orange)] bg-[var(--paper)] p-6 shadow-xl"
          onSubmit={(event) => {
            event.preventDefault();
            void run(async () => {
              const accepted = await api.post<{ id?: string }>(
                `/api/v1/conversations/offers/${summary.offer.id}/accept`,
                {
                  summary_token: summary.summary_token,
                  confirmed: true,
                  delivery_terms_acknowledged: true,
                }
              );
              const agreementId = accepted.data?.id;
              if (agreementId) {
                const cartRes = await api.get<{ revision?: number }>('/api/v1/commerce/cart');
                await api.post(`/api/v1/commerce/cart/agreements/${agreementId}`, {
                  expected_revision: Number(cartRes.data?.revision ?? 0),
                });
              }
              closeSummary();
              setMessage(
                agreementId
                  ? 'Deal accepted and added to your cart. Open your cart to complete checkout.'
                  : 'Price agreement accepted. Delivery terms and payment are still required.'
              );
            });
          }}
        >
          <div className="flex items-center justify-between">
            <h4 className="font-extrabold text-[var(--orange)] text-sm uppercase tracking-wider">
              Confirm your deal summary
            </h4>
            <button
              type="button"
              className="text-xs text-[var(--muted)] hover:text-[var(--ink)]"
              disabled={busy}
              onClick={closeSummary}
            >
              ✕ Cancel
            </button>
          </div>

          <TermsCard offer={summary.offer} />

          <div className="space-y-2 pt-2 border-t border-[var(--line)] text-xs text-[var(--ink)]">
            <label className="flex items-start gap-2 cursor-pointer">
              <input type="checkbox" required className="mt-0.5 rounded accent-[var(--orange)]" />
              <span>I accept the product, quantity, price and conditions shown above.</span>
            </label>
            <label className="flex items-start gap-2 cursor-pointer">
              <input type="checkbox" required className="mt-0.5 rounded accent-[var(--orange)]" />
              <span>
                I understand delivery or pickup and any charges must be confirmed before payment,
                and I understand the stock policy shown above.
              </span>
            </label>
          </div>

          <div className="flex gap-3 pt-2">
            <button
              disabled={busy}
              className="rounded-xl bg-[var(--action-bg)] text-[var(--action-text)] px-5 py-2.5 text-xs font-bold hover:brightness-110 transition disabled:opacity-50"
            >
              Accept price agreement
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={closeSummary}
              className="rounded-xl border border-[var(--line-strong)] bg-[var(--surface)] text-[var(--ink)] px-4 py-2 text-xs font-semibold hover:bg-[var(--line)] transition"
            >
              Cancel summary
            </button>
          </div>
        </form>
      )}

      {offers.data?.agreement && (
        <article className="space-y-3 rounded-2xl border border-emerald-500/30 bg-emerald-950/20 p-5 text-[var(--ink)]">
          <h4 className="font-extrabold text-emerald-400 text-sm">
            Price agreement · {offers.data.agreement.status}
          </h4>
          <TermsCard offer={offers.data.agreement} />
          {offers.data.agreement.reservation_expires_at && (
            <InlineAlert
              as="p"
              variant="success"
              role="status"
              className="text-xs text-emerald-300"
            >
              {offers.data.agreement.stock_secured
                ? 'Stock reserved until '
                : 'Reservation no longer active. Original deadline: '}
              {formatOfferDate(offers.data.agreement.reservation_expires_at)}. The agreed price
              remains valid until its own expiry, subject to availability.
            </InlineAlert>
          )}
          <p className="text-xs text-[var(--muted)]">
            Delivery terms and payment are still required to complete a purchase.
          </p>
          {viewer === 'buyer' && <AddToCart agreementId={offers.data.agreement.id} />}
        </article>
      )}

      {message && (
        <p role="status" className="text-xs text-[var(--orange)] font-semibold">
          {message}
        </p>
      )}
    </section>
  );
}
