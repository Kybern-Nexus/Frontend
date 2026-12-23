'use client';

import { InlineAlert } from '@/components/ui/inline-alert';
import { PageLoadingSkeleton } from '@/components/ui/loading-skeletons';
import DisputeLinks, { type DisputeLink } from '@/components/commerce/dispute-links';

import React, { useState, useId, useEffect, FormEvent } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Send, ChevronRight, ArrowRight, ArrowLeft } from 'lucide-react';
import { ChatIcon } from '@/components/icon/FeedIcons';
import { useConversationSocket } from '@/hooks/useConversationSocket';
import api from '@/config/axiosConfig';
import { useAuth } from '@/hooks/useAuth';
import { isAxiosError } from 'axios';
import { publicImagePath, publicImageLoader } from '@/components/media/product-image';
import { markConversationAsRead } from '@/hooks/useUnreadConversations';
import { formatChatTimestamp, formatThreadPreview } from '@/lib/chat-preview';
import styles from './MerchantConversations.module.css';
import CustomSelect from '../ui/customSelect';

interface StoreData {
  id: string;
  store_name: string;
  logo_url?: string;
}

interface Thread {
  id: string;
  store_id: string;
  buyer_id: string;
  store_name: string;
  buyer_name: string;
  created_at: string;
  unread?: boolean;
  unread_messages_count?: number;
  last_message_preview?: string | null;
  last_message_at?: string | null;
  last_message_author?: string | null;
}

interface ConversationMessage {
  id: string;
  author: 'buyer' | 'seller' | 'assistant' | 'system' | string;
  text: string;
  negotiation_id: string | null;
  created_at?: string;
}

interface Review {
  id: string;
  status: string;
  approved_total_minor: number | null;
  conditions: string | null;
}

interface Negotiation {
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
}

interface ConversationDetail {
  item_disputes?: DisputeLink[];
  id: string;
  store_id: string;
  buyer_id: string;
  store_name: string;
  buyer_name: string;
  viewer: 'buyer' | 'seller';
  store_availability: {
    merchant_presence: string;
    accepting_orders: boolean;
  };
  messages: ConversationMessage[];
  negotiations: Negotiation[];
}

interface ProductVariant {
  id: string;
  attributes: Record<string, string>;
  active?: boolean;
}

interface CatalogProductItem {
  id: string;
  name: string;
  state?: string;
  asking_price_minor?: number;
  price_basis_quantity?: string;
  negotiable?: boolean;
  image_url?: string;
  images?: { url: string }[];
  variants?: ProductVariant[];
  base_unit?: string;
}

export default function MerchantConversations() {
  const { user } = useAuth();
  return <MerchantConversationWorkspace key={user?.id || 'signed-out'} />;
}

