'use client';
import { FormEvent, useEffect, useRef, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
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
    units: { id: string; name: string; minimum_quantity: string; increment: string }[];
  }[];
};

function payload(event: FormEvent<HTMLFormElement>) {
  event.preventDefault();
  return new FormData(event.currentTarget);
}

export default function ConversationWorkspace({ viewerId }: { viewerId: string }) {
  const searchParams = useSearchParams();
  const initialConvId = searchParams.get('conversation_id') || '';
  const initialStoreId = searchParams.get('store_id') || '';
  const initialNegId = searchParams.get('negotiation_id') || '';

  const cache = useQueryClient();
  const [selectedId, setSelected] = useState(initialConvId);
  const [route, setRoute] = useState({ conversation: initialConvId, store: initialStoreId });
  if (route.conversation !== initialConvId || route.store !== initialStoreId) {
    setRoute({ conversation: initialConvId, store: initialStoreId });
    setSelected(initialConvId);
  }
  const opening = useRef<string | null>(null);
  const [store, setStore] = useState<{ id: string; name: string } | null>(null);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [showStorePicker, setShowStorePicker] = useState(false);

  const threads = useQuery({
    queryKey: ['conversations', viewerId],
    queryFn: async () => (await api.get<{ items: Thread[] }>('/api/v1/conversations')).data.items,
  });

  const existingStoreThread = threads.data?.find((t) => t.store_id === initialStoreId);
  const selected =
    selectedId ||
    initialConvId ||
    existingStoreThread?.id ||
    (!initialStoreId ? threads.data?.[0]?.id : '') ||
    '';
  useEffect(() => {
    if (selected || !initialStoreId || !threads.data || opening.current === initialStoreId) return;
    opening.current = initialStoreId;
    void (async () => {
      try {
        setBusy(true);
        const response = await api.post<Thread>('/api/v1/conversations', {
          store_id: initialStoreId,
        });
        await cache.invalidateQueries({ queryKey: ['conversations'] });
        setSelected(response.data.id);
      } catch {
        setMessage('Could not open conversation with this store. Use Find a store to retry.');
      } finally {
        setBusy(false);
      }
    })();
  }, [selected, initialStoreId, threads.data, cache]);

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

  const selectedThread = threads.data?.find((t) => t.id === selected);

  return (
    <main className="mx-auto max-w-7xl p-4 sm:p-6 space-y-6 jakarta">
      {/* Top Header */}
      <div className="bg-white rounded-2xl border border-gray-200 p-5 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold text-gray-900">💬 PricePal Negotiation Workspace</h1>
            <span className="text-xs bg-purple-100 text-purple-800 font-semibold px-2.5 py-0.5 rounded-full border border-purple-200">
              Store conversations
            </span>
          </div>
          <p className="text-sm text-gray-500 mt-1">
            Real-time chat with store merchants &amp; automated PricePal negotiation assistant.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Link
            href="/"
            className="text-sm text-gray-600 hover:text-emerald-700 px-3 py-2 rounded-lg border border-gray-200 hover:bg-gray-50 transition"
          >
            &larr; Back to Marketplace
          </Link>
          <Link
            href="/selling-preferences"
            className="text-sm bg-emerald-800 hover:bg-emerald-900 text-white font-medium px-4 py-2 rounded-lg shadow-sm transition"
          >
            ⚙️ Selling Preferences
          </Link>
        </div>
      </div>

      {threads.isError && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 text-amber-900 text-sm">
          Please{' '}
          <Link href="/login" className="font-semibold underline">
            sign in
          </Link>{' '}
          to view and participate in conversations.
        </div>
      )}

      {/* Main Two-Column Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Conversations List (4 cols) */}
        <aside className="lg:col-span-4 bg-white rounded-2xl border border-gray-200 p-4 shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b border-gray-100 pb-3">
            <h2 className="font-bold text-gray-900 text-base">
              Conversations ({threads.data?.length || 0})
            </h2>
            <button
              type="button"
              onClick={() => setShowStorePicker((prev) => !prev)}
              className="text-xs bg-emerald-50 text-emerald-800 font-semibold px-2.5 py-1.5 rounded-lg border border-emerald-200 hover:bg-emerald-100 transition"
            >
              {showStorePicker ? 'Close' : '+ New Chat'}
            </button>
          </div>

          {showStorePicker && (
            <div className="bg-gray-50 rounded-xl p-3 border border-gray-200 space-y-3">
              <p className="text-xs text-gray-600 font-medium">
                Find a merchant store to start negotiating:
              </p>
              <form
                className="space-y-2"
                onSubmit={(event) => {
                  payload(event);
                  if (!store) return;
                  void run(async () => {
                    const response = await api.post<Thread>('/api/v1/conversations', {
                      store_id: store.id,
                    });
                    setSelected(response.data.id);
                    setShowStorePicker(false);
                  });
                }}
              >
                <StorePicker onChange={setStore} />
                <button
                  className="w-full bg-emerald-800 hover:bg-emerald-900 text-white text-xs font-semibold py-2 px-3 rounded-lg disabled:opacity-50 transition"
                  disabled={busy || !store}
                >
                  Start Conversation with Store
                </button>
              </form>
            </div>
          )}

          {/* Threads list */}
          <div className="space-y-2 max-h-[600px] overflow-y-auto">
            {threads.isLoading && (
              <p className="text-sm text-gray-500 py-4 text-center">Loading conversations…</p>
            )}
            {threads.data?.length === 0 && !threads.isLoading && (
              <div className="text-center py-8 text-gray-400 text-sm">
                <span className="text-3xl block mb-2">💬</span>
                No conversations yet. Click <strong>&ldquo;+ New Chat&rdquo;</strong> or click{' '}
                <strong>&ldquo;Make an Offer&rdquo;</strong> on any product on the homepage.
              </div>
            )}
            {threads.data?.map((t) => {
              const isCurrent = t.id === selected;
              return (
                <button
                  key={t.id}
                  aria-label={`Open conversation with ${t.store_name} · ${t.buyer_name}`}
                  type="button"
                  onClick={() => setSelected(t.id)}
                  className={`w-full text-left p-3.5 rounded-xl transition border block ${
                    isCurrent
                      ? 'bg-emerald-50/80 border-emerald-600 shadow-sm'
                      : 'bg-white border-gray-200 hover:border-gray-300 hover:bg-gray-50'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <h3
                      className={`text-sm font-semibold truncate ${isCurrent ? 'text-emerald-900' : 'text-gray-900'}`}
                    >
                      🏬 {t.store_name}
                    </h3>
                    <span className="text-[10px] bg-purple-100 text-purple-700 font-medium px-1.5 py-0.5 rounded">
                      PricePal
                    </span>
                  </div>
                  <p className="text-xs text-gray-500 truncate">Buyer: {t.buyer_name}</p>
                </button>
              );
            })}
          </div>
        </aside>

        {/* Right Column: Active Conversation (8 cols) */}
        <section className="lg:col-span-8">
          {selected ? (
            <ThreadWorkspace
              key={selected}
              ident={selected}
              viewerId={viewerId}
              initialNegId={initialNegId}
            />
          ) : (
            <div className="bg-white rounded-2xl border border-gray-200 p-12 text-center text-gray-500 shadow-sm">
              <span className="text-4xl block mb-3">💬</span>
              <h3 className="text-lg font-bold text-gray-800">Select a conversation</h3>
              <p className="text-sm text-gray-500 mt-1 max-w-md mx-auto">
                Choose a conversation from the list on the left, or click &ldquo;+ New Chat&rdquo;
                to start bargaining with a store.
              </p>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}

function ThreadWorkspace({
  ident,
  viewerId,
  initialNegId,
}: {
  ident: string;
  viewerId: string;
  initialNegId?: string;
}) {
  const cache = useQueryClient();
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [selectedId, setSelected] = useState(initialNegId || '');
  const [routeNegotiation, setRouteNegotiation] = useState(initialNegId);
  if (routeNegotiation !== initialNegId) {
    setRouteNegotiation(initialNegId);
    setSelected(initialNegId || '');
  }
  const [page, setPage] = useState(1);
  const [hasPending, setHasPending] = useState(false);
  const [activeTab, setActiveTab] = useState<'chat' | 'offers'>('chat');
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

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textInputRef = useRef<HTMLTextAreaElement>(null);

  const thread = useQuery({
    queryKey: ['conversations', viewerId, ident, page],
    queryFn: async () =>
      (await api.get<Detail>(`/api/v1/conversations/${ident}?messages_page=${page}`)).data,
    refetchInterval: (query) =>
      query.state.data?.messages.some((m) => m.assistant_status === 'queued') ? 2000 : 10000,
    refetchIntervalInBackground: false,
  });

  const data = thread.data;
  const selected = selectedId || data?.negotiations[0]?.id || '';
  const negotiation = data?.negotiations.find((n) => n.id === selected);

  // Scroll to bottom on new messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [data?.messages]);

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

  const handleQuickSuggestion = (text: string) => {
    if (textInputRef.current) {
      textInputRef.current.value = text;
      textInputRef.current.focus();
    }
  };

  if (!data) {
    return (
      <div className="bg-white rounded-2xl border border-gray-200 p-12 text-center text-gray-500 shadow-sm">
        <p className="animate-pulse">
          {thread.isError ? 'Conversation unavailable.' : 'Loading conversation…'}
        </p>
      </div>
    );
  }

  const isBuyer = data.viewer === 'buyer';

  return (
    <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden flex flex-col">
      {/* Store & Chat Header */}
      <div className="bg-gradient-to-r from-gray-50 via-white to-gray-50 border-b border-gray-200 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center text-2xl font-bold shrink-0">
            🏬
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-xl font-bold text-gray-900">{data.store_name}</h2>
              <span
                className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${
                  data.store_availability.accepting_orders
                    ? 'bg-emerald-100 text-emerald-800'
                    : 'bg-gray-100 text-gray-600'
                }`}
              >
                {data.store_availability.accepting_orders
                  ? '🟢 Online orders open'
                  : '⚪ Orders paused'}
              </span>
            </div>
            <p className="text-xs text-gray-500 mt-0.5">
              Viewing as:{' '}
              <strong className="text-gray-700">
                {isBuyer ? 'Buyer (Customer)' : 'Merchant (Store Owner)'}
              </strong>{' '}
              · Seller Presence: {data.store_availability.merchant_presence}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {data.assistant?.enabled ? (
            <span className="text-xs bg-purple-50 text-purple-700 font-semibold px-3 py-1 rounded-full border border-purple-200 flex items-center gap-1.5 shadow-xs">
              <span>🤖</span>
              <span>PricePal Assistant Active</span>
            </span>
          ) : (
            <span className="text-xs bg-gray-100 text-gray-600 px-3 py-1 rounded-full">
              PricePal chat disabled
            </span>
          )}
          <button
            type="button"
            className="text-xs text-gray-600 hover:text-emerald-800 p-2 rounded-lg border border-gray-200 hover:bg-gray-100 transition"
            onClick={() => void thread.refetch()}
            title="Refresh messages"
            aria-label="Refresh conversation"
          >
            🔄 Refresh
          </button>
        </div>
      </div>

      {/* Active Product Negotiation Banner */}
      {negotiation ? (
        <div className="bg-gradient-to-r from-emerald-50 via-white to-purple-50 border-b border-gray-200 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-3">
            <span className="text-2xl">🛍️</span>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-bold text-gray-900 text-sm">{negotiation.product_name}</span>
                <span className="text-gray-500">·</span>
                <span className="text-gray-700 font-medium">{negotiation.variant_name}</span>
                <span className="bg-gray-200 text-gray-800 px-1.5 py-0.2 rounded font-mono">
                  Qty: {negotiation.quantity} {negotiation.unit_name}
                </span>
              </div>
              <p className="text-gray-500 mt-0.5">
                Status: <strong className="text-emerald-800 capitalize">{negotiation.state}</strong>{' '}
                · Responding:{' '}
                <strong
                  className={
                    negotiation.controller === 'pricepal' ? 'text-purple-700' : 'text-blue-700'
                  }
                >
                  {negotiation.controller === 'pricepal' ? '🤖 PricePal AI' : '🏬 Seller Manual'}
                </strong>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {data.negotiations.length > 0 && (
              <select
                aria-label="Negotiation session"
                className="rounded-lg border border-gray-300 bg-white text-xs p-1.5 outline-none font-medium text-gray-700"
                value={selected}
                onChange={(e) => setSelected(e.target.value)}
              >
                {data.negotiations.map((n) => (
                  <option key={n.id} value={n.id}>
                    {n.product_name} ({n.quantity} {n.unit_name})
                  </option>
                ))}
              </select>
            )}

            <button
              type="button"
              onClick={() => setActiveTab((curr) => (curr === 'chat' ? 'offers' : 'chat'))}
              className="bg-emerald-800 hover:bg-emerald-900 text-white font-semibold px-3 py-1.5 rounded-lg shadow-xs transition flex items-center gap-1.5"
            >
              <span>{activeTab === 'chat' ? '🤝 View Deal & Offers' : '💬 Back to Chat'}</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="bg-gray-50 border-b border-gray-200 p-3 text-xs text-gray-600 flex items-center justify-between">
          <span>General store inquiry (no active product negotiation selected).</span>
          {data.negotiations.length > 0 && (
            <button
              type="button"
              onClick={() => setSelected(data.negotiations[0].id)}
              className="text-emerald-800 font-semibold underline"
            >
              Select {data.negotiations[0].product_name} negotiation
            </button>
          )}
        </div>
      )}

      {/* Main Tab Content */}
      {activeTab === 'offers' && negotiation ? (
        <div className="p-5 space-y-6 bg-slate-50 min-h-[500px]">
          <div className="flex items-center justify-between pb-3 border-b border-gray-200">
            <div>
              <h3 className="font-bold text-gray-900 text-lg">
                🤝 Current Offers &amp; Deal Summary
              </h3>
              <p className="text-xs text-gray-500">
                Review terms, counter-offers, and confirm agreements.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setActiveTab('chat')}
              className="text-xs bg-white border border-gray-300 text-gray-700 hover:bg-gray-100 font-medium px-3 py-1.5 rounded-lg"
            >
              &larr; Back to Chat
            </button>
          </div>

          <Offers
            key={`${negotiation.id}:${requestedSummary?.negotiationId === negotiation.id ? requestedSummary.requestKey : ''}`}
            negotiation={negotiation}
            viewer={data.viewer}
            viewerId={viewerId}
            requestedSummary={requestedSummary}
          />

          {/* Negotiation Control */}
          <div className="bg-white rounded-xl border border-gray-200 p-4 space-y-3">
            <h4 className="font-bold text-gray-900 text-sm">Negotiation control</h4>
            <div className="flex flex-wrap gap-2">
              {(data.viewer === 'seller'
                ? ['takeover', 'manual', 'resume', 'close']
                : ['close']
              ).map((action) => (
                <button
                  className="rounded-lg bg-gray-100 hover:bg-gray-200 text-gray-800 px-3 py-1.5 text-xs font-semibold disabled:opacity-50 transition"
                  key={action}
                  disabled={busy || negotiation.state !== 'open'}
                  onClick={() =>
                    void run(async () => {
                      await api.post(
                        `/api/v1/conversations/negotiations/${negotiation.id}/control`,
                        {
                          action,
                          expected_epoch: negotiation.epoch,
                        }
                      );
                    })
                  }
                >
                  {
                    (
                      {
                        takeover: 'Take over from PricePal',
                        manual: 'Keep manual control',
                        resume: 'Return control to PricePal',
                        close: 'Close negotiation',
                      } as Record<string, string>
                    )[action]
                  }
                </button>
              ))}
            </div>

            {data.viewer === 'buyer' && negotiation.state === 'open' && (
              <form
                className="mt-3 pt-3 border-t border-gray-100 space-y-2 text-xs"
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
                <label className="flex items-center gap-2 cursor-pointer font-medium text-gray-700">
                  <input type="checkbox" required className="rounded text-emerald-600" />
                  <span>I agree to wait for the human seller to review this offer.</span>
                </label>
                <button
                  className="bg-purple-700 hover:bg-purple-800 text-white font-semibold px-3 py-1.5 rounded-lg text-xs disabled:opacity-50 transition"
                  disabled={busy}
                >
                  Request seller review
                </button>
              </form>
            )}

            {/* Seller reviews */}
            {negotiation.reviews.map((review) => (
              <div
                key={review.id}
                className="bg-amber-50 border border-amber-200 rounded-xl p-3 text-xs space-y-2 mt-2"
              >
                <p className="font-semibold text-amber-900">Seller review: {review.status}</p>
                {review.approved_total_minor !== null && (
                  <p className="text-emerald-900 font-bold">
                    Approved Total: ₦{(review.approved_total_minor / 100).toFixed(2)} ·{' '}
                    {review.conditions}
                  </p>
                )}
                {review.status === 'pending' && data.viewer === 'seller' && (
                  <form
                    className="space-y-2 pt-2 border-t border-amber-200"
                    onSubmit={(event) => {
                      const values = payload(event);
                      const amount = String(values.get('total')).trim();
                      if (!/^\d+(\.\d{1,2})?$/.test(amount)) {
                        setMessage('Enter a valid total in naira.');
                        return;
                      }
                      const [whole, decimal = ''] = amount.split('.');
                      const total = BigInt(whole) * BigInt(100) + BigInt(decimal.padEnd(2, '0'));
                      if (total <= BigInt(0) || total > BigInt(Number.MAX_SAFE_INTEGER)) {
                        setMessage('Enter a supported total.');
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
                    <label className="block">
                      Total for this quantity (₦)
                      <input
                        className="w-full rounded border p-1.5 mt-1"
                        name="total"
                        maxLength={30}
                        placeholder="e.g. 8500"
                        required
                      />
                    </label>
                    <label className="block">
                      Conditions
                      <input
                        className="w-full rounded border p-1.5 mt-1"
                        name="conditions"
                        placeholder="e.g. valid for 24h"
                        maxLength={1000}
                      />
                    </label>
                    <label className="flex gap-2 items-center">
                      <input type="checkbox" required />I approve these exact terms for this buyer
                      and selection.
                    </label>
                    <button
                      className="bg-emerald-800 text-white font-semibold px-3 py-1.5 rounded text-xs"
                      disabled={busy}
                    >
                      Confirm scoped approval
                    </button>
                  </form>
                )}
              </div>
            ))}
          </div>
        </div>
      ) : (
        /* Chat View */
        <div className="flex flex-col h-[600px] bg-slate-50/60">
          {/* Pagination */}
          <div className="flex items-center justify-between px-4 py-2 bg-gray-100/70 border-b border-gray-200 text-xs text-gray-500">
            <button
              disabled={page === 1}
              onClick={() => setPage((p) => p - 1)}
              className="hover:text-emerald-800 disabled:opacity-30 font-medium"
            >
              &larr; Newer messages
            </button>
            <span className="font-mono text-[11px]">Page {page}</span>
            <button
              disabled={data.messages.length < 50}
              onClick={() => setPage((p) => p + 1)}
              className="hover:text-emerald-800 disabled:opacity-30 font-medium"
            >
              Older messages &rarr;
            </button>
          </div>

          {/* Message Stream */}
          {/* Role & Color Guide */}
          <div className="bg-white/90 border-b border-gray-200 px-4 py-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-gray-600 shrink-0">
            <div className="flex items-center gap-3">
              <span className="flex items-center gap-1 font-medium text-emerald-800">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-600 inline-block"></span> You
              </span>
              <span className="flex items-center gap-1 font-medium text-purple-700">
                <span className="w-2.5 h-2.5 rounded-full bg-purple-500 inline-block"></span>{' '}
                PricePal AI (Store Assistant)
              </span>
              <span className="flex items-center gap-1 font-medium text-blue-700">
                <span className="w-2.5 h-2.5 rounded-full bg-blue-500 inline-block"></span>{' '}
                {isBuyer ? 'Merchant (Store Owner)' : 'Customer (Buyer)'}
              </span>
              <span className="flex items-center gap-1 font-medium text-gray-500">
                <span className="w-2.5 h-2.5 rounded-full bg-gray-400 inline-block"></span> System
                Notices
              </span>
            </div>
            <span className="font-semibold text-gray-800 bg-gray-100 px-2 py-0.5 rounded">
              Active Role: {isBuyer ? '🛒 Buyer' : '🏬 Store Owner'}
            </span>
          </div>

          <div
            className="flex-1 p-4 sm:p-5 overflow-y-auto space-y-3"
            aria-label="Conversation messages"
          >
            {data.messages.length === 0 && (
              <div className="text-center py-16 text-gray-400 text-sm">
                <span className="text-4xl block mb-2">👋</span>
                No messages yet. Send an offer or ask a question to begin bargaining!
              </div>
            )}

            {data.messages.map((m) => {
              const isSystem = m.author === 'system' || m.author === 'store_update';
              const isMe =
                (data.viewer === 'buyer' && m.author === 'buyer') ||
                (data.viewer === 'seller' && m.author === 'seller');
              const isPricePal = m.author === 'pricepal';
              const isSeller = m.author === 'seller';
              const isBuyer = m.author === 'buyer';

              // 1. System notices (centered pill, never styled as a person's speech bubble)
              if (isSystem) {
                return (
                  <div key={m.id} className="flex justify-center my-3 w-full">
                    <div className="bg-slate-100 border border-slate-200 text-slate-700 text-xs px-4 py-2 rounded-full flex items-center gap-2 shadow-xs max-w-xl text-center">
                      <span className="text-sm">ℹ️</span>
                      <span className="font-medium">{m.text}</span>
                    </div>
                  </div>
                );
              }

              // 2. Dialogue speech bubbles
              return (
                <div
                  key={m.id}
                  className={`flex flex-col ${isMe ? 'items-end' : 'items-start'} my-2.5`}
                >
                  {/* Sender Label & Role Badge */}
                  <div className="flex items-center gap-2 mb-1 px-1 text-xs">
                    {isMe ? (
                      <span className="font-semibold text-emerald-800 flex items-center gap-1 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full">
                        <span>👤</span>
                        <span>You ({data.viewer === 'buyer' ? 'Buyer' : 'Store Owner'})</span>
                      </span>
                    ) : isPricePal ? (
                      <span className="inline-flex items-center gap-1 font-semibold text-purple-800 bg-purple-100 px-2.5 py-0.5 rounded-full border border-purple-200 shadow-xs">
                        <span>🤖</span>
                        <span>PricePal · store assistant</span>
                        <span className="text-[10px] text-purple-600 font-normal">
                          (Automated store assistant)
                        </span>
                      </span>
                    ) : isSeller ? (
                      <span className="inline-flex items-center gap-1 font-semibold text-blue-800 bg-blue-100 px-2.5 py-0.5 rounded-full border border-blue-200">
                        <span>🏬</span>
                        <span>Store Owner ({data.store_name})</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 font-semibold text-amber-800 bg-amber-100 px-2.5 py-0.5 rounded-full border border-amber-200">
                        <span>👤</span>
                        <span>Customer (Buyer: {data.buyer_name || 'Buyer'})</span>
                      </span>
                    )}
                  </div>

                  {/* Message Bubble */}
                  <div
                    className={`rounded-2xl p-4 max-w-[85%] sm:max-w-[75%] text-sm leading-relaxed shadow-sm ${
                      isMe
                        ? 'bg-emerald-700 text-white rounded-tr-xs shadow-md'
                        : isPricePal
                          ? 'bg-purple-50/80 border-2 border-purple-200 text-gray-900 rounded-tl-xs shadow-md'
                          : isSeller
                            ? 'bg-blue-50/60 border border-blue-200 text-gray-900 rounded-tl-xs'
                            : 'bg-white border border-gray-200 text-gray-900 rounded-tl-xs'
                    }`}
                  >
                    <p className="whitespace-pre-wrap">{m.text}</p>

                    {/* PricePal Status Notifications */}
                    {m.assistant_status === 'queued' && (
                      <div className="mt-2.5 pt-2 border-t border-purple-100 flex items-center gap-2 text-xs text-purple-700 font-medium animate-pulse">
                        <span className="animate-spin inline-block">⏳</span>
                        <span>PricePal is reviewing your offer and formulating a response…</span>
                      </div>
                    )}
                    {m.assistant_status === 'discarded' && (
                      <p className="mt-2 text-xs text-gray-400 italic">
                        PricePal skipped replying. You can send another message or check the offer
                        controls.
                      </p>
                    )}

                    {/* Inline Deal Summary Action Button */}
                    {m.assistant_action?.kind === 'summary' &&
                      m.assistant_action.offer_id &&
                      m.negotiation_id &&
                      data.viewer === 'buyer' && (
                        <div className="mt-3 pt-3 border-t border-purple-100">
                          <button
                            aria-label="Review deal summary"
                            type="button"
                            className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-2.5 px-4 rounded-xl text-xs flex items-center justify-center gap-2 shadow transition-all cursor-pointer"
                            onClick={() => {
                              setSelected(m.negotiation_id!);
                              setActiveTab('offers');
                              setRequestedSummary({
                                offerId: m.assistant_action!.offer_id!,
                                negotiationId: m.negotiation_id!,
                                requestKey: crypto.randomUUID(),
                              });
                            }}
                          >
                            <span>📜 Proposed Deal Ready: Click to Review &amp; Accept Deal</span>
                          </button>
                        </div>
                      )}
                  </div>
                </div>
              );
            })}
            <div ref={messagesEndRef} />
          </div>

          {/* Quick Suggestion Chips for Fast Bargaining */}
          {isBuyer ? (
            <div className="px-4 py-2 bg-white/90 border-t border-gray-200 flex items-center gap-2 overflow-x-auto text-xs shrink-0">
              <span className="text-gray-400 font-medium shrink-0">💡 Quick text:</span>
              {[
                'What is your best price?',
                'Can I get a discount for immediate order?',
                "I'll take this deal, let's proceed!",
                'Is delivery included in this offer?',
              ].map((chip) => (
                <button
                  key={chip}
                  type="button"
                  onClick={() => handleQuickSuggestion(chip)}
                  className="bg-gray-100 hover:bg-emerald-50 hover:text-emerald-800 text-gray-700 font-medium px-2.5 py-1 rounded-full border border-gray-200 whitespace-nowrap transition cursor-pointer"
                >
                  {chip}
                </button>
              ))}
            </div>
          ) : (
            <div className="px-4 py-2 bg-white/90 border-t border-gray-200 flex items-center gap-2 overflow-x-auto text-xs shrink-0">
              <span className="text-gray-400 font-medium shrink-0">🏬 Quick seller response:</span>
              {[
                'What quantity are you looking to buy?',
                'I can offer a discount if you order today.',
                'The price listed is our best price for this unit.',
                'Check our offers tab for the confirmed quote.',
              ].map((chip) => (
                <button
                  key={chip}
                  type="button"
                  onClick={() => handleQuickSuggestion(chip)}
                  className="bg-gray-100 hover:bg-blue-50 hover:text-blue-800 text-gray-700 font-medium px-2.5 py-1 rounded-full border border-gray-200 whitespace-nowrap transition cursor-pointer"
                >
                  {chip}
                </button>
              ))}
            </div>
          )}

          {/* Bottom Message Input Form */}
          <form
            className="p-3 sm:p-4 bg-white border-t border-gray-200 flex items-center gap-2 sm:gap-3 shrink-0"
            onSubmit={(event) => {
              const form = event.currentTarget;
              const values = payload(event);
              const text = String(values.get('text')).trim();
              if (!text) return;

              pending.current ??= {
                client_id: crypto.randomUUID(),
                text,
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
            <textarea
              ref={textInputRef}
              aria-label="Message"
              name="text"
              rows={1}
              required
              maxLength={8000}
              disabled={hasPending}
              placeholder={
                isBuyer
                  ? `Send offer or message to ${data.store_name} / PricePal…`
                  : `Reply to customer ${data.buyer_name || 'Buyer'}…`
              }
              className="flex-1 rounded-xl border border-gray-300 px-3.5 py-2.5 text-sm outline-none focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600 resize-none"
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  e.currentTarget.form?.requestSubmit();
                }
              }}
            />
            <button
              type="submit"
              aria-label="Send message"
              disabled={busy}
              className="bg-emerald-800 hover:bg-emerald-900 text-white font-semibold px-5 py-2.5 rounded-xl text-sm shadow-sm transition disabled:opacity-50 shrink-0 cursor-pointer"
            >
              {hasPending ? 'Sending…' : 'Send'}
            </button>
          </form>
        </div>
      )}

      {/* Start Negotiation on Another Product in this Store */}
      {data.viewer === 'buyer' && (
        <div className="border-t border-gray-200 p-4 bg-gray-50">
          <StartNegotiation
            storeId={data.store_id}
            create={async (body) => {
              await run(async () => {
                const response = await api.post<Negotiation>(
                  `/api/v1/conversations/${ident}/negotiations`,
                  body
                );
                setSelected(response.data.id);
                setActiveTab('chat');
              });
            }}
          />
        </div>
      )}

      {message && (
        <div className="px-4 py-2 bg-gray-100 text-xs text-gray-600 border-t border-gray-200">
          {message}
        </div>
      )}
    </div>
  );
}

function StartNegotiation({
  storeId,
  create,
}: {
  storeId: string;
  create: (body: unknown) => Promise<void>;
}) {
  const [open, setOpen] = useState(false);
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
    <div className="space-y-2">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="text-xs font-semibold text-emerald-800 hover:underline flex items-center gap-1"
      >
        <span>
          {open ? '▲ Close product picker' : '▼ Negotiate another product from this merchant'}
        </span>
      </button>

      {open && (
        <form
          className="space-y-3 bg-white rounded-xl border border-gray-200 p-4 mt-2"
          onSubmit={(event) => {
            const values = payload(event);
            if (product && variant && unit) {
              void create({
                product_id: product.id,
                variant_id: variant.id,
                unit_id: unit.id,
                quantity: String(values.get('quantity') || '1'),
              });
              setOpen(false);
            }
          }}
        >
          <h4 className="font-bold text-gray-900 text-xs">Start New Product Negotiation</h4>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <label className="block">
              Product:
              <select
                className="w-full rounded border p-1.5 mt-1"
                value={product?.id || ''}
                onChange={(e) => {
                  setProductId(e.target.value);
                  setVariantId('');
                  setUnitId('');
                }}
              >
                {products.data?.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </label>

            <label className="block">
              Variant:
              <select
                className="w-full rounded border p-1.5 mt-1"
                value={variant?.id || ''}
                onChange={(e) => {
                  setVariantId(e.target.value);
                  setUnitId('');
                }}
              >
                {product?.variants.map((v) => (
                  <option key={v.id} value={v.id}>
                    {Object.values(v.attributes).join(' ') || 'Standard'}
                  </option>
                ))}
              </select>
            </label>

            <label className="block">
              Unit:
              <select
                className="w-full rounded border p-1.5 mt-1"
                value={unit?.id || ''}
                onChange={(e) => setUnitId(e.target.value)}
              >
                {variant?.units.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="flex items-center gap-3">
            <label className="text-xs">
              Quantity:
              <input
                name="quantity"
                type="number"
                key={unit?.id}
                defaultValue={unit?.minimum_quantity || '1'}
                min={unit?.minimum_quantity || '1'}
                step={unit?.increment || '1'}
                className="rounded border p-1.5 ml-2 w-20"
              />
            </label>
            <button
              type="submit"
              className="bg-emerald-800 text-white font-semibold text-xs px-4 py-2 rounded-lg hover:bg-emerald-900 transition"
            >
              Start Product Negotiation
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
