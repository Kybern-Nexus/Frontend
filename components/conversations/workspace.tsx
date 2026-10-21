'use client';
import { FormEvent, useRef, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import api from '@/config/axiosConfig';
import Offers from './offers';
import StorePicker from '@/components/stores/store-picker';

type Thread = {
  id: string;
  store_id: string;
  buyer_id: string;
  store_name: string;
  buyer_name: string;
};
type Review = {
  id: string;
  status: string;
  approved_total_minor: number | null;
  conditions: string | null;
};
type Negotiation = {
  id: string;
  product_id: string;
  product_name: string;
  variant_name: string;
  unit_name: string;
  variant_id: string;
  unit_id: string;
  quantity: string;
  state: string;
  controller: string;
  epoch: number;
  policy_token: string;
  pricepal_can_act: boolean;
  reviews: Review[];
};
type Detail = Thread & {
  viewer: 'buyer' | 'seller';
  store_name: string;
  store_availability: {
    merchant_presence: string;
    accepting_orders: boolean;
    business_hours: Record<string, string[] | null>;
  };
  assistant: { enabled: boolean };
  messages: {
    id: string;
    author: string;
    text: string;
    negotiation_id: string | null;
    assistant_status?: 'queued' | 'replied' | 'unavailable' | 'discarded';
    assistant_action?: { kind: string; offer_id?: string };
  }[];
  negotiations: Negotiation[];
};
type Product = {
  id: string;
  name: string;
  variants: {
    id: string;
    attributes: Record<string, string>;
    units: { id: string; name: string }[];
  }[];
};
const field = 'block w-full rounded border border-slate-300 p-2';
const button = 'rounded bg-emerald-800 px-4 py-2 text-white disabled:opacity-50';
function payload(event: FormEvent<HTMLFormElement>) {
  event.preventDefault();
  return new FormData(event.currentTarget);
}

export default function ConversationWorkspace({ viewerId }: { viewerId: string }) {
  const cache = useQueryClient();
  const [selected, setSelected] = useState('');
  const [store, setStore] = useState<{ id: string; name: string } | null>(null);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const threads = useQuery({
    queryKey: ['conversations', viewerId],
    queryFn: async () => (await api.get<{ items: Thread[] }>('/api/v1/conversations')).data.items,
  });
  async function run(action: () => Promise<void>) {
    setBusy(true);
    try {
      await action();
      await cache.invalidateQueries({ queryKey: ['conversations'] });
      setMessage('Saved.');
    } catch {
      setMessage('Could not confirm the change. Refresh the conversation before retrying.');
    } finally {
      setBusy(false);
    }
  }
  return (
    <main className="mx-auto max-w-5xl space-y-6 p-6">
      <h1 className="text-3xl font-semibold">Store conversations</h1>
      <p>
        Messages are encrypted in storage. The participants and the authorized store assistant can
        access this store’s conversation. PricePal replies are labeled separately from the seller.
      </p>
      <Link href="/selling-preferences" className="underline">
        Merchant selling preferences
      </Link>
      {threads.isError && (
        <p>
          <Link href="/login">Sign in</Link> to view your conversations.
        </p>
      )}
      <form
        className="flex gap-3"
        onSubmit={(event) => {
          payload(event);
          if (!store) return;
          void run(async () => {
            const response = await api.post<Thread>('/api/v1/conversations', {
              store_id: store.id,
            });
            setSelected(response.data.id);
          });
        }}
      >
        <StorePicker onChange={setStore} />
        <button className={button} disabled={busy || !store}>
          Open conversation
        </button>
      </form>
      <label>
        Conversation
        <select className={field} value={selected} onChange={(e) => setSelected(e.target.value)}>
          <option value="">Choose a conversation</option>
          {threads.data?.map((t) => (
            <option key={t.id} value={t.id}>
              {t.store_name} · {t.buyer_name}
            </option>
          ))}
        </select>
      </label>
      <p role="status">{message}</p>
      {selected && <ThreadWorkspace key={selected} ident={selected} viewerId={viewerId} />}
    </main>
  );
}

function ThreadWorkspace({ ident, viewerId }: { ident: string; viewerId: string }) {
  const cache = useQueryClient();
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [selected, setSelected] = useState('');
  const [page, setPage] = useState(1);
  const [hasPending, setHasPending] = useState(false);
  const [requestedSummary, setRequestedSummary] = useState<{
    offerId: string;
    negotiationId: string;
    requestKey: string;
  } | null>(null);
  const pending = useRef<{
    client_id: string;
    text: string;
    negotiation_id: string | null;
    expected_epoch: number | undefined;
  } | null>(null);
  const thread = useQuery({
    queryKey: ['conversations', viewerId, ident, page],
    queryFn: async () =>
      (await api.get<Detail>(`/api/v1/conversations/${ident}?messages_page=${page}`)).data,
    refetchInterval: (query) =>
      query.state.data?.messages.some((m) => m.assistant_status === 'queued') ? 2000 : 10000,
    refetchIntervalInBackground: false,
  });
  const data = thread.data;
  const negotiation = data?.negotiations.find((n) => n.id === selected);
  async function run(action: () => Promise<void>) {
    setBusy(true);
    try {
      await action();
      await cache.invalidateQueries({ queryKey: ['conversations', viewerId, ident] });
      setMessage('Saved.');
    } catch {
      setMessage('Could not confirm the change. Refresh and check history before retrying.');
    } finally {
      setBusy(false);
    }
  }
  if (!data) return <p>{thread.isError ? 'Conversation unavailable.' : 'Loading conversation…'}</p>;
  return (
    <section className="space-y-5 rounded-xl border p-5">
      <h2 className="text-2xl font-semibold">{data.store_name}</h2>
      {!data.assistant?.enabled && (
        <p>
          PricePal chat replies are not enabled here. You can still use the offer controls or
          message the seller.
        </p>
      )}
      <p>
        Seller availability: {data.store_availability.merchant_presence} · Online orders:{' '}
        {data.store_availability.accepting_orders ? 'open' : 'paused'}
      </p>
      <div>
        Physical store hours:{' '}
        {Object.keys(data.store_availability.business_hours).length === 0
          ? 'Not provided'
          : Object.entries(data.store_availability.business_hours).map(([day, hours]) => (
              <p key={day}>
                {day}: {hours ? hours.join('–') : 'Closed'}
              </p>
            ))}
      </div>
      <button className={button} onClick={() => void thread.refetch()}>
        Refresh conversation
      </button>
      <div className="space-y-3" aria-label="Conversation messages">
        {data.messages.map((m) => (
          <article className="rounded bg-slate-100 p-3" key={m.id}>
            <strong>
              {m.author === 'pricepal'
                ? 'PricePal · store assistant'
                : m.author === 'seller'
                  ? 'Seller'
                  : m.author === 'buyer'
                    ? 'Buyer'
                    : 'Store update'}
            </strong>
            <p className="whitespace-pre-wrap">{m.text}</p>
            {m.assistant_status === 'queued' && (
              <p role="status">
                PricePal reply queued. You can use the offer controls while waiting.
              </p>
            )}
            {m.assistant_status === 'discarded' && (
              <p>
                PricePal skipped this reply. Continue with the current conversation or use the offer
                controls.
              </p>
            )}
            {m.assistant_action?.kind === 'summary' &&
              m.assistant_action.offer_id &&
              m.negotiation_id &&
              data.viewer === 'buyer' && (
                <button
                  type="button"
                  className={button}
                  onClick={() => {
                    setSelected(m.negotiation_id!);
                    setRequestedSummary({
                      offerId: m.assistant_action!.offer_id!,
                      negotiationId: m.negotiation_id!,
                      requestKey: crypto.randomUUID(),
                    });
                  }}
                >
                  Review deal summary
                </button>
              )}
          </article>
        ))}
      </div>
      <div className="flex gap-3">
        <button disabled={page === 1} onClick={() => setPage((p) => p - 1)}>
          Newer messages
        </button>
        <span>Page {page}</span>
        <button disabled={data.messages.length < 50} onClick={() => setPage((p) => p + 1)}>
          Older messages
        </button>
      </div>
      <label>
        Negotiation session
        <select
          className={field}
          value={selected}
          disabled={hasPending}
          onChange={(e) => setSelected(e.target.value)}
        >
          <option value="">General conversation</option>
          {data.negotiations.map((n) => (
            <option key={n.id} value={n.id}>
              {n.product_name} · {n.variant_name} · {n.quantity} {n.unit_name} · {n.state}
            </option>
          ))}
        </select>
      </label>
      <form
        className="space-y-3"
        onSubmit={(event) => {
          const form = event.currentTarget;
          const values = payload(event);
          pending.current ??= {
            client_id: crypto.randomUUID(),
            text: String(values.get('text')),
            negotiation_id: selected || null,
            expected_epoch: negotiation?.epoch,
          };
          setHasPending(true);
          void run(async () => {
            await api.post(`/api/v1/conversations/${ident}/messages`, pending.current);
            pending.current = null;
            setHasPending(false);
            form.reset();
          });
        }}
      >
        <label>
          Message
          <textarea name="text" className={field} required maxLength={8000} disabled={hasPending} />
        </label>
        <button className={button} disabled={busy}>
          {hasPending ? 'Retry message' : 'Send message'}
        </button>
        {hasPending && (
          <button
            type="button"
            onClick={() => {
              pending.current = null;
              setHasPending(false);
              setMessage('Pending message cleared. Check history before sending it again.');
            }}
          >
            Clear pending after checking history
          </button>
        )}
      </form>
      {negotiation && (
        <section className="space-y-3 rounded border p-4">
          <h3 className="font-semibold">Negotiation control</h3>
          <p>
            Responding: {negotiation.controller === 'pricepal' ? 'PricePal' : 'Seller'} ·{' '}
            {negotiation.state}
          </p>
          <div className="flex flex-wrap gap-3">
            {(data.viewer === 'seller' ? ['takeover', 'manual', 'resume', 'close'] : ['close']).map(
              (action) => (
                <button
                  className={button}
                  key={action}
                  disabled={busy || negotiation.state !== 'open'}
                  onClick={() =>
                    void run(async () => {
                      await api.post(
                        `/api/v1/conversations/negotiations/${negotiation.id}/control`,
                        { action, expected_epoch: negotiation.epoch }
                      );
                    })
                  }
                >
                  {
                    (
                      {
                        takeover: 'Take over',
                        manual: 'Keep manual control',
                        resume: 'Return control to PricePal',
                        close: 'Close negotiation',
                      } as Record<string, string>
                    )[action]
                  }
                </button>
              )
            )}
          </div>
          {data.viewer === 'buyer' && negotiation.state === 'open' && (
            <form
              className="space-y-2"
              onSubmit={(event) => {
                payload(event);
                void run(async () => {
                  await api.post(`/api/v1/conversations/negotiations/${negotiation.id}/reviews`, {
                    expected_epoch: negotiation.epoch,
                    consent_to_wait: true,
                  });
                });
              }}
            >
              <label>
                <input type="checkbox" required /> I agree to wait for the seller to review this
                negotiation.
              </label>
              <p>Waiting does not accept a deal or reserve stock.</p>
              <button className={button} disabled={busy}>
                Request seller review
              </button>
            </form>
          )}
          {negotiation.reviews.map((review) => (
            <section key={review.id} className="space-y-2 rounded border p-3">
              <p>Seller review: {review.status}</p>
              {review.approved_total_minor !== null && (
                <p>
                  Approved total for this selection: ₦
                  {(review.approved_total_minor / 100).toFixed(2)} · {review.conditions}
                </p>
              )}
              {review.status === 'pending' && data.viewer === 'seller' && (
                <form
                  className="space-y-3"
                  onSubmit={(event) => {
                    const values = payload(event);
                    const amount = String(values.get('total')).trim();
                    if (!/^\d+(\.\d{1,2})?$/.test(amount)) {
                      setMessage('Enter a valid total in naira.');
                      return;
                    }
                    const [whole, decimal = ''] = amount.split('.');
                    const total = BigInt(whole) * BigInt(100) + BigInt(decimal.padEnd(2, '0'));
                    if (total > BigInt(Number.MAX_SAFE_INTEGER)) {
                      setMessage('Total exceeds the supported range.');
                      return;
                    }
                    void run(async () => {
                      await api.post(`/api/v1/conversations/reviews/${review.id}/decision`, {
                        expected_epoch: negotiation.epoch,
                        decision: 'approve',
                        confirmed: true,
                        total_minor: Number(total),
                        conditions: String(values.get('conditions')),
                      });
                    });
                  }}
                >
                  <label>
                    Total for this quantity (₦)
                    <input className={field} name="total" required />
                  </label>
                  <label>
                    Conditions
                    <input className={field} name="conditions" maxLength={1000} />
                  </label>
                  <label>
                    <input type="checkbox" required /> I approve these exact terms for this buyer,
                    product and quantity only.
                  </label>
                  <button className={button} disabled={busy}>
                    Confirm scoped approval
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      void run(async () => {
                        await api.post(`/api/v1/conversations/reviews/${review.id}/decision`, {
                          expected_epoch: negotiation.epoch,
                          decision: 'decline',
                          confirmed: true,
                        });
                      })
                    }
                  >
                    Decline review
                  </button>
                </form>
              )}
              {((review.status === 'pending' && data.viewer === 'buyer') ||
                (review.status === 'approved' && data.viewer === 'seller')) && (
                <button
                  onClick={() =>
                    void run(async () => {
                      await api.delete(
                        `/api/v1/conversations/reviews/${review.id}?expected_epoch=${negotiation.epoch}`
                      );
                    })
                  }
                >
                  {review.status === 'pending' ? 'Withdraw review' : 'Revoke approval'}
                </button>
              )}
            </section>
          ))}
        </section>
      )}
      {negotiation && (
        <Offers
          key={`${negotiation.id}:${requestedSummary?.negotiationId === negotiation.id ? requestedSummary.requestKey : ''}`}
          negotiation={negotiation}
          viewer={data.viewer}
          viewerId={viewerId}
          requestedSummary={requestedSummary}
        />
      )}
      {data.viewer === 'buyer' && (
        <StartNegotiation
          storeId={data.store_id}
          create={async (body) => {
            await run(async () => {
              const response = await api.post<Negotiation>(
                `/api/v1/conversations/${ident}/negotiations`,
                body
              );
              setSelected(response.data.id);
            });
          }}
        />
      )}
      <p role="status">{message}</p>
    </section>
  );
}
function StartNegotiation({
  storeId,
  create,
}: {
  storeId: string;
  create: (body: unknown) => Promise<void>;
}) {
  const [productId, setProductId] = useState('');
  const [variantId, setVariantId] = useState('');
  const [unitId, setUnitId] = useState('');
  const products = useQuery({
    queryKey: ['public-store-products', storeId],
    queryFn: async () =>
      (await api.get<{ items: Product[] }>(`/api/v1/catalog/products?store_id=${storeId}`)).data
        .items,
  });
  const product = products.data?.find((p) => p.id === productId) ?? products.data?.[0];
  const variant = product?.variants.find((v) => v.id === variantId) ?? product?.variants[0];
  const unit = variant?.units.find((u) => u.id === unitId) ?? variant?.units[0];
  return (
    <form
      className="space-y-3 rounded border p-4"
      onSubmit={(event) => {
        const values = payload(event);
        if (product && variant && unit)
          void create({
            product_id: product.id,
            variant_id: variant.id,
            unit_id: unit.id,
            quantity: String(values.get('quantity')),
          });
      }}
    >
      <h3 className="font-semibold">Start another negotiation</h3>
      <label>
        Product
        <select
          className={field}
          value={product?.id ?? ''}
          onChange={(e) => setProductId(e.target.value)}
        >
          {products.data?.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
      </label>
      <label>
        Variant
        <select
          className={field}
          value={variant?.id ?? ''}
          onChange={(e) => setVariantId(e.target.value)}
        >
          {product?.variants.map((v) => (
            <option key={v.id} value={v.id}>
              {Object.values(v.attributes).join(' · ') || 'Standard'}
            </option>
          ))}
        </select>
      </label>
      <label>
        Measure
        <select
          className={field}
          value={unit?.id ?? ''}
          onChange={(e) => setUnitId(e.target.value)}
        >
          {variant?.units.map((u) => (
            <option key={u.id} value={u.id}>
              {u.name}
            </option>
          ))}
        </select>
      </label>
      <label>
        Quantity
        <input className={field} name="quantity" defaultValue="1" required />
      </label>
      <button className={button} disabled={!unit}>
        Start negotiation
      </button>
    </form>
  );
}