function MerchantConversationWorkspace() {
  const { user, isInitializing } = useAuth();
  const merchant = user?.role === 'MERCHANT' && !isInitializing;
  const queryClient = useQueryClient();
  const formClientId = useId();

  const [selectedThreadId, setSelectedThreadId] = useState<string>('');
  const [mobileThreadOpen, setMobileThreadOpen] = useState(false);
  const [selectedNegotiationId, setSelectedNegotiationId] = useState('');
  const [error, setError] = useState('');
  const [controlling, setControlling] = useState(false);
  const [pendingMessage, setPendingMessage] = useState<{
    userId: string;
    threadId: string;
    body: {
      client_id: string;
      text: string;
      negotiation_id: string | null;
      expected_epoch: number | null;
    };
  } | null>(null);
  const [inputMessage, setInputMessage] = useState<string>('');
  const [sending, setSending] = useState(false);

  // 1. Fetch current merchant store
  const storeQuery = useQuery({
    queryKey: ['merchant-conversation-store', user?.id],
    enabled: merchant,
    queryFn: async () => (await api.get<{ data: StoreData }>('/api/v1/store/store')).data.data,
    retry: false,
    staleTime: 60000,
  });
  const store = storeQuery.data;

  // 2. Fetch conversation threads
  const threadsQuery = useQuery({
    queryKey: ['conversations', user?.id, 'seller'],
    enabled: merchant,
    queryFn: async () =>
      (await api.get<{ items: Thread[] }>('/api/v1/conversations', { params: { role: 'seller' } }))
        .data.items,
    retry: false,
    staleTime: 10000,
  });
  const threads = threadsQuery.data || [];

  // Active thread ID: only open a conversation when explicitly selected
  const activeThreadId = threads.some((thread) => thread.id === selectedThreadId)
    ? selectedThreadId
    : '';

  // Real-time WebSocket updates for the active seller conversation
  useConversationSocket(activeThreadId, merchant && Boolean(activeThreadId));

  // 3. Fetch active conversation details if thread exists
  const detailQuery = useQuery({
    queryKey: ['merchant-conversation', user?.id, activeThreadId],
    enabled: merchant && Boolean(activeThreadId),
    queryFn: async () =>
      (await api.get<ConversationDetail>(`/api/v1/conversations/${activeThreadId}`)).data,
    retry: false,
  });
  const conversation = detailQuery.data;
  const visibleMessageCount = conversation?.messages.length;
  useEffect(() => {
    if (!activeThreadId || visibleMessageCount === undefined) return;
    let active = true;
    void markConversationAsRead(activeThreadId).then(() => {
      if (!active) return;
      void queryClient.invalidateQueries({ queryKey: ['conversations', user?.id, 'seller'] });
      void queryClient.invalidateQueries({ queryKey: ['conversations-unread'] });
    });
    return () => {
      active = false;
    };
  }, [activeThreadId, visibleMessageCount, queryClient, user?.id]);

  // 4. Fetch store products for real context & right-hand rail
  const productsQuery = useQuery({
    queryKey: ['merchant-conversation-products', user?.id, store?.id],
    enabled: merchant && Boolean(store?.id),
    queryFn: async () => {
      const res = await api.get<{ items: CatalogProductItem[] }>(
        '/api/v1/catalog/merchant/products',
        {
          params: { page: 1, size: 20 },
        }
      );
      return res.data.items || [];
    },
    retry: false,
    staleTime: 60000,
  });
  const products = productsQuery.data || [];

  // Determine active negotiation & active product
  const activeNegotiation = conversation?.negotiations.find(
    (item) => item.id === selectedNegotiationId
  );
  const activeProduct = activeNegotiation
    ? products.find((p) => p.id === activeNegotiation.product_id)
    : undefined;

  // Controller state: check active negotiation
  const messageNegotiation = activeNegotiation?.state === 'open' ? activeNegotiation : null;
  const isSellerControl = messageNegotiation?.controller === 'seller';
  const canReply = !messageNegotiation || isSellerControl;

  // Toggle control handler
  const handleToggleControl = async () => {
    if (!messageNegotiation || controlling || pendingMessage) return;
    setControlling(true);
    setError('');
    const nextController = isSellerControl ? 'resume' : 'takeover';
    try {
      await api.post(`/api/v1/conversations/negotiations/${messageNegotiation.id}/control`, {
        action: nextController,
        expected_epoch: messageNegotiation.epoch,
      });
      await queryClient.invalidateQueries({
        queryKey: ['merchant-conversation', user?.id, activeThreadId],
      });
    } catch {
      setError('Unable to change control. Refresh the conversation before trying again.');
      void detailQuery.refetch();
    } finally {
      setControlling(false);
    }
  };

  // Send message handler
  const handleSendMessage = async (e: FormEvent) => {
    e.preventDefault();
    const text = inputMessage.trim();
    if (!text || sending || !activeThreadId) return;

    if (
      pendingMessage &&
      (pendingMessage.userId !== user?.id || pendingMessage.threadId !== activeThreadId)
    )
      return;
    const command = pendingMessage || {
      userId: user!.id,
      threadId: activeThreadId,
      body: {
        client_id: crypto.randomUUID(),
        text,
        negotiation_id: messageNegotiation?.id ?? null,
        expected_epoch: messageNegotiation?.epoch ?? null,
      },
    };
    setPendingMessage(command);
    setSending(true);
    setError('');
    try {
      await api.post(`/api/v1/conversations/${command.threadId}/messages`, command.body);
      setPendingMessage(null);
      setInputMessage('');
      void queryClient.invalidateQueries({
        queryKey: ['merchant-conversation', user?.id, activeThreadId],
      });
    } catch (err) {
      const status = isAxiosError(err) ? err.response?.status : undefined;
      if (status && status >= 400 && status < 500 && status !== 408 && status !== 429) {
        setPendingMessage(null);
        setError('Message was not accepted. Refresh the conversation and review your reply.');
        void detailQuery.refetch();
      } else {
        setError('Delivery is not confirmed. Retry this same message to check safely.');
      }
    } finally {
      setSending(false);
    }
  };

  if (isInitializing)
    return <PageLoadingSkeleton variant="workspace" label="Loading store conversations…" />;
  if (!merchant)
    return (
      <div>
        <h1>Merchant access required</h1>
        <Link href="/login">Sign in with your merchant account</Link>
      </div>
    );

  const activeCustomerName = conversation?.buyer_name || 'Customer';
  const otherProducts = activeProduct
    ? products.filter((p) => p.id !== activeProduct.id)
    : products;

  return (
    <div className={styles.conversationsContainer}>
      <div className={styles.pageTop}>
        <div>
          <h1 className={styles.pageTitle}>Store conversations</h1>
          <p className={styles.pageSubheading}>Reply, take control and review exact terms.</p>
        </div>
      </div>

      {error && (
        <InlineAlert as="p" role="alert">
          {error}
        </InlineAlert>
      )}
      {storeQuery.isError && (
        <InlineAlert as="p" role="alert">
          Unable to load your store.{' '}
          <button type="button" onClick={() => void storeQuery.refetch()}>
            Retry store
          </button>
        </InlineAlert>
      )}
      {threadsQuery.isError && (
        <InlineAlert as="p" role="alert">
          Unable to load conversations.{' '}
          <button type="button" onClick={() => void threadsQuery.refetch()}>
            Retry conversations
          </button>
        </InlineAlert>
      )}
      {detailQuery.isError && (
        <InlineAlert as="p" role="alert">
          Unable to load this conversation.{' '}
          <button type="button" onClick={() => void detailQuery.refetch()}>
            Retry conversation
          </button>
        </InlineAlert>
      )}
      <div
        className={`${styles.conversationLayout} ${mobileThreadOpen ? styles.mobileThreadOpen : ''}`}
      >
        {/* Left Column: Customers */}
        <aside className={styles.inboxSide}>
          <h2 className={styles.inboxTitle}>Customers</h2>
          <div className={styles.threadsList}>
            {threads.length > 0 ? (
              threads.map((t) => {
                const isActive = t.id === activeThreadId;
                const initials = t.buyer_name ? t.buyer_name[0].toUpperCase() : 'C';
                const unreadCount = t.unread_messages_count ?? (t.unread ? 1 : 0);
                const timeLabel = formatChatTimestamp(t.last_message_at || t.created_at);
                const previewText = formatThreadPreview(
                  t.last_message_preview,
                  t.last_message_author,
                  'seller'
                );
                return (
                  <button
                    key={t.id}
                    type="button"
                    disabled={sending || Boolean(pendingMessage)}
                    onClick={() => {
                      setSelectedThreadId(t.id);
                      setMobileThreadOpen(true);
                      setSelectedNegotiationId('');
                      setInputMessage('');
                      setError('');
                    }}
                    className={`${styles.threadLink} ${isActive ? styles.threadLinkActive : ''}`}
                  >
                    <span className={styles.threadAvatar}>{initials}</span>
                    <div className={`${styles.threadInfo} flex-1 min-w-0`}>
                      <div className="flex items-center justify-between gap-2">
                        <span className={styles.threadName}>{t.buyer_name || 'Customer'}</span>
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
                        <span className={`${styles.threadStatus} truncate block`}>
                          {previewText}
                        </span>
                        {unreadCount > 0 && (
                          <span className="inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full bg-[var(--orange)] text-white text-[10px] font-bold leading-none shrink-0">
                            {unreadCount > 99 ? '99+' : unreadCount}
                          </span>
                        )}
                      </div>
                    </div>
                  </button>
                );
              })
            ) : (
              <div className={styles.emptyInbox}>
                <p>
                  {threadsQuery.isPending
                    ? 'Loading conversations…'
                    : threadsQuery.isError
                      ? 'Conversations unavailable.'
                      : 'No customer conversations yet.'}
                </p>
              </div>
            )}
          </div>
          <p className={styles.conversationSideNote}>
            Showing up to 20 recent customer conversations. Product discussions share this store
            relationship; each deal keeps its own terms.
          </p>
        </aside>

        {/* Center Column: Thread */}
        <section className={styles.thread}>
          {activeThreadId && conversation ? (
            <>
              {/* Header */}
              <div className={styles.threadHeader}>
                <div className={styles.threadHeaderMeta}>
                  <button
                    type="button"
                    aria-label="Back to customers"
                    onClick={() => setMobileThreadOpen(false)}
                    className={styles.mobileBackBtn}
                  >
                    <ArrowLeft size={18} />
                  </button>
                  <span className={styles.threadAvatar}>
                    {activeCustomerName ? activeCustomerName[0].toUpperCase() : 'C'}
                  </span>
                  <div>
                    <h3 className={styles.threadHeaderTitle}>{activeCustomerName}</h3>
                    <span className={styles.threadHeaderCaption}>
                      {activeNegotiation && !messageNegotiation
                        ? 'Closed negotiation · store conversation remains open'
                        : isSellerControl
                          ? 'Merchant in control · Marts paused'
                          : activeNegotiation?.pricepal_can_act
                            ? 'Marts can assist with this negotiation'
                            : 'Choose a negotiation to review control'}
                    </span>
                  </div>
                </div>
                {activeNegotiation && (
                  <button
                    type="button"
                    disabled={!messageNegotiation || controlling || Boolean(pendingMessage)}
                    onClick={handleToggleControl}
                    className={`${styles.btnTakeover} ${isSellerControl ? styles.btnTakeoverActive : ''}`}
                  >
                    {isSellerControl ? 'Resume Marts' : 'Take over'}
                  </button>
                )}
              </div>

              <label className={styles.selectionField}>
                Product negotiation
                <CustomSelect
                  value={activeNegotiation?.id || ''}
                  disabled={sending || Boolean(pendingMessage) || controlling}
                  onChange={(value) => setSelectedNegotiationId(value)}
                  options={[
                    {
                      value: '',
                      label: 'Choose a recent negotiation',
                    },
                    ...conversation.negotiations.map((item) => ({
                      value: item.id,
                      label: `${item.product_name} · ${item.variant_name} · ${item.quantity} ${item.unit_name} · ${item.state}`,
                    })),
                  ]}
                />
              </label>
              {activeNegotiation && !activeProduct && (
                <p role="status">
                  {activeNegotiation.product_name} · {activeNegotiation.variant_name} ·{' '}
                  {activeNegotiation.quantity} {activeNegotiation.unit_name}. Product preview is
                  unavailable in the loaded catalog.
                </p>
              )}
              {activeNegotiation && (
                <Link
                  className={styles.guideLink}
                  href={`/messages?conversation_id=${activeThreadId}&negotiation_id=${activeNegotiation.id}`}
                >
                  Review offers and seller requests →
                </Link>
              )}
              {/* Product context card (if negotiation has product) */}
              {activeProduct && (
                <>
                  <div className={styles.threadContext}>
                    {(() => {
                      const raw = activeProduct.image_url || activeProduct.images?.[0]?.url;
                      const src = raw ? publicImagePath(raw) : null;
                      return src ? (
                        <Image
                          src={src}
                          alt={activeProduct.name}
                          width={38}
                          height={38}
                          className={styles.productThumb}
                          loader={publicImageLoader}
                        />
                      ) : (
                        <div className="w-[38px] h-[38px] rounded-md bg-[var(--surface)] border border-[var(--line)] flex items-center justify-center text-xs text-[var(--muted)] flex-shrink-0">
                          📦
                        </div>
                      );
                    })()}
                    <div className={styles.productInfo}>
                      <Link href={`/product/${activeProduct.id}`} className={styles.productTitle}>
                        {activeProduct.name}
                      </Link>
                      <div className={styles.productPrice}>
                        {activeProduct.asking_price_minor
                          ? `₦${(activeProduct.asking_price_minor / 100).toLocaleString('en-NG', { minimumFractionDigits: 2 })} per ${activeProduct.price_basis_quantity || '1'} ${activeProduct.base_unit || 'unit'}`
                          : 'Custom price'}
                        {' · '}
                        {activeProduct.negotiable !== false ? 'Negotiable' : 'Fixed price'}
                      </div>
                    </div>
                  </div>

                  <div className={styles.conversationSelection}>
                    <label className={styles.selectionField}>
                      Option
                      <input
                        className={styles.selectionInput}
                        readOnly
                        value={activeNegotiation?.variant_name || ''}
                      />
                    </label>
                    <label className={styles.selectionField}>
                      Quantity
                      <input
                        className={styles.selectionInput}
                        readOnly
                        value={`${activeNegotiation?.quantity || ''} ${activeNegotiation?.unit_name || ''}`}
                      />
                    </label>
                    <span className={styles.selectionSubtext}>
                      Recorded negotiation selection. These fields do not change the offer.
                    </span>
                  </div>
                </>
              )}

              {/* Chat History */}
              <div className={styles.chatHistory}>
                <DisputeLinks items={conversation.item_disputes} merchant={true} />
                <div className={styles.dateLabel}>RECENT MESSAGES · UP TO 50</div>
                {conversation.messages && conversation.messages.length > 0 ? (
                  conversation.messages.map((msg) => {
                    const isBuyer = msg.author === 'buyer';
                    const isSeller = msg.author === 'seller';
                    let authorLabel =
                      msg.author === 'system' ? 'System update' : 'Marts · automated';
                    if (isBuyer) authorLabel = conversation.buyer_name || 'Customer';
                    if (isSeller) authorLabel = 'You · Merchant';

                    let messageClass = styles.message;
                    if (isBuyer) messageClass = `${styles.message} ${styles.messageBuyer}`;
                    if (isSeller) messageClass = `${styles.message} ${styles.messageSeller}`;

                    return (
                      <div key={msg.id} className={messageClass}>
                        <span className={styles.messageAuthor}>{authorLabel}</span>
                        <div className={styles.messageText}>{msg.text}</div>
                      </div>
                    );
                  })
                ) : (
                  <div className="text-center py-12 text-xs text-[var(--muted)]">
                    No messages in this conversation yet.
                  </div>
                )}
              </div>

              {/* Compose Bar */}
              <div className={styles.chatCompose}>
                <div className={styles.sellerControls}>
                  <button
                    type="button"
                    disabled={!messageNegotiation || controlling || Boolean(pendingMessage)}
                    onClick={handleToggleControl}
                    className={`${styles.controlPill} ${isSellerControl ? styles.controlPillActive : ''}`}
                  >
                    {!messageNegotiation
                      ? 'Store conversation'
                      : isSellerControl
                        ? 'You are replying'
                        : 'Take over to reply'}
                  </button>
                  <span>
                    {activeNegotiation && !messageNegotiation
                      ? 'New messages continue the store conversation, outside this closed negotiation.'
                      : 'Control changes apply only to this product negotiation.'}
                  </span>
                </div>

                <form onSubmit={handleSendMessage} className={styles.chatForm} id={formClientId}>
                  <input
                    type="text"
                    value={inputMessage}
                    onChange={(e) => setInputMessage(e.target.value)}
                    placeholder="Reply as the merchant…"
                    aria-label="Message"
                    maxLength={8000}
                    disabled={!canReply || Boolean(pendingMessage) || sending}
                    className={styles.chatInput}
                  />
                  <button
                    type="submit"
                    disabled={(!canReply && !pendingMessage) || !inputMessage.trim() || sending}
                    className={styles.btnSend}
                    aria-label={pendingMessage ? 'Retry message' : 'Send message'}
                  >
                    <Send className="w-4 h-4" />
                  </button>
                </form>
                <p className={styles.composeCaption}>
                  Messages alone never accept a deal or authorize a payment.
                </p>
              </div>
            </>
          ) : (
            <div className={styles.emptyThread}>
              <ChatIcon size={40} className="w-10 h-10 text-[var(--muted)] opacity-40 mb-2" />
              <h3 className={styles.emptyThreadTitle}>Select a conversation</h3>
              <p className={styles.emptyThreadText}>
                Click a customer on the left to open and review their conversation.
              </p>
            </div>
          )}
        </section>

        {/* Right Column: Guide & Products */}
        <aside className={styles.conversationGuide}>
          <section className={styles.guideCard}>
            <span className={styles.guideEyebrow}>A CLEAR PATH TO A DEAL</span>
            <h2 className={styles.guideTitle}>
              A conversation.
              <br />
              Then clear terms.
            </h2>
            <ol className={styles.guideList}>
              <li>Choose the exact option and quantity.</li>
              <li>Ask questions or discuss a negotiable price.</li>
              <li>Review a structured offer summary.</li>
              <li>Explicitly accept, then check out.</li>
            </ol>
            <p className={styles.guideParagraph}>
              Delivery terms are acknowledged separately. Payment and any stock reservation follow
              the stated policy.
            </p>
            {activeProduct && (
              <Link href={`/product/${activeProduct.id}`} className={styles.guideLink}>
                Review product <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            )}
          </section>

          <section className={styles.guideCard}>
            <h3 className={styles.exploreTitle}>Keep exploring this store</h3>
            {otherProducts.length > 0 ? (
              otherProducts.slice(0, 3).map((item) => (
                <Link
                  key={item.id}
                  href={`/product/${item.id}`}
                  className={styles.exploreProductLink}
                >
                  {(() => {
                    const raw = item.image_url || item.images?.[0]?.url;
                    const src = raw ? publicImagePath(raw) : null;
                    return src ? (
                      <Image
                        src={src}
                        alt={item.name}
                        width={36}
                        height={36}
                        className={styles.exploreProductImg}
                        loader={publicImageLoader}
                      />
                    ) : (
                      <div className="w-[36px] h-[36px] rounded-md bg-[var(--paper)] border border-[var(--line)] flex items-center justify-center text-xs flex-shrink-0">
                        📦
                      </div>
                    );
                  })()}
                  <span className={styles.exploreProductName}>{item.name}</span>
                  <ChevronRight className={styles.exploreProductChevron} />
                </Link>
              ))
            ) : (
              <p className="text-xs text-[var(--muted)]">
                {productsQuery.isPending
                  ? 'Loading product previews…'
                  : productsQuery.isError
                    ? 'Product previews unavailable.'
                    : 'No product previews in the loaded catalog.'}
              </p>
            )}
          </section>
        </aside>
      </div>
    </div>
  );
}
