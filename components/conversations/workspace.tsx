'use client';

import { useConversationSocket } from '@/hooks/useConversationSocket';
import { pollingInterval } from '@/lib/query-polling';

import { InlineAlert } from '@/components/ui/inline-alert';
import { NotificationListSkeleton, SkeletonBar } from '@/components/ui/loading-skeletons';
import Modal from '@/components/modal/modal';
import { FormEvent, useEffect, useRef, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter, useSearchParams } from 'next/navigation';
import { ArrowLeft, X } from 'lucide-react';
import axios from 'axios';
import api from '@/config/axiosConfig';
import Offers, { Offer, Agreement, Summary, formatOfferDate, money } from './offers';
import StorePicker from '@/components/stores/store-picker';
import { SendIcon } from '@/components/icon/FeedIcons';
import { markConversationAsRead } from '@/hooks/useUnreadConversations';
import { cartSession } from '@/lib/cart-session';
import { publicImagePath, publicImageLoader } from '@/components/media/product-image';
import { formatChatTimestamp, formatThreadPreview } from '@/lib/chat-preview';
import styles from './messages.module.css';
import DisputeLinks, { type DisputeLink } from '@/components/commerce/dispute-links';
import CustomSelect from '../ui/customSelect';

type Thread = {
  id: string;
  store_id: string;
  buyer_id: string;
  store_name: string;
  store_logo_url?: string | null;
  buyer_name: string;
  unread?: boolean;
  unread_messages_count?: number;
  last_message_preview?: string | null;
  last_message_at?: string | null;
  last_message_author?: string | null;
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
  image_url?: string | null;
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
  item_disputes?: DisputeLink[];
  viewer: 'buyer' | 'seller';
  is_guest?: boolean;
  canonical_id?: string;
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
  image_url?: string | null;
  images?: { id?: string; url: string }[];
  asking_price_minor?: number;
  price_basis_quantity?: string;
  base_unit?: string;
  negotiable?: boolean;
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

function getStoreInitials(name: string): string {
  if (!name) return 'ST';
  const parts = name.trim().split(/\s+/);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }
  return name.slice(0, 2).toUpperCase();
}

