'use client';
import ProductImage from '@/components/media/product-image';
import { isAxiosError } from 'axios';
import { ChangeEvent, useRef, useState, useId } from 'react';
import Modal from './modal';
import NumberFormat from '../numberFormat';
import { X } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import api from '@/config/axiosConfig';
import { notify } from '@/lib/feedback';
import { useAuth } from '@/hooks/useAuth';
import { cartSession } from '@/lib/cart-session';

interface closeModalProps {
  closeModal?: () => void;
  storeId?: string;
  storeName?: string;
  productId?: string;
  variantId?: string;
  unitId?: string;
  title?: string;
  price?: string | number;
  imageUrl?: string;
  quantity?: string;
  unitName?: string;
}

interface FormData {
  price: number;
  description: string;
}

export default function MakeOfferModal({
  closeModal,
  storeId,
  storeName,
  productId,
  variantId,
  unitId,
  title,
  price,
  imageUrl,
  quantity = '1',
  unitName,
}: closeModalProps) {
  const router = useRouter();
  const cache = useQueryClient();
  const priceInputId = useId();
  const messageInputId = useId();
  const { user, isInitializing } = useAuth();
  const validSelection = Boolean(storeId && productId && variantId && unitId);
  const submitting = useRef(false);
  const conversation = useRef<string | null>(null);
  const negotiation = useRef<string | null>(null);
  const pending = useRef<{ client_id: string; text: string } | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [offerFrozen, setOfferFrozen] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [formData, setFormData] = useState<FormData>({
    price: 0,
    description: '',
  });

  const validPrice = formData.price > 0 && Number.isSafeInteger(formData.price * 100);

  // handle form change
  const handleChange = (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: name === 'price' ? Number(value) || 0 : value,
    }));
  };

  // form submission
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isInitializing || submitting.current || !validSelection || !validPrice) return;
    submitting.current = true;
    setIsLoading(true);
    setStatusMessage('Connecting with merchant & Marts…');

    try {
      if (!user) await cartSession('/api/v1/conversations/guest-session');
      if (!conversation.current) {
        conversation.current = (
          await api.post<{ id: string }>('/api/v1/conversations', { store_id: storeId })
        ).data.id;
      }
      if (!negotiation.current) {
        negotiation.current = (
          await api.post<{ id: string }>(
            `/api/v1/conversations/${conversation.current}/negotiations`,
            {
              product_id: productId,
              variant_id: variantId,
              unit_id: unitId,
              quantity,
            }
          )
        ).data.id;
      }
      if (!pending.current) {
        pending.current = {
          client_id: crypto.randomUUID(),
          text: `My total offer is ₦${formData.price.toLocaleString('en-NG')} for ${quantity} ${unitName || 'units'} of ${title || 'this product'}.${formData.description ? ' ' + formData.description : ''}`,
        };
      }
      setOfferFrozen(true);
      await api.post(`/api/v1/conversations/${conversation.current}/messages`, {
        ...pending.current,
        negotiation_id: negotiation.current,
      });
      const conversationId = conversation.current;
      const negotiationId = negotiation.current;
      void cache.invalidateQueries({ queryKey: ['conversations'] });
      void cache.invalidateQueries({ queryKey: ['conversations-unread'] });
      void cache.invalidateQueries({ queryKey: ['conversation', conversationId] });
      notify.success('Offer submitted! Redirecting to Marts conversation…');
      closeModal?.();
      const targetUrl = negotiationId
        ? `/messages?conversation_id=${conversationId}&negotiation_id=${negotiationId}`
        : `/messages?conversation_id=${conversationId}`;
      router.push(targetUrl);
    } catch (err: unknown) {
      if (isAxiosError(err) && err.response?.status === 401) {
        notify.info('Please sign in again to continue this conversation.');
        router.push('/login');
      } else {
        const errorDetail =
          'Could not confirm your offer. Retry to check the same submission, or open your messages before starting again.';
        notify.error(errorDetail);
        setStatusMessage(errorDetail);
      }
    } finally {
      submitting.current = false;
      setIsLoading(false);
    }
  };

  const formattedDisplayPrice = price
    ? typeof price === 'number'
      ? price.toLocaleString('en-NG')
      : isNaN(Number(price))
        ? price
        : Number(price).toLocaleString('en-NG')
    : '—';

  return (
    <Modal
      labelledBy="make-offer-title"
      onDismiss={() => closeModal?.()}
      className="bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 jakarta"
    >
      <div
        className="bg-[var(--surface)] text-[var(--ink)] border border-[var(--line)] rounded-2xl w-full max-w-[484px] max-h-[90vh] overflow-y-auto shadow-2xl flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[var(--line)]">
          <h2 id="make-offer-title" className="text-lg font-bold text-[var(--ink)]">
            Make an Offer
          </h2>
          <button
            type="button"
            aria-label="Close offer dialog"
            onClick={closeModal}
            className="p-1.5 rounded-lg text-[var(--muted)] hover:text-[var(--ink)] hover:bg-[var(--peach)]/40 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Product info banner */}
        <div className="flex items-center gap-4 px-6 py-4 border-b border-[var(--line)] bg-[var(--peach)]/20">
          {imageUrl ? (
            <div className="w-18 h-18 rounded-xl overflow-hidden shrink-0 border border-[var(--line)] bg-[var(--surface)]">
              <ProductImage source={imageUrl} name={title || 'Product'} />
            </div>
          ) : (
            <div className="w-18 h-18 rounded-xl border border-[var(--line)] bg-[var(--surface)] flex items-center justify-center text-xs text-[var(--muted)] shrink-0">
              No image
            </div>
          )}
          <div className="min-w-0 flex-1">
            <h3 className="text-sm font-semibold text-[var(--ink)] line-clamp-2">
              {title || 'Product unavailable'}
            </h3>
            <p className="text-lg font-bold text-[var(--orange)] mt-0.5">
              &#8358;{formattedDisplayPrice}
            </p>
            <p className="text-xs text-[var(--muted)] mt-0.5 truncate">
              {storeName || 'Store unavailable'}
            </p>
          </div>
        </div>

        {/* Form */}
        <form className="px-6 py-5 space-y-4" onSubmit={handleSubmit}>
          <fieldset disabled={isLoading || offerFrozen} className="space-y-4">
            {/* Offer price input */}
            <div>
              <label
                htmlFor={priceInputId}
                className="block text-xs font-semibold text-[var(--ink)] mb-1.5"
              >
                Total offer for {quantity} {unitName || 'units'}
              </label>
              <div className="relative overflow-hidden border border-[var(--line)] focus-within:border-[var(--orange)] rounded-xl bg-[var(--surface)] transition-colors">
                <div className="absolute inset-y-0 left-0 w-10 justify-center bg-[var(--peach)]/30 border-r border-[var(--line)] flex items-center pointer-events-none">
                  <span className="text-sm font-bold text-[var(--ink)]">&#8358;</span>
                </div>
                <NumberFormat
                  id={priceInputId}
                  name="price"
                  value={formData.price}
                  placeholder="e.g. 10,000"
                  className="h-11 w-full pl-12 pr-3 bg-transparent text-[var(--ink)] text-sm font-semibold placeholder:text-[var(--muted)]/50"
                  onChange={(value) =>
                    setFormData((prev) => ({
                      ...prev,
                      price: value ?? 0,
                    }))
                  }
                />
              </div>
              <p className="text-[11px] text-[var(--muted)] mt-1.5">
                Your selected store may use{' '}
                <span className="font-semibold text-[var(--ink)]">Marts</span>
              </p>
            </div>

            {/* Message / Note */}
            <div>
              <label
                htmlFor={messageInputId}
                className="block text-xs font-semibold text-[var(--ink)] mb-1.5"
              >
                Message (optional)
              </label>
              <textarea
                id={messageInputId}
                name="description"
                maxLength={3000}
                rows={3}
                placeholder="Add a note to the seller"
                value={formData.description}
                onChange={handleChange}
                className="w-full px-3 py-2.5 rounded-xl border border-[var(--line)] bg-[var(--surface)] text-[var(--ink)] text-sm placeholder:text-[var(--muted)]/50 focus:border-[var(--orange)] focus:outline-none transition-colors resize-none"
              />
            </div>
          </fieldset>

          {statusMessage && (
            <p
              role="status"
              className="text-xs text-[var(--orange)] bg-[var(--peach)]/30 border border-[var(--line)] px-3 py-2 rounded-lg"
            >
              {statusMessage}
            </p>
          )}

          <div className="pt-2 space-y-2.5">
            <button
              type="submit"
              disabled={isInitializing || isLoading || !validSelection || !validPrice}
              className="w-full h-11 rounded-xl bg-[var(--orange)] hover:bg-[var(--orange-hover)] text-white font-bold text-sm transition-all disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer shadow-xs flex items-center justify-center"
            >
              {isInitializing ? 'Checking session…' : isLoading ? 'Submitting…' : 'Submit Offer'}
            </button>
            <button
              type="button"
              onClick={() => {
                closeModal?.();
                router.push(storeId ? `/messages?store_id=${storeId}` : '/messages');
              }}
              className="w-full text-center text-xs text-[var(--muted)] hover:text-[var(--orange)] hover:underline transition-colors block py-1 cursor-pointer"
            >
              Or enter conversation with {storeName || 'store'} directly
            </button>
          </div>
        </form>
      </div>
    </Modal>
  );
}
