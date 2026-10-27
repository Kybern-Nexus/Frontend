'use client';

import React, { useState, useEffect, useId, FormEvent } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Send, ChevronRight, ArrowRight } from 'lucide-react';
import { ChatIcon } from '@/components/icon/FeedIcons';
import api from '@/config/axiosConfig';
import { useAuth } from '@/hooks/useAuth';
import { markConversationAsRead } from '@/hooks/useUnreadConversations';
import styles from './MerchantConversations.module.css';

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
  price_kobo?: number;
  negotiable?: boolean;
  thumbnail_url?: string;
  media?: { url: string }[];
  variants?: ProductVariant[];
  base_unit?: string;
}

export default function MerchantConversations() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const formClientId = useId();

  const [selectedThreadId, setSelectedThreadId] = useState<string>('');
  const [selectedVariant, setSelectedVariant] = useState<string>('');
  const [quantity, setQuantity] = useState<number>(1);
  const [inputMessage, setInputMessage] = useState<string>('');
  const [sending, setSending] = useState(false);

  // 1. Fetch current merchant store
  const storeQuery = useQuery({
    queryKey: ['store', user?.id],
    queryFn: async () => (await api.get<StoreData>('/api/v1/store/store')).data,
    retry: false,
    staleTime: 60000,
  });
  const store = storeQuery.data;

  // 2. Fetch conversation threads
  const threadsQuery = useQuery({
    queryKey: ['conversations', user?.id],
    queryFn: async () => (await api.get<{ items: Thread[] }>('/api/v1/conversations')).data.items,
    retry: false,
    staleTime: 10000,
  });
  const threads = threadsQuery.data || [];

  // Active thread ID: user selection, or first existing thread
  const activeThreadId = selectedThreadId || (threads.length > 0 ? threads[0].id : '');

  useEffect(() => {
    if (activeThreadId) {
      markConversationAsRead(activeThreadId);
    }
  }, [activeThreadId]);

  // 3. Fetch active conversation details if thread exists
  const detailQuery = useQuery({
    queryKey: ['conversation', activeThreadId],
    enabled: Boolean(activeThreadId),
    queryFn: async () =>
      (await api.get<ConversationDetail>(`/api/v1/conversations/${activeThreadId}`)).data,
    retry: false,
  });
  const conversation = detailQuery.data;

  // 4. Fetch store products for real context & right-hand rail
  const productsQuery = useQuery({
    queryKey: ['merchant-products', store?.id],
    enabled: Boolean(store?.id),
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
  const activeNegotiation = conversation?.negotiations?.[0];
  const activeProduct = activeNegotiation
    ? products.find((p) => p.id === activeNegotiation.product_id)
    : undefined;

  // Controller state: check active negotiation
  const isSellerControl = activeNegotiation?.controller === 'seller';

  // Toggle control handler
  const handleToggleControl = async () => {
    if (!activeNegotiation) return;
    const nextController = isSellerControl ? 'resume' : 'takeover';
    try {
      await api.post(`/api/v1/conversations/negotiations/${activeNegotiation.id}/control`, {
        action: nextController,
        expected_epoch: activeNegotiation.epoch,
      });
      await queryClient.invalidateQueries({ queryKey: ['conversation', activeThreadId] });
    } catch (err) {
      console.error('Failed to update control', err);
    }
  };

  // Send message handler
  const handleSendMessage = async (e: FormEvent) => {
    e.preventDefault();
    const text = inputMessage.trim();
    if (!text || sending || !activeThreadId) return;

    setSending(true);
    try {
      await api.post(`/api/v1/conversations/${activeThreadId}/messages`, {
        client_id: crypto.randomUUID(),
        text,
        negotiation_id: activeNegotiation?.id || null,
        expected_epoch: activeNegotiation?.epoch || null,
      });
      setInputMessage('');
      await queryClient.invalidateQueries({ queryKey: ['conversation', activeThreadId] });
    } catch (err) {
      console.error('Failed to send message', err);
    } finally {
      setSending(false);
    }
  };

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

      <div className={styles.conversationLayout}>
        {/* Left Column: Customers */}
        <aside className={styles.inboxSide}>
          <h2 className={styles.inboxTitle}>Customers</h2>
          <div className={styles.threadsList}>
            {threads.length > 0 ? (
              threads.map((t) => {
                const isActive = t.id === activeThreadId;
                const initials = t.buyer_name ? t.buyer_name[0].toUpperCase() : 'C';
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setSelectedThreadId(t.id)}
                    className={`${styles.threadLink} ${isActive ? styles.threadLinkActive : ''}`}
                  >
                    <span className={styles.threadAvatar}>{initials}</span>
                    <div className={styles.threadInfo}>
                      <span className={styles.threadName}>{t.buyer_name || 'Customer'}</span>
                      <span className={styles.threadStatus}>Ongoing conversation</span>
                    </div>
                  </button>
                );
              })
            ) : (
              <div className={styles.emptyInbox}>
                <p>No customer conversations yet.</p>
              </div>
            )}
          </div>
          <p className={styles.conversationSideNote}>
            Product discussions share this store relationship. Each deal has its own selection and
            terms.
          </p>
        </aside>

        {/* Center Column: Thread */}
        <section className={styles.thread}>
          {activeThreadId && conversation ? (
            <>
              {/* Header */}
              <div className={styles.threadHeader}>
                <div className={styles.threadHeaderMeta}>
                  <span className={styles.threadAvatar}>
                    {activeCustomerName ? activeCustomerName[0].toUpperCase() : 'C'}
                  </span>
                  <div>
                    <h3 className={styles.threadHeaderTitle}>{activeCustomerName}</h3>
                    <span className={styles.threadHeaderCaption}>
                      {isSellerControl
                        ? 'Merchant in control · Marts paused'
                        : 'Marts · automated store assistant'}
                    </span>
                  </div>
                </div>
                {activeNegotiation && (
                  <button
                    type="button"
                    onClick={handleToggleControl}
                    className={`${styles.btnTakeover} ${isSellerControl ? styles.btnTakeoverActive : ''}`}
                  >
                    {isSellerControl ? 'Resume Marts' : 'Take over'}
                  </button>
                )}
              </div>

              {/* Product context card (if negotiation has product) */}
              {activeProduct && (
                <>
                  <div className={styles.threadContext}>
                    {activeProduct.thumbnail_url || activeProduct.media?.[0]?.url ? (
                      <Image
                        src={activeProduct.thumbnail_url || activeProduct.media![0].url}
                        alt={activeProduct.name}
                        width={38}
                        height={38}
                        className={styles.productThumb}
                      />
                    ) : (
                      <div className="w-[38px] h-[38px] rounded-md bg-[var(--surface)] border border-[var(--line)] flex items-center justify-center text-xs text-[var(--muted)] flex-shrink-0">
                        📦
                      </div>
                    )}
                    <div className={styles.productInfo}>
                      <Link href={`/product/${activeProduct.id}`} className={styles.productTitle}>
                        {activeProduct.name}
                      </Link>
                      <div className={styles.productPrice}>
                        {activeProduct.price_kobo
                          ? `₦${(activeProduct.price_kobo / 100).toLocaleString('en-NG', { minimumFractionDigits: 2 })} per item`
                          : 'Custom price'}
                        {' · '}
                        {activeProduct.negotiable !== false ? 'Negotiable' : 'Fixed price'}
                      </div>
                    </div>
                  </div>

                  {/* Option & Quantity Selection */}
                  <div className={styles.conversationSelection}>
                    <label className={styles.selectionField}>
                      Option
                      <select
                        className={styles.selectionSelect}
                        value={selectedVariant}
                        onChange={(e) => setSelectedVariant(e.target.value)}
                      >
                        {activeProduct.variants && activeProduct.variants.length > 0 ? (
                          activeProduct.variants.map((v) => {
                            const label = Object.values(v.attributes).join(' · ') || 'Standard';
                            return (
                              <option key={v.id} value={label}>
                                {label}
                              </option>
                            );
                          })
                        ) : (
                          <option value="Default">Default</option>
                        )}
                      </select>
                    </label>

                    <label className={styles.selectionField}>
                      Quantity
                      <input
                        type="number"
                        min="1"
                        step="1"
                        value={quantity}
                        onChange={(e) =>
                          setQuantity(Math.max(1, parseInt(e.target.value, 10) || 1))
                        }
                        className={styles.selectionInput}
                      />
                    </label>

                    <span className={styles.selectionSubtext}>
                      Changing the selection replaces an unaccepted offer. Accepted cart terms stay
                      intact.
                    </span>
                  </div>
                </>
              )}

              {/* Chat History */}
              <div className={styles.chatHistory}>
                <div className={styles.dateLabel}>CONVERSATION</div>
                {conversation.messages && conversation.messages.length > 0 ? (
                  conversation.messages.map((msg) => {
                    const isBuyer = msg.author === 'buyer';
                    const isSeller = msg.author === 'seller';
                    let authorLabel = 'Marts · automated';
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
                    onClick={handleToggleControl}
                    className={`${styles.controlPill} ${isSellerControl ? styles.controlPillActive : ''}`}
                  >
                    {isSellerControl ? 'You are replying' : 'Take over to reply'}
                  </button>
                  <span>Control changes apply only to this product negotiation.</span>
                </div>

                <form onSubmit={handleSendMessage} className={styles.chatForm} id={formClientId}>
                  <input
                    type="text"
                    value={inputMessage}
                    onChange={(e) => setInputMessage(e.target.value)}
                    placeholder="Reply as the merchant…"
                    aria-label="Message"
                    maxLength={8000}
                    disabled={!isSellerControl}
                    className={styles.chatInput}
                  />
                  <button
                    type="submit"
                    disabled={!isSellerControl || !inputMessage.trim() || sending}
                    className={styles.btnSend}
                    aria-label="Send message"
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
              <h3 className={styles.emptyThreadTitle}>No conversation selected</h3>
              <p className={styles.emptyThreadText}>
                When customers contact your store or initiate offers on products, their
                conversations will appear here.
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
                  {item.thumbnail_url || item.media?.[0]?.url ? (
                    <Image
                      src={item.thumbnail_url || item.media![0].url}
                      alt={item.name}
                      width={36}
                      height={36}
                      className={styles.exploreProductImg}
                    />
                  ) : (
                    <div className="w-[36px] h-[36px] rounded-md bg-[var(--paper)] border border-[var(--line)] flex items-center justify-center text-xs flex-shrink-0">
                      📦
                    </div>
                  )}
                  <span className={styles.exploreProductName}>{item.name}</span>
                  <ChevronRight className={styles.exploreProductChevron} />
                </Link>
              ))
            ) : (
              <p className="text-xs text-[var(--muted)]">No other products published yet.</p>
            )}
          </section>
        </aside>
      </div>
    </div>
  );
}
