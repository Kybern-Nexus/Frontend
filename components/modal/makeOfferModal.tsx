'use client';
import ProductImage from '@/components/media/product-image';
import { isAxiosError } from 'axios';

import { ChangeEvent, useEffect, useRef, useState } from 'react';
import Label from '../form/label';
import NumberFormat from '../numberFormat';
import TextArea from '../form/textarea';
import Btn from '../button/btn';

import { useRouter } from 'next/navigation';
import api from '@/config/axiosConfig';
import { toast } from 'react-toastify';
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

  const modalRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (modalRef.current && !modalRef.current.contains(event.target as Node)) {
        closeModal?.();
      }
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') closeModal?.();
    };
    document.addEventListener('keydown', escape);
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', escape);
    };
  }, [closeModal]);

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
    if (
      isInitializing ||
      submitting.current ||
      !validSelection ||
      formData.price <= 0 ||
      !Number.isSafeInteger(formData.price * 100)
    )
      return;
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
      toast.success('Offer submitted! Redirecting to Marts conversation…');
      closeModal?.();
      const targetUrl = negotiationId
        ? `/messages?conversation_id=${conversationId}&negotiation_id=${negotiationId}`
        : `/messages?conversation_id=${conversationId}`;
      router.push(targetUrl);
    } catch (err: unknown) {
      if (isAxiosError(err) && err.response?.status === 401) {
        toast.info('Please sign in again to continue this conversation.');
        router.push('/login');
      } else {
        const errorDetail =
          'Could not confirm your offer. Retry to check the same submission, or open your messages before starting again.';
        toast.error(errorDetail);
        setStatusMessage(errorDetail);
      }
    } finally {
      submitting.current = false;
      setIsLoading(false);
    }
  };
  return (
    <div className="fixed inset-0 flex items-center justify-center bg-black/40 z-50 backdrop-blur-[1px] jakarta leading-[120%]">
      <div
        ref={modalRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="make-offer-title"
        className="bg-white rounded-[18px] w-[484px] max-h-[90vh] overflow-y-auto"
      >
        {/* title */}
        <div className="bg-(--gray-50) flex items-center justify-between px-6 py-3">
          <h2 id="make-offer-title" className="text-[24px] font-[600] text-(--gray-800)">
            Make an Offer
          </h2>
          {/* closing modal */}
          <button
            type="button"
            aria-label="Close offer dialog"
            onClick={closeModal}
            className="cursor-pointer"
          >
            <svg
              width="32"
              height="32"
              viewBox="0 0 32 32"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                d="M12.2266 19.7732L19.7732 12.2266"
                stroke="#606060"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M19.7732 19.7732L12.2266 12.2266"
                stroke="#606060"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M12.0003 29.3327H20.0003C26.667 29.3327 29.3337 26.666 29.3337 19.9993V11.9993C29.3337 5.33268 26.667 2.66602 20.0003 2.66602H12.0003C5.33366 2.66602 2.66699 5.33268 2.66699 11.9993V19.9993C2.66699 26.666 5.33366 29.3327 12.0003 29.3327Z"
                stroke="#606060"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
        </div>
        {/* image section */}
        <div className="flex items-center gap-[12px] px-6 py-4">
          {imageUrl ? (
            <div className="w-32">
              <ProductImage source={imageUrl} name={title || 'Product'} />
            </div>
          ) : (
            <p className="text-sm text-gray-500">No product image</p>
          )}
          <div>
            <h2 className="text-(--gray-700) text-[18px] font-[500]">
              {title || 'Product unavailable'}
            </h2>
            <h3 className="text-[24px] font-[600] text-(--secondary-800) py-2">
              &#8358;{price ? String(price) : '—'}
            </h3>
            <p className="text-[14px] font-[400] text-(--gray-400)">
              {storeName || 'Store unavailable'}
            </p>
          </div>
        </div>
        {/* form */}
        <form className="px-6 space-y-2" onSubmit={handleSubmit}>
          <fieldset disabled={isLoading || offerFrozen}>
            <div>
              <Label text={`Total offer for ${quantity} ${unitName || 'units'}`} hideIcon={true} />
              <div className="relative mt-[5px] overflow-hidden border-[1px] focus-within:border-(--secondary-600) border-(--gray-300) rounded-[8px]">
                <div className="absolute inset-y-0 left-0 w-[32px] justify-center bg-(--gray-50) flex items-center pointer-events-none">
                  <span className=" text-(--gray-500)">&#8358;</span>
                </div>
                <NumberFormat
                  value={formData.price}
                  placeholder="e.g 10,000"
                  className="outline-none h-[37px] w-full pl-10"
                  onChange={(value) =>
                    setFormData((prev) => ({
                      ...prev,
                      price: value ?? 0,
                    }))
                  }
                />
              </div>
              <p className="text-[12px] font-[400] text-(--gray-400)">
                Your selected store may use&nbsp;
                <span className="font-[600] text-(--gray-700)">Marts</span>{' '}
              </p>
            </div>

            <div>
              <Label text="Message (optional)" hideIcon={true} />
              <TextArea
                name="description"
                rows={3}
                placeholder="Add a note to the seller"
                value={formData.description}
                onChange={handleChange}
              />
            </div>
          </fieldset>
          {statusMessage && (
            <p role="status" className="text-xs text-amber-700">
              {statusMessage}
            </p>
          )}
          <div className="py-2">
            <Btn
              type="submit"
              disabled={isInitializing || isLoading || !validSelection || formData.price <= 0}
              className="h-[48px] w-full mb-2"
              text={
                isInitializing ? 'Checking session…' : isLoading ? 'Submitting…' : 'Submit Offer'
              }
              hideIcon={true}
            />
            <button
              type="button"
              onClick={() => {
                closeModal?.();
                router.push(storeId ? `/messages?store_id=${storeId}` : '/messages');
              }}
              className="w-full text-center text-[13px] text-gray-500 hover:text-emerald-800 underline pb-3 block"
            >
              Or enter conversation with {storeName || 'store'} directly
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
