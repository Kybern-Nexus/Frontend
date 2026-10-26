'use client';
import { FormEvent, useRef, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import axios from 'axios';
import { AddToCart } from '@/components/commerce/cart';
import api from '@/config/axiosConfig';

type Terms = {
  product_name: string;
  variant_name: string;
  quantity: string;
  unit_name: string;
  conditions: string;
  delivery_note: string;
  stock_policy: string;
  reservation_minutes?: number;
};
type Offer = {
  id: string;
  issuer: string;
  total_minor: number;
  terms: Terms;
  expires_at: string;
  status: string;
  created_at: string;
};
type Agreement = {
  id: string;
  total_minor: number;
  terms: Terms;
  status: string;
  expires_at: string;
  stock_secured: boolean;
  reservation_expires_at: string | null;
  reservation_state: string | null;
};
type Summary = { offer: Offer; summary_token: string };
type Negotiation = {
  id: string;
  epoch: number;
  policy_token: string;
  state: string;
  pricepal_can_act: boolean;
  reviews: { id: string; status: string; conditions: string | null }[];
};
function money(value: number) {
  const amount = BigInt(value);
  return `₦${(amount / BigInt(100)).toLocaleString('en-NG')}.${(amount % BigInt(100)).toString().padStart(2, '0')}`;
}
function TermsCard({ offer }: { offer: Pick<Offer, 'terms' | 'total_minor' | 'expires_at'> }) {
  return (
    <div className="space-y-2">
      <p className="font-semibold">
        {offer.terms.product_name} · {offer.terms.variant_name}
      </p>
      <p>
        {offer.terms.quantity} {offer.terms.unit_name} · {money(offer.total_minor)}
      </p>
      {offer.terms.conditions && <p>Conditions: {offer.terms.conditions}</p>}
      <p>{offer.terms.delivery_note}</p>
      <p>Valid until {new Date(offer.expires_at).toLocaleString()}</p>
      <p>
        {offer.terms.stock_policy === 'payment'
          ? 'Payment secures stock. This agreement does not hold stock; availability is checked again at checkout.'
          : `Accepting reserves this quantity for up to ${offer.terms.reservation_minutes ?? 30} minutes. The reservation and price have separate expiry times.`}
      </p>
    </div>
  );
}
export default function Offers({
  negotiation,
  viewer,
  viewerId,
  requestedSummary,
}: {
  negotiation: Negotiation;
  viewer: 'buyer' | 'seller';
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
    enabled: requestedMatches && !requestedDismissed,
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
    refetchInterval: 10000,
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
    <section aria-label="Offers and deal summaries" className="space-y-4 rounded border p-4">
      <h3 className="font-semibold">Offers and agreements</h3>
      {requested.isFetching && <p role="status">Preparing your deal summary…</p>}
      {requested.isError && !requestedDismissed && (
        <p>That summary is no longer available. Refresh the offers and review the current terms.</p>
      )}
      {offers.isError && <p>Offers could not be loaded. Refresh the conversation to try again.</p>}
      {viewer === 'buyer' &&
        negotiation.state === 'open' &&
        (negotiation.pricepal_can_act || pending) && (
          <form onSubmit={requestOffer} className="space-y-2">
            <label>
              Your offer (₦, optional)
              <input name="bid" className="block rounded border p-2" disabled={pending} />
            </label>
            <p>Leave blank to ask for a price. Requesting an offer does not accept a deal.</p>
            <label className="block">
              <input name="ready_if_approved" type="checkbox" disabled={pending} /> I’m ready to buy
              if the seller approves my offer.
            </label>
            <label className="block">
              <input name="consent_to_wait" type="checkbox" disabled={pending} /> I’m willing to
              wait for seller review of this offer.
            </label>
            <p>
              These confirmations do not accept a deal, guarantee seller approval or hold stock.
            </p>
            <button className="rounded bg-emerald-800 p-2 text-white" disabled={busy}>
              {pending ? 'Retry offer request' : 'Request price offer'}
            </button>
            {pending && (
              <button
                type="button"
                disabled={busy}
                onClick={() => {
                  command.current = null;
                  setPending(false);
                  setMessage('Request cleared. Check existing offers before creating another.');
                }}
              >
                Clear request after checking offers
              </button>
            )}
          </form>
        )}
      {viewer === 'seller' && negotiation.state === 'open' && (
        <form
          className="space-y-3 rounded border p-3"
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
          <h4 className="font-semibold">Make a seller offer</h4>
          <label className="block">
            Seller price (₦)
            <input
              name="seller-price"
              className="block rounded border p-2"
              maxLength={20}
              disabled={sellerPending}
              required
            />
          </label>
          <label className="block">
            Offer conditions
            <input
              name="seller-conditions"
              className="block rounded border p-2"
              maxLength={1000}
              disabled={sellerPending}
            />
          </label>
          <label className="block">
            <input type="checkbox" required /> I authorize this exact price, selected product,
            quantity and conditions for this buyer for 24 hours. This does not change my product
            minimum.
          </label>
          <button disabled={busy} className="underline">
            {sellerPending ? 'Retry seller offer' : 'Issue seller offer'}
          </button>
          {sellerPending && (
            <button
              type="button"
              disabled={busy}
              onClick={() => {
                sellerCommand.current = null;
                setSellerPending(false);
                setMessage('Check existing offers before confirming again.');
              }}
            >
              Clear seller request after checking offers
            </button>
          )}
        </form>
      )}
      {viewer === 'seller' &&
        negotiation.state === 'open' &&
        negotiation.reviews
          .filter((r) => r.status === 'approved')
          .map((review) => (
            <form
              key={review.id}
              className="space-y-2 rounded border p-3"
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
              <p>
                Approved terms: {review.conditions || 'This selected product and quantity only.'}
              </p>
              <label>
                <input type="checkbox" required /> I confirm these conditions are satisfied and
                authorize these exact terms for this buyer and quantity for the next 24 hours.
              </label>
              <button disabled={busy} className="underline">
                Confirm terms and issue seller offer
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => {
                  sellerCommand.current = null;
                  setSellerPending(false);
                  setMessage('Check offer history before confirming again.');
                }}
              >
                Clear request after checking history
              </button>
            </form>
          ))}
      {offers.data?.items.map((offer) => (
        <article key={offer.id} className="space-y-3 rounded border p-3">
          <p>
            {offer.issuer === 'seller' ? 'Seller offer' : 'PricePal offer'} ·{' '}
            {offer.status.replaceAll('_', ' ')}
          </p>
          <p>Issued {new Date(offer.created_at).toLocaleString()}</p>
          <TermsCard offer={offer} />
          {offer.status === 'unavailable' && (
            <p>Refresh or ask the seller for current terms and availability.</p>
          )}
          {viewer === 'buyer' && offer.status === 'active' && (
            <button
              className="underline"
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
      <div className="flex gap-3">
        <button type="button" disabled={busy || page === 1} onClick={() => setPage((p) => p - 1)}>
          Newer offers
        </button>
        <button
          type="button"
          disabled={busy || !offers.data?.has_more}
          onClick={() => setPage((p) => p + 1)}
        >
          Older offers
        </button>
      </div>
      {summary && (
        <form
          aria-label="Deal summary"
          className="space-y-3 rounded border-2 border-emerald-700 p-4"
          onSubmit={(event) => {
            event.preventDefault();
            void run(async () => {
              await api.post(`/api/v1/conversations/offers/${summary.offer.id}/accept`, {
                summary_token: summary.summary_token,
                confirmed: true,
                delivery_terms_acknowledged: true,
              });
              closeSummary();
              setMessage(
                'Price agreement accepted. Delivery terms and payment are still required.'
              );
            });
          }}
        >
          <h4 className="font-semibold">Confirm your deal summary</h4>
          <TermsCard offer={summary.offer} />
          <label className="block">
            <input type="checkbox" required /> I accept the product, quantity, price and conditions
            shown above.
          </label>
          <label className="block">
            <input type="checkbox" required /> I understand delivery or pickup and any charges must
            be confirmed before payment, and I understand the stock policy shown above.
          </label>
          <button disabled={busy} className="rounded bg-emerald-800 p-2 text-white">
            Accept price agreement
          </button>
          <button type="button" disabled={busy} onClick={closeSummary}>
            Cancel summary
          </button>
        </form>
      )}
      {offers.data?.agreement && (
        <article className="space-y-3 rounded bg-emerald-50 p-3">
          <h4 className="font-semibold">Price agreement · {offers.data.agreement.status}</h4>
          <TermsCard offer={offers.data.agreement} />
          {offers.data.agreement.reservation_expires_at && (
            <p role="status">
              {offers.data.agreement.stock_secured
                ? 'Stock reserved until '
                : 'Reservation no longer active. Original deadline: '}
              {new Date(offers.data.agreement.reservation_expires_at).toLocaleString()}. The agreed
              price remains valid until its own expiry, subject to availability.
            </p>
          )}
          <p>Delivery terms and payment are still required to complete a purchase.</p>
          {viewer === 'buyer' && <AddToCart agreementId={offers.data.agreement.id} />}
        </article>
      )}
      <p role="status">{message}</p>
    </section>
  );
}