export default function ConversationWorkspace({ viewerId }: { viewerId: string }) {
  const router = useRouter();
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
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [showStorePicker, setShowStorePicker] = useState(false);

  const threads = useQuery({
    queryKey: ['conversations', viewerId, 'buyer'],
    queryFn: async () =>
      (await api.get<{ items: Thread[] }>('/api/v1/conversations', { params: { role: 'buyer' } }))
        .data.items,
  });

  const existingStoreThread = threads.data?.find((t) => t.store_id === initialStoreId);
  const selected = selectedId || initialConvId || existingStoreThread?.id || '';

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

  return (
    <main className={styles.container}>
      {/* Page Heading */}
      <div className={styles.pageTop}>
        <h1 className={styles.pageTitle}>A conversation goes a long way.</h1>
        <p className={styles.pageSubtitle}>
          One relationship with the store. Clear terms for every purchase.
        </p>
      </div>

      {message && <p role="status">{message}</p>}
      {threads.isError && (
        <div className="bg-amber-500/10 border border-amber-500/20 rounded-xl p-4 text-amber-500 text-sm mb-4">
          Please{' '}
          <Link href="/login" className="font-semibold underline">
            sign in
          </Link>{' '}
          to view and participate in conversations.
        </div>
      )}

      {/* 3-Pane Layout */}
      <div className={`${styles.layout} ${selected ? styles.mobileThreadOpen : ''}`}>
        {/* Left Column: Your stores */}
        <aside className={styles.inboxSide}>
          <div className={styles.inboxSideHeader}>
            <h2>Your stores</h2>
            <button
              type="button"
              onClick={() => setShowStorePicker(true)}
              className="text-xs text-[var(--orange)] font-semibold hover:underline cursor-pointer"
            >
              + New Chat
            </button>
          </div>

          {showStorePicker && (
            <Modal
              label="Start a new chat"
              onDismiss={() => setShowStorePicker(false)}
              className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
            >
              <div
                className="w-full max-w-md rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-5 sm:p-6 shadow-2xl space-y-4 text-[var(--ink)]"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="text-base font-extrabold text-[var(--ink)]">Start a new chat</h3>
                    <p className="text-xs text-[var(--muted)] mt-0.5">
                      Pick a store below to ask questions or negotiate a deal.
                    </p>
                  </div>
                  <button
                    type="button"
                    aria-label="Close new chat modal"
                    onClick={() => setShowStorePicker(false)}
                    className="p-1.5 rounded-lg border border-[var(--line)] text-[var(--muted)] hover:text-[var(--ink)] cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <StorePicker
                  disabled={busy}
                  onSelectStore={(chosen) => {
                    void run(async () => {
                      const response = await api.post<Thread>('/api/v1/conversations', {
                        store_id: chosen.id,
                      });
                      await cache.invalidateQueries({ queryKey: ['conversations', viewerId] });
                      setSelected(response.data.id);
                      setShowStorePicker(false);
                    });
                  }}
                />
              </div>
            </Modal>
          )}

          {/* Threads list */}
          <div className={styles.threadList}>
            {threads.isLoading && (
              <div className="p-3 space-y-2" role="status" aria-label="Loading conversations">
                <SkeletonBar className="h-12 w-full rounded-xl" />
                <SkeletonBar className="h-12 w-full rounded-xl" />
                <SkeletonBar className="h-12 w-full rounded-xl" />
              </div>
            )}
            {threads.data?.length === 0 && !threads.isLoading && (
              <div className="text-center py-8 px-4 text-[var(--muted)] text-xs">
                <span className="text-2xl block mb-2">💬</span>
                No conversations yet. Click <strong>&ldquo;+ New Chat&rdquo;</strong> or negotiate
                from any product page.
              </div>
            )}
            {threads.data?.map((t) => {
              const isCurrent = t.id === selected;
              const initials = getStoreInitials(t.store_name);
              const logo = t.store_logo_url ? publicImagePath(t.store_logo_url) : null;
              const unreadCount = t.unread_messages_count ?? (t.unread ? 1 : 0);
              const timeLabel = formatChatTimestamp(t.last_message_at);
              const previewText = formatThreadPreview(
                t.last_message_preview,
                t.last_message_author,
                'buyer'
              );
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setSelected(t.id)}
                  className={`${styles.threadLink} ${isCurrent ? styles.threadLinkActive : ''}`}
                >
                  <div className={styles.threadAvatar}>
                    {logo ? (
                      <Image
                        src={logo}
                        alt={t.store_name}
                        width={38}
                        height={38}
                        className="w-full h-full object-cover"
                        loader={publicImageLoader}
                      />
                    ) : (
                      initials
                    )}
                  </div>
                  <div className={`${styles.threadInfo} flex-1 min-w-0`}>
                    <div className="flex items-center justify-between gap-2">
                      <strong className={styles.threadName}>{t.store_name}</strong>
                      {timeLabel && (
                        <span
                          className={`text-[10px] shrink-0 ${
                            unreadCount > 0
                              ? 'font-bold text-[var(--orange)]'
                              : 'text-[var(--muted)]'
                          }`}
                        >
                          {timeLabel}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center justify-between gap-2 mt-0.5">
                      <small className={`${styles.threadCaption} truncate block`}>
                        {previewText}
                      </small>
                      {unreadCount > 0 && (
                        <span className="inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full bg-[var(--orange)] text-white text-[10px] font-bold leading-none shrink-0">
                          {unreadCount > 99 ? '99+' : unreadCount}
                        </span>
                      )}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          <p className={styles.sideNote}>
            Product discussions share this store relationship. Each deal has its own selection and
            terms.
          </p>
        </aside>

        {/* Center & Right Column */}
        {selected ? (
          <ThreadWorkspace
            key={selected}
            ident={selected}
            viewerId={viewerId}
            initialNegId={initialNegId}
            onBack={() => {
              setSelected('');
              if (initialConvId || initialStoreId) router.replace('/messages');
            }}
          />
        ) : (
          <>
            <section className={styles.thread}>
              <div className={styles.emptyState}>
                <span className="text-3xl block">💬</span>
                <h3 className={styles.emptyStateTitle}>Select a store conversation</h3>
                <p className={styles.emptyStateCaption}>
                  Choose an ongoing conversation from the list on the left, or click &ldquo;+ New
                  Chat&rdquo; to start bargaining.
                </p>
              </div>
            </section>
            <aside className={styles.guide}>
              <section className={styles.guideCard}>
                <span className={styles.guideEyebrow}>A CLEAR PATH TO A DEAL</span>
                <h2 className={styles.guideTitle}>
                  A conversation.
                  <br />
                  Then clear terms.
                </h2>
                <ol className={styles.guideSteps}>
                  <li>Choose the exact option and quantity.</li>
                  <li>Ask questions or discuss a negotiable price.</li>
                  <li>Review a structured offer summary.</li>
                  <li>Explicitly accept, then check out.</li>
                </ol>
                <p className={styles.guideNote}>
                  Delivery terms are acknowledged separately. Payment and any stock reservation
                  follow the stated policy.
                </p>
              </section>
            </aside>
          </>
        )}
      </div>
    </main>
  );
}

function ThreadWorkspace({
  ident,
  viewerId,
  initialNegId,
  onBack,
}: {
  ident: string;
  viewerId: string;
  initialNegId?: string;
  onBack?: () => void;
}) {
  const cache = useQueryClient();
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [selectedId, setSelected] = useState(initialNegId || '');
  const router = useRouter();
  const [reviewingSummary, setReviewingSummary] = useState<Summary | null>(null);
  const reviewingOffer = reviewingSummary?.offer ?? null;
  const [acceptedAgreement, setAcceptedAgreement] = useState<string | null>(null);
  const openingDeal = useRef(false);
  const dealInFlight = useRef(false);
  const [dealAck, setDealAck] = useState(false);
  const [acceptingDeal, setAcceptingDeal] = useState(false);
  const [dealError, setDealError] = useState('');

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
  const textInputRef = useRef<HTMLInputElement>(null);

  const { connected: wsConnected } = useConversationSocket(ident, Boolean(ident));

  const thread = useQuery({
    queryKey: ['conversations', viewerId, ident, page],
    queryFn: async () =>
      (await api.get<Detail>(`/api/v1/conversations/${ident}?messages_page=${page}`)).data,
    refetchInterval: (query) =>
      pollingInterval(
        wsConnected
          ? 20000
          : query.state.data?.messages.some((m) => m.assistant_status === 'queued')
            ? 2000
            : 10000
      )(query),
    refetchIntervalInBackground: false,
  });

  const data = thread.isError ? undefined : thread.data;
  useEffect(() => {
    if (data?.canonical_id && data.canonical_id !== ident) {
      const target = new URLSearchParams({ conversation_id: data.canonical_id });
      if (initialNegId) target.set('negotiation_id', initialNegId);
      router.replace('/messages?' + target.toString());
    }
  }, [data?.canonical_id, ident, initialNegId, router]);
  const selected = selectedId || data?.negotiations[0]?.id || '';
  const negotiation = data?.negotiations.find((n) => n.id === selected);
  const messageNegotiation = negotiation?.state === 'open' ? negotiation : null;

  const offersQuery = useQuery({
    queryKey: ['negotiation-offers', viewerId, negotiation?.id, negotiation?.epoch],
    queryFn: async () => {
      if (!negotiation?.id) return null;
      return (
        await api.get<{ items: Offer[]; agreement: Agreement | null; has_more: boolean }>(
          `/api/v1/conversations/negotiations/${negotiation.id}/offers?page=1`
        )
      ).data;
    },
    enabled: !!negotiation?.id,
    refetchInterval: pollingInterval(10000),
    refetchIntervalInBackground: false,
  });

  async function reviewDeal(offer: Offer) {
    if (data?.is_guest) {
      router.push('/login?next=' + encodeURIComponent('/messages?conversation_id=' + ident));
      return;
    }
    if (openingDeal.current || dealInFlight.current) return;
    openingDeal.current = true;
    setDealError('');
    try {
      const summary = (await api.post<Summary>(`/api/v1/conversations/offers/${offer.id}/summary`))
        .data;
      setReviewingSummary(summary);
      setAcceptedAgreement(null);
      setDealAck(false);
    } catch {
      setDealError(
        'The current deal could not be prepared. Refresh the conversation before reviewing it again.'
      );
    } finally {
      openingDeal.current = false;
    }
  }

  function closeDeal() {
    if (dealInFlight.current) return;
    setReviewingSummary(null);
    setAcceptedAgreement(null);
    setDealAck(false);
    setDealError('');
  }

  async function handleAcceptDeal() {
    if (!reviewingSummary || !dealAck || dealInFlight.current) return;
    dealInFlight.current = true;
    setAcceptingDeal(true);
    setDealError('');
    let agreementId = acceptedAgreement;
    try {
      if (!agreementId) {
        const result = await api.post<{ id: string }>(
          `/api/v1/conversations/offers/${reviewingSummary.offer.id}/accept`,
          {
            summary_token: reviewingSummary.summary_token,
            confirmed: true,
            delivery_terms_acknowledged: true,
          }
        );
        agreementId = result.data.id;
        setAcceptedAgreement(agreementId);
        void cache.invalidateQueries({ queryKey: ['negotiation-offers'] });
        void cache.invalidateQueries({ queryKey: ['conversations'] });
      }
      const cart = await cartSession<{ revision: number }>();
      await api.post(`/api/v1/commerce/cart/agreements/${agreementId}`, {
        expected_revision: cart.revision,
      });
      await cache.invalidateQueries({ queryKey: ['market-cart'] });
      setReviewingSummary(null);
      setAcceptedAgreement(null);
      setDealAck(false);
      router.push('/cart');
    } catch (error) {
      setDealError(
        agreementId
          ? 'The deal was accepted, but adding it to your bag could not be confirmed. Retry adding it to your bag.'
          : axios.isAxiosError(error) && typeof error.response?.data?.detail === 'string'
            ? error.response.data.detail
            : 'Acceptance could not be confirmed. Retry this same confirmation or refresh the conversation to check its status.'
      );
    } finally {
      dealInFlight.current = false;
      setAcceptingDeal(false);
    }
  }

  // Store products for right-hand "Keep exploring" card
  const storeProducts = useQuery({
    queryKey: ['store-products', data?.store_id],
    queryFn: async () => {
      if (!data?.store_id) return [];
      const res = await api.get<{ items: Product[] }>(
        `/api/v1/catalog/products?store_id=${data.store_id}`
      );
      return res.data.items || [];
    },
    enabled: !!data?.store_id,
  });

  const activeProduct = storeProducts.data?.find((p) => p.id === negotiation?.product_id);
  const rawActiveImageUrl =
    negotiation?.image_url || activeProduct?.image_url || activeProduct?.images?.[0]?.url;
  const activeImageUrl = rawActiveImageUrl ? publicImagePath(rawActiveImageUrl) : null;

  const isGuest = data?.is_guest;
  const messageCount = data?.messages?.length ?? 0;

  // Mark conversation as read when opened or new messages arrive
  useEffect(() => {
    if (ident && isGuest === false && messageCount >= 0) {
      void markConversationAsRead(ident).then(() =>
        Promise.all([
          cache.invalidateQueries({ queryKey: ['conversations-unread'] }),
          cache.invalidateQueries({ queryKey: ['conversations', viewerId, 'buyer'] }),
        ])
      );
    }
  }, [ident, isGuest, messageCount, cache, viewerId]);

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
      <>
        <section className={styles.thread}>
          {thread.isError ? (
            <div className={styles.emptyState}>
              <p className="text-sm text-[var(--muted)]">Conversation unavailable.</p>
            </div>
          ) : (
            <div className="p-4 sm:p-6">
              <NotificationListSkeleton />
            </div>
          )}
        </section>
        <aside className={styles.guide} />
      </>
    );
  }

  const isBuyer = data.viewer === 'buyer';
  const storeInitials = getStoreInitials(data.store_name);
  const storeLogo = data.store_logo_url ? publicImagePath(data.store_logo_url) : null;

  return (
    <>
      {/* Center Column: Thread Workspace */}
      <section className={styles.thread}>
        {/* Thread Header */}
        <div className={styles.threadHeader}>
          <div className={styles.threadHeaderLeft}>
            {onBack && (
              <button
                type="button"
                aria-label="Back to stores"
                onClick={onBack}
                className={styles.mobileBackBtn}
              >
                <ArrowLeft size={18} />
              </button>
            )}
            <div className={styles.threadAvatar}>
              {storeLogo ? (
                <Image
                  src={storeLogo}
                  alt={data.store_name}
                  width={38}
                  height={38}
                  className="w-full h-full object-cover"
                  loader={publicImageLoader}
                />
              ) : (
                storeInitials
              )}
            </div>
            <div>
              <h3 className={styles.threadHeaderTitle}>{data.store_name}</h3>
              <div className={styles.threadHeaderCaption}>
                {negotiation && !messageNegotiation
                  ? 'Closed negotiation · store conversation remains open'
                  : negotiation?.controller === 'seller'
                    ? 'Merchant in control · Marts paused'
                    : negotiation?.pricepal_can_act
                      ? 'Marts · automated store assistant'
                      : 'Store conversation · automated negotiation paused'}
              </div>
            </div>
          </div>

          <div className={styles.threadHeaderActions}>
            {data.viewer !== 'seller' && (
              <Link href={`/store/${data.store_id}`} className={styles.viewStoreButton}>
                View store
              </Link>
            )}

            {negotiation && (
              <button
                type="button"
                onClick={() => setActiveTab((curr) => (curr === 'chat' ? 'offers' : 'chat'))}
                className={styles.dealOffersButton}
              >
                <span>{activeTab === 'chat' ? '🤝 View Deal & Offers' : '💬 Back to Chat'}</span>
              </button>
            )}

            <button
              type="button"
              className={styles.viewStoreButton}
              onClick={() => void thread.refetch()}
              title="Refresh messages"
              aria-label="Refresh conversation"
            >
              🔄 Refresh
            </button>
          </div>
        </div>

        {/* Demo / Status Banner */}
        {dealError && !reviewingOffer && (
          <InlineAlert as="p" role="alert">
            {dealError}
          </InlineAlert>
        )}
        <div className={styles.demoBanner}>
          Messages stay within this store conversation. Review and explicitly accept a deal summary
          before checkout.
        </div>

        {/* Active Product Negotiation Context */}
        {negotiation ? (
          <>
            <div className={styles.threadContext}>
              <div className={styles.contextImage}>
                {activeImageUrl ? (
                  <Image
                    src={activeImageUrl}
                    alt={negotiation.product_name}
                    width={42}
                    height={42}
                    className="w-full h-full object-cover"
                    loader={publicImageLoader}
                  />
                ) : (
                  <span>🛍️</span>
                )}
              </div>
              <div className={styles.contextDetails}>
                <Link
                  href={`/product/${negotiation.product_id}`}
                  className={styles.contextProductName}
                >
                  {negotiation.product_name}
                </Link>
                <div className={styles.contextProductMeta}>
                  {negotiation.variant_name || 'Standard'} · {negotiation.quantity}{' '}
                  {negotiation.unit_name}
                </div>
              </div>
              <div>
                {data.negotiations.length > 0 && (
                  <CustomSelect
                    aria-label="Negotiation session"
                    value={selected}
                    options={data.negotiations.map((n) => ({
                      value: n.id,
                      label: `${n.product_name} (${n.quantity} ${n.unit_name})`,
                    }))}
                    onChange={(value) => setSelected(value)}
                  />
                )}
              </div>
            </div>

            {/* Selection Row: Option & Quantity */}
            <div className={styles.selectionRow}>
              <label className={styles.selectionField}>
                Option
                <CustomSelect
                  value={negotiation.variant_id}
                  options={[
                    {
                      value: negotiation.variant_id,
                      label: negotiation.variant_name || 'Standard',
                    },
                  ]}
                  onChange={() => {}}
                  disabled
                />
              </label>

              <label className={styles.selectionField}>
                Quantity
                <input
                  id="conversation-quantity"
                  type="number"
                  className={styles.selectionInput}
                  value={negotiation.quantity}
                  disabled
                />
              </label>

              <small className={styles.selectionCaption}>
                This selection is fixed for this negotiation. Start a separate negotiation for
                different options or quantities. Accepted cart terms stay intact.
              </small>
            </div>
          </>
        ) : (
          <div className={styles.threadContext}>
            <div className={styles.contextImage}>💬</div>
            <div className={styles.contextDetails}>
              <span className={styles.contextProductName}>General Store Conversation</span>
              <div className={styles.contextProductMeta}>
                No specific product negotiation active. Start a negotiation below or browse the
                store.
              </div>
            </div>
          </div>
        )}

        {/* Offers Tab or Chat Stream */}
        {activeTab === 'offers' && negotiation ? (
          <div className="p-5 space-y-6 bg-[var(--paper)] min-h-[460px] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-[var(--line)]">
              <div>
                <h3 className="font-bold text-[var(--ink)] text-base">
                  🤝 Current Offers &amp; Deal Summary
                </h3>
                <p className="text-xs text-[var(--muted)]">
                  Review terms, counter-offers, and confirm agreements.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveTab('chat')}
                className={styles.viewStoreButton}
              >
                &larr; Back to Chat
              </button>
            </div>

            <Offers
              key={`${negotiation.id}:${requestedSummary?.negotiationId === negotiation.id ? requestedSummary.requestKey : ''}`}
              negotiation={negotiation}
              viewer={data.viewer}
              viewerId={viewerId}
              isGuest={data.is_guest}
              conversationId={ident}
              requestedSummary={requestedSummary}
            />

            {/* Negotiation Control */}
            <div className="bg-[var(--surface)] rounded-xl border border-[var(--line)] p-4 space-y-3">
              <h4 className="font-bold text-[var(--ink)] text-xs">Negotiation control</h4>
              <div className="flex flex-wrap gap-2">
                {(data.viewer === 'seller'
                  ? ['takeover', 'manual', 'resume', 'close']
                  : ['close']
                ).map((action) => (
                  <button
                    className="rounded-lg bg-[var(--paper)] hover:bg-[var(--line)] text-[var(--ink)] px-3 py-1.5 text-xs font-semibold disabled:opacity-50 transition border border-[var(--line)]"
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
                          takeover: 'Take over from Marts',
                          manual: 'Keep manual control',
                          resume: 'Return control to Marts',
                          close: 'Close negotiation',
                        } as Record<string, string>
                      )[action]
                    }
                  </button>
                ))}
              </div>

              {data.viewer === 'buyer' && negotiation.state === 'open' && (
                <form
                  className="mt-3 pt-3 border-t border-[var(--line)] space-y-2 text-xs"
                  onSubmit={(event) => {
                    payload(event);
                    void run(async () => {
                      await api.post(
                        `/api/v1/conversations/negotiations/${negotiation.id}/reviews`,
                        {
                          expected_epoch: negotiation.epoch,
                          consent_to_wait: true,
                        }
                      );
                    });
                  }}
                >
                  <label className="flex items-center gap-2 cursor-pointer font-medium text-[var(--ink)]">
                    <input type="checkbox" required className="rounded text-[var(--orange)]" />
                    <span>I agree to wait for the human seller to review this offer.</span>
                  </label>
                  <button
                    className="bg-[var(--action-bg)] text-[var(--action-text)] font-semibold px-3 py-1.5 rounded-lg text-xs disabled:opacity-50 transition"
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
                  className="bg-amber-500/10 border border-amber-500/20 rounded-xl p-3 text-xs space-y-2 mt-2"
                >
                  <p className="font-semibold text-amber-500">Seller review: {review.status}</p>
                  {review.approved_total_minor !== null && (
                    <p className="text-[var(--ink)] font-bold">
                      Approved Total: ₦{(review.approved_total_minor / 100).toFixed(2)} ·{' '}
                      {review.conditions}
                    </p>
                  )}
                  {review.status === 'pending' && data.viewer === 'seller' && (
                    <form
                      className="space-y-2 pt-2 border-t border-amber-500/20"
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
                          className="w-full rounded border border-[var(--line)] bg-[var(--surface)] p-1.5 mt-1"
                          name="total"
                          maxLength={30}
                          placeholder="e.g. 8500"
                          required
                        />
                      </label>
                      <label className="block">
                        Conditions
                        <input
                          className="w-full rounded border border-[var(--line)] bg-[var(--surface)] p-1.5 mt-1"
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
                        className="bg-[var(--action-bg)] text-[var(--action-text)] font-semibold px-3 py-1.5 rounded text-xs"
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
          /* Chat Stream */
          <>
            <div className={styles.chatHistory} aria-label="Conversation messages">
              {/* Pagination controls if needed */}
              {page > 1 && (
                <div className="flex justify-center pb-2">
                  <button
                    onClick={() => setPage((p) => p - 1)}
                    className="text-xs text-[var(--muted)] hover:text-[var(--ink)]"
                  >
                    &larr; Newer messages
                  </button>
                </div>
              )}

              <div className={styles.dateLabel}>STORE CONVERSATION · RECENT MESSAGES</div>
              <DisputeLinks items={data.item_disputes} merchant={data.viewer === 'seller'} />

              {data.messages.length === 0 && (
                <div className="text-center py-12 text-[var(--muted)] text-xs">
                  <span className="text-3xl block mb-2">👋</span>
                  No messages yet. Ask a question or make an offer to start bargaining!
                </div>
              )}

              {data.messages.map((m) => {
                const isSystem = m.author === 'system' || m.author === 'store_update';
                const isBuyer = m.author === 'buyer';
                const isSeller = m.author === 'seller';
                const isMarts = m.author === 'pricepal' || m.author === 'assistant';

                if (isSystem) {
                  return (
                    <div key={m.id} className="flex justify-center my-2 w-full">
                      <div className="bg-[var(--paper)] border border-[var(--line)] text-[var(--muted)] text-xs px-4 py-1.5 rounded-full flex items-center gap-2 max-w-lg text-center">
                        <span>ℹ️</span>
                        <span>{m.text}</span>
                      </div>
                    </div>
                  );
                }

                let authorLabel = 'Marts · automated';
                if (isBuyer) {
                  authorLabel = data.viewer === 'buyer' ? 'You' : data.buyer_name || 'Customer';
                } else if (isSeller) {
                  authorLabel =
                    data.viewer === 'seller' ? 'You · Merchant' : data.store_name || 'Merchant';
                }

                return (
                  <div
                    key={m.id}
                    className={`${styles.message} ${
                      isBuyer ? styles.messageBuyer : isSeller ? styles.messageSeller : ''
                    }`}
                  >
                    <div className={styles.messageAuthor}>{authorLabel}</div>
                    <div className={styles.messageText}>
                      <p className="whitespace-pre-wrap">{m.text}</p>

                      {m.assistant_status === 'queued' && (
                        <div className="mt-2 text-xs text-[var(--orange)] animate-pulse flex items-center gap-1.5">
                          <span className="animate-spin inline-block">⏳</span>
                          <span>Marts is reviewing your offer…</span>
                        </div>
                      )}

                      {/* Inline Proposed Deal Button */}
                      {m.assistant_action?.kind === 'summary' &&
                        m.assistant_action.offer_id &&
                        m.negotiation_id &&
                        data.viewer === 'buyer' && (
                          <div className="mt-3 pt-2.5 border-t border-[var(--line)]">
                            <button
                              aria-label={
                                data.is_guest
                                  ? 'Sign in to review this deal'
                                  : 'Review deal summary'
                              }
                              type="button"
                              className="w-full bg-[var(--action-bg)] text-[var(--action-text)] font-bold py-2 px-3 rounded-lg text-xs hover:brightness-110 transition flex items-center justify-center gap-2 cursor-pointer"
                              onClick={() => {
                                const matched = offersQuery.data?.items.find(
                                  (o) => o.id === m.assistant_action!.offer_id
                                );
                                if (matched) {
                                  void reviewDeal(matched);
                                } else {
                                  setSelected(m.negotiation_id!);
                                  setActiveTab('offers');
                                  setRequestedSummary({
                                    offerId: m.assistant_action!.offer_id!,
                                    negotiationId: m.negotiation_id!,
                                    requestKey: crypto.randomUUID(),
                                  });
                                }
                              }}
                            >
                              <span>
                                {data.is_guest
                                  ? 'Sign in to review this deal'
                                  : 'Review proposed deal'}
                              </span>
                            </button>
                          </div>
                        )}
                    </div>
                  </div>
                );
              })}

              {/* Inline Offer / Agreement Card in Chat Stream (Screenshots 1 & 3) */}
              {negotiation && (
                <>
                  {offersQuery.data?.agreement ? (
                    <section className={styles.chatOffer}>
                      <span className={styles.chatOfferEyebrow}>Deal accepted</span>
                      <h3 className={styles.chatOfferTitle}>{negotiation.product_name}</h3>
                      <p className={styles.chatOfferSubtitle}>
                        {offersQuery.data.agreement.terms.variant_name ||
                          negotiation.variant_name ||
                          'Standard'}{' '}
                        · {offersQuery.data.agreement.terms.quantity || negotiation.quantity}{' '}
                        {offersQuery.data.agreement.terms.unit_name ||
                          negotiation.unit_name ||
                          'item'}{' '}
                        · {money(offersQuery.data.agreement.total_minor)}
                      </p>
                      <Link className={styles.chatOfferButtonSecondary} href="/cart">
                        View accepted selection
                      </Link>
                      <p
                        className={styles.chatOfferNotes}
                        style={{ marginTop: '10px', marginBottom: 0 }}
                      >
                        Payment remains a separate step.
                      </p>
                    </section>
                  ) : offersQuery.data?.items?.[0] ? (
                    (() => {
                      const latestOffer = offersQuery.data.items[0];
                      const isExpired =
                        latestOffer.status === 'expired' || latestOffer.status === 'unavailable';
                      const qty = Number(latestOffer.terms.quantity || negotiation.quantity || 1);
                      const pricePerItem =
                        qty > 0
                          ? Math.round(latestOffer.total_minor / qty)
                          : latestOffer.total_minor;

                      if (data.viewer === 'seller') {
                        return (
                          <div className="bg-[var(--surface)] border border-[var(--line)] rounded-xl p-4 my-3 text-xs space-y-1.5 max-w-sm">
                            <strong className="text-[var(--ink)] block">
                              Buyer-facing offer: {money(latestOffer.total_minor)}
                            </strong>
                            <p className="text-[var(--muted)] m-0">
                              {latestOffer.terms.variant_name || 'Standard'} · {qty}{' '}
                              {latestOffer.terms.unit_name || 'item'} · expires{' '}
                              {formatOfferDate(latestOffer.expires_at)}. The buyer must review and
                              accept; you cannot accept for them.
                            </p>
                          </div>
                        );
                      }

                      return (
                        <section className={styles.chatOffer}>
                          <span className={styles.chatOfferEyebrow}>
                            {isExpired ? 'Expired offer' : 'YOUR CURRENT OFFER'}
                          </span>
                          <h3 className={styles.chatOfferTitle}>{negotiation.product_name}</h3>
                          <p className={styles.chatOfferSubtitle}>
                            {latestOffer.terms.variant_name ||
                              negotiation.variant_name ||
                              'Standard'}{' '}
                            · {qty} {latestOffer.terms.unit_name || negotiation.unit_name || 'item'}
                          </p>
                          <div className={styles.chatOfferPrice}>
                            {money(latestOffer.total_minor)}
                          </div>
                          <div className={styles.chatOfferNotes}>
                            <div>
                              {money(pricePerItem)} per {latestOffer.terms.unit_name || 'item'}
                            </div>
                            <div>Price valid until {formatOfferDate(latestOffer.expires_at)}.</div>
                            <div>
                              {latestOffer.terms.stock_policy === 'agreement_reservation'
                                ? 'Acceptance may reserve this quantity under the store’s stated reservation policy.'
                                : 'Payment secures stock.'}{' '}
                              Delivery is confirmed at checkout.
                            </div>
                          </div>
                          <button
                            type="button"
                            className={styles.chatOfferButton}
                            onClick={() => {
                              if (isExpired) {
                                setActiveTab('offers');
                              } else {
                                void reviewDeal(latestOffer);
                              }
                            }}
                          >
                            {isExpired
                              ? 'Ask for a new offer'
                              : data.is_guest
                                ? 'Sign in to review this deal'
                                : 'Review deal'}
                          </button>
                        </section>
                      );
                    })()
                  ) : null}
                </>
              )}

              <div ref={messagesEndRef} />
            </div>

            {/* Compose Area */}
            <div className={styles.chatCompose}>
              {/* Quick Suggestion Chips */}
              {isBuyer ? (
                <div className={styles.chatHints}>
                  {negotiation && (
                    <button
                      type="button"
                      className={styles.hintButton}
                      onClick={() => handleQuickSuggestion('What is your best price?')}
                    >
                      Ask about price
                    </button>
                  )}
                  <button
                    type="button"
                    className={styles.hintButton}
                    onClick={() => handleQuickSuggestion('Tell me more details about this product')}
                  >
                    Product details
                  </button>
                  <button
                    type="button"
                    className={styles.hintButton}
                    onClick={() => handleQuickSuggestion('Can I speak with the merchant directly?')}
                  >
                    Talk to merchant
                  </button>
                </div>
              ) : (
                <div className={styles.chatHints}>
                  <button
                    type="button"
                    className={styles.hintButton}
                    onClick={() => handleQuickSuggestion('What quantity are you looking to buy?')}
                  >
                    Ask quantity
                  </button>
                  <button
                    type="button"
                    className={styles.hintButton}
                    onClick={() =>
                      handleQuickSuggestion('I can offer a discount if you order today.')
                    }
                  >
                    Offer discount
                  </button>
                  <button
                    type="button"
                    className={styles.hintButton}
                    onClick={() =>
                      handleQuickSuggestion('The price listed is our best price for this unit.')
                    }
                  >
                    Best price
                  </button>
                </div>
              )}

              {/* Message Input Form */}
              <form
                className={styles.chatForm}
                onSubmit={(event) => {
                  const form = event.currentTarget;
                  const values = payload(event);
                  const text = pending.current?.text ?? String(values.get('text') ?? '').trim();
                  if (!text) return;

                  pending.current ??= {
                    client_id: crypto.randomUUID(),
                    text,
                    negotiation_id: messageNegotiation?.id ?? null,
                    expected_epoch: messageNegotiation?.epoch,
                  };
                  setHasPending(true);
                  void run(async () => {
                    try {
                      await api.post(`/api/v1/conversations/${ident}/messages`, pending.current);
                    } catch (error) {
                      const status = axios.isAxiosError(error) ? error.response?.status : undefined;
                      if (
                        status &&
                        status >= 400 &&
                        status < 500 &&
                        status !== 408 &&
                        status !== 429
                      ) {
                        pending.current = null;
                        setHasPending(false);
                        void thread.refetch();
                      }
                      throw error;
                    }
                    pending.current = null;
                    setHasPending(false);
                    form.reset();
                  });
                }}
              >
                <input
                  ref={textInputRef}
                  aria-label="Message"
                  name="text"
                  required
                  maxLength={8000}
                  disabled={hasPending}
                  placeholder={
                    isBuyer
                      ? messageNegotiation
                        ? 'Ask a question or make an offer…'
                        : 'Ask about this store or its products…'
                      : `Reply to customer ${data.buyer_name || 'Buyer'}…`
                  }
                  className={styles.chatInput}
                />
                <button
                  type="submit"
                  aria-label="Send message"
                  disabled={busy}
                  className={styles.chatSendButton}
                >
                  <SendIcon size={18} />
                </button>
              </form>

              <p className={styles.composeCaption}>
                {negotiation && !messageNegotiation
                  ? 'This negotiation is closed. New messages continue your store conversation. Start another negotiation for a new deal.'
                  : 'Messages alone never accept a deal or authorize a payment.'}
              </p>
            </div>
          </>
        )}

        {/* Start Negotiation Drawer on Another Product */}
        {data.viewer === 'buyer' && (
          <div className="border-t border-[var(--line)] p-4 bg-[var(--paper)]">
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
          <div
            role="status"
            className="px-4 py-2 bg-[var(--paper)] text-xs text-[var(--muted)] border-t border-[var(--line)]"
          >
            {message}
          </div>
        )}
      </section>

      {/* Right Column: Guide & Exploration */}
      <aside className={styles.guide}>
        <section className={styles.guideCard}>
          <span className={styles.guideEyebrow}>A CLEAR PATH TO A DEAL</span>
          <h2 className={styles.guideTitle}>
            A conversation.
            <br />
            Then clear terms.
          </h2>
          <ol className={styles.guideSteps}>
            <li>Choose the exact option and quantity.</li>
            <li>Ask questions or discuss a negotiable price.</li>
            <li>Review a structured offer summary.</li>
            <li>Explicitly accept, then check out.</li>
          </ol>
          <p className={styles.guideNote}>
            Delivery terms are acknowledged separately. Payment and any stock reservation follow the
            stated policy.
          </p>
          {negotiation ? (
            <Link href={`/product/${negotiation.product_id}`} className={styles.guideLink}>
              Review product &rarr;
            </Link>
          ) : data.viewer !== 'seller' ? (
            <Link href={`/store/${data.store_id}`} className={styles.guideLink}>
              Visit store &rarr;
            </Link>
          ) : null}
        </section>

        {data.viewer !== 'seller' && (
          <section className={styles.guideCard}>
            <h3 className={styles.exploreTitle}>Keep exploring this store</h3>
            <div className="space-y-1">
              {storeProducts.isLoading && (
                <div className="space-y-2 py-1" role="status" aria-label="Loading store items">
                  <SkeletonBar className="h-10 w-full rounded-lg" />
                  <SkeletonBar className="h-10 w-full rounded-lg" />
                </div>
              )}
              {storeProducts.data && storeProducts.data.length > 0
                ? storeProducts.data
                    .filter((p) => p.id !== negotiation?.product_id)
                    .slice(0, 5)
                    .map((prod) => {
                      const rawImg = prod.image_url || prod.images?.[0]?.url;
                      const prodImg = rawImg ? publicImagePath(rawImg) : null;
                      return (
                        <Link
                          key={prod.id}
                          href={`/product/${prod.id}`}
                          className={styles.productLink}
                        >
                          <div className={styles.productLinkImage}>
                            {prodImg ? (
                              <Image
                                src={prodImg}
                                alt={prod.name}
                                width={40}
                                height={40}
                                className="w-full h-full object-cover"
                                loader={publicImageLoader}
                              />
                            ) : (
                              <span>🛍️</span>
                            )}
                          </div>
                          <span className="truncate flex-1">{prod.name}</span>
                          <span className={styles.productLinkChevron}>&rarr;</span>
                        </Link>
                      );
                    })
                : !storeProducts.isLoading && (
                    <p className="text-xs text-[var(--muted)]">
                      No other published products in this store.
                    </p>
                  )}
            </div>
          </section>
        )}
      </aside>

      {/* Review your deal Modal (Screenshot 3) */}
      {reviewingOffer && (
        <Modal
          className={styles.modalOverlay}
          labelledBy="review-deal-modal-title"
          onDismiss={closeDeal}
          padding={16}
        >
          <div className={styles.modalCard} onClick={(e) => e.stopPropagation()}>
            <div className={styles.modalHeader}>
              <div>
                <h2 id="review-deal-modal-title" className={styles.modalTitle}>
                  Review your deal
                </h2>
                <p className={styles.modalSubtitle}>Check the exact selection before you agree.</p>
              </div>
              <button
                type="button"
                className={styles.modalCloseButton}
                onClick={closeDeal}
                aria-label="Close modal"
              >
                ✕
              </button>
            </div>

            {/* Deal Summary Box */}
            <section className={styles.dealSummaryBox}>
              <h3 className={styles.dealSummaryTitle}>{reviewingOffer.terms.product_name}</h3>
              <dl>
                <div className={styles.dealSummaryRow}>
                  <dt>Store</dt>
                  <dd>{data.store_name}</dd>
                </div>
                <div className={styles.dealSummaryRow}>
                  <dt>Option</dt>
                  <dd>{reviewingOffer.terms.variant_name || 'Standard'}</dd>
                </div>
                <div className={styles.dealSummaryRow}>
                  <dt>Quantity</dt>
                  <dd>
                    {reviewingOffer.terms.quantity} {reviewingOffer.terms.unit_name}
                  </dd>
                </div>
                <div className={styles.dealSummaryRow}>
                  <dt>Goods total</dt>
                  <dd>{money(reviewingOffer.total_minor)}</dd>
                </div>
              </dl>
              <p className={styles.dealConditionsNote}>
                {reviewingOffer.terms.conditions
                  ? `Conditions: ${reviewingOffer.terms.conditions}`
                  : 'No extra conditions.'}
              </p>
              <p className={styles.dealExpiryNote}>
                Valid until {formatOfferDate(reviewingOffer.expires_at)}. Delivery is not included
                in this goods total.
              </p>
            </section>

            {/* Stock Policy Callout */}
            <div className={styles.stockPolicyCallout}>
              {reviewingOffer.terms.stock_policy === 'agreement_reservation'
                ? `Accepting reserves this quantity for up to ${reviewingOffer.terms.reservation_minutes ?? 30} minutes. The reservation and price have separate expiry times.`
                : 'Acceptance does not reserve stock. Payment secures stock under the default policy.'}
            </div>

            {/* Acknowledgment Checkbox */}
            <label className={styles.dealAckLabel}>
              <input
                type="checkbox"
                id="deal-terms-ack"
                className={styles.dealAckCheckbox}
                checked={dealAck}
                disabled={acceptingDeal || Boolean(acceptedAgreement)}
                onChange={(e) => setDealAck(e.target.checked)}
              />
              <span>
                I have reviewed this summary and understand that delivery options, charges and
                timing are confirmed at checkout.
              </span>
            </label>

            {dealError && (
              <InlineAlert as="p" role="alert" className="text-xs text-red-400 font-semibold mb-3">
                {dealError}
              </InlineAlert>
            )}

            {/* Action Buttons */}
            <div className={styles.modalActions}>
              <button type="button" className={styles.modalSecondaryButton} onClick={closeDeal}>
                {acceptedAgreement ? 'Close' : 'Keep chatting'}
              </button>
              <button
                type="button"
                className={styles.modalPrimaryButton}
                disabled={!dealAck || acceptingDeal}
                onClick={handleAcceptDeal}
              >
                {acceptingDeal
                  ? 'Saving…'
                  : acceptedAgreement
                    ? 'Retry add to bag'
                    : 'Accept deal & add to bag'}
              </button>
            </div>
          </div>
        </Modal>
      )}
    </>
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
        className="text-xs font-semibold text-[var(--orange)] hover:underline flex items-center gap-1 cursor-pointer"
      >
        <span>
          {open ? '▲ Close product picker' : '▼ Negotiate another product from this merchant'}
        </span>
      </button>

      {open && (
        <form
          className="space-y-3 bg-[var(--surface)] rounded-xl border border-[var(--line)] p-4 mt-2"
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
          <h4 className="font-bold text-[var(--ink)] text-xs">Start New Product Negotiation</h4>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <CustomSelect
              label="Select Product"
              value={product?.id || ''}
              options={
                products.data?.map((p) => ({
                  value: p.id,
                  label: p.name,
                })) || []
              }
              onChange={(value) => {
                setProductId(value);
                setVariantId('');
                setUnitId('');
              }}
            />
            <label className="block text-[var(--muted)]">
              Variant:
              <CustomSelect
                value={variant?.id || ''}
                options={
                  product?.variants.map((v) => ({
                    value: v.id,
                    label: Object.values(v.attributes).join(' ') || 'Standard',
                  })) || []
                }
                onChange={(value) => {
                  setVariantId(value);
                  setUnitId('');
                }}
              />
            </label>
            <label className="block text-[var(--muted)]">
              Unit:
              <CustomSelect
                value={unit?.id || ''}
                options={
                  variant?.units.map((u) => ({
                    value: u.id,
                    label: u.name,
                  })) || []
                }
                onChange={(value) => setUnitId(value)}
              />
            </label>
          </div>

          <div className="flex items-center gap-3">
            <label className="text-xs text-[var(--muted)] flex items-center">
              Quantity:
              <input
                name="quantity"
                type="number"
                key={unit?.id}
                defaultValue={unit?.minimum_quantity || '1'}
                min={unit?.minimum_quantity || '1'}
                step={unit?.increment || '1'}
                className="rounded-lg border border-[var(--line)] bg-[var(--paper)] text-[var(--ink)] p-1.5 ml-2 w-20"
              />
            </label>
            <button
              type="submit"
              className="bg-[var(--action-bg)] text-[var(--action-text)] font-semibold text-xs px-4 py-2 rounded-lg hover:brightness-110 transition cursor-pointer"
            >
              Start Product Negotiation
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
