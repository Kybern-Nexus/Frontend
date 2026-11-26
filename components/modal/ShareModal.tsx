'use client';

import { InlineAlert } from '@/components/ui/inline-alert';
import React, { useState, useEffect, useSyncExternalStore, useRef, useId } from 'react';
import Image from 'next/image';
import { X, Copy, Check, Share2, Mail } from 'lucide-react';
import Modal from '@/components/modal/modal';
import { money } from '@/lib/fulfilment';
import { publicImagePath, publicImageLoader } from '@/components/media/product-image';

interface ShareModalProps {
  isOpen: boolean;
  onClose: () => void;
  product: {
    id: string;
    name: string;
    image?: string;
    totalMinor?: number | null;
    price?: number | null;
    unit?: string;
  };
  storeName?: string;
}

const subscribe = () => () => {};
const origin = () => window.location.origin;
const serverOrigin = () => '';
const nativeShare = () => typeof navigator.share === 'function';
const serverShare = () => false;

export default function ShareModal(props: ShareModalProps) {
  return props.isOpen ? <ShareDialog {...props} /> : null;
}

function ShareDialog({ onClose, product, storeName }: ShareModalProps) {
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState('');
  const siteOrigin = useSyncExternalStore(subscribe, origin, serverOrigin);
  const canNativeShare = useSyncExternalStore(subscribe, nativeShare, serverShare);
  const shareUrl = siteOrigin ? `${siteOrigin}/product/${encodeURIComponent(product.id)}` : '';
  const image = product.image ? publicImagePath(product.image) : null;
  const titleId = useId();
  const linkId = useId();
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    []
  );

  const title = product.name;
  const storeText = storeName ? ` from ${storeName}` : '';
  const shareText = `Check out "${title}"${storeText} on MartsPlaza!`;

  const handleCopy = async () => {
    setCopied(false);
    setError('');
    if (!navigator.clipboard || !shareUrl) {
      setError('Copy is unavailable. Select and copy the product link below.');
      return;
    }
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => setCopied(false), 2500);
    } catch {
      setError('The link could not be copied. Select and copy the product link below.');
    }
  };

  const handleNativeShare = async () => {
    if (!navigator.share || !shareUrl) return;
    setError('');
    try {
      await navigator.share({ title, text: shareText, url: shareUrl });
    } catch (failure) {
      if (!(failure instanceof DOMException && failure.name === 'AbortError'))
        setError('Sharing is unavailable. Copy the product link below instead.');
    }
  };

  const channels = [
    {
      name: 'WhatsApp',
      bgColor: '#25D366',
      icon: (
        <svg className="w-5 h-5 fill-current" viewBox="0 0 24 24">
          <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z" />
        </svg>
      ),
      action: () => {
        window.open(
          `https://api.whatsapp.com/send?text=${encodeURIComponent(shareText + '\n' + shareUrl)}`,
          '_blank',
          'noopener,noreferrer'
        );
      },
    },
    {
      name: 'X (Twitter)',
      bgColor: '#111827',
      icon: (
        <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
          <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
        </svg>
      ),
      action: () => {
        window.open(
          `https://twitter.com/intent/tweet?text=${encodeURIComponent(shareText)}&url=${encodeURIComponent(shareUrl)}`,
          '_blank',
          'noopener,noreferrer'
        );
      },
    },
    {
      name: 'Facebook',
      bgColor: '#1877F2',
      icon: (
        <svg className="w-5 h-5 fill-current" viewBox="0 0 24 24">
          <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
        </svg>
      ),
      action: () => {
        window.open(
          `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}`,
          '_blank',
          'noopener,noreferrer'
        );
      },
    },
    {
      name: 'Telegram',
      bgColor: '#24A1DE',
      icon: (
        <svg className="w-5 h-5 fill-current" viewBox="0 0 24 24">
          <path d="M12 0C5.373 0 0 5.373 0 12s5.373 12 12 12 12-5.373 12-12S18.627 0 12 0zm5.894 8.221l-1.97 9.28c-.145.658-.537.818-1.084.508l-3-2.21-1.446 1.394c-.16.16-.295.295-.605.295l.213-3.053 5.56-5.023c.242-.213-.054-.333-.373-.121l-6.871 4.326-2.962-.924c-.643-.204-.657-.643.136-.953l11.57-4.461c.537-.197 1.006.128.832.942z" />
        </svg>
      ),
      action: () => {
        window.open(
          `https://t.me/share/url?url=${encodeURIComponent(shareUrl)}&text=${encodeURIComponent(shareText)}`,
          '_blank',
          'noopener,noreferrer'
        );
      },
    },
    {
      name: 'Email',
      bgColor: '#4B5563',
      icon: <Mail className="w-5 h-5" />,
      action: () => {
        window.open(
          `mailto:?subject=${encodeURIComponent(title)}&body=${encodeURIComponent(shareText + '\n\n' + shareUrl)}`,
          '_self'
        );
      },
    },
  ];

  const formattedPrice =
    product.totalMinor !== null && product.totalMinor !== undefined
      ? money(product.totalMinor)
      : product.price !== null &&
          product.price !== undefined &&
          Number.isFinite(Number(product.price))
        ? `₦${Number(product.price).toLocaleString('en-NG')}`
        : null;

  return (
    <Modal
      labelledBy={titleId}
      onDismiss={onClose}
      className="bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 z-50"
    >
      <div
        className="bg-[var(--surface)] text-[var(--ink)] border border-[var(--line)] rounded-2xl w-full max-w-md p-5 shadow-2xl relative"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-[var(--line)] mb-4">
          <h2 id={titleId} className="text-sm font-bold flex items-center gap-2">
            <Share2 className="w-4 h-4 text-[var(--orange)]" />
            <span>Share this product</span>
          </h2>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-[var(--muted)] hover:text-[var(--ink)] hover:bg-[var(--peach)]/50 transition-colors cursor-pointer"
            aria-label="Close dialog"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Product Summary Preview */}
        <div className="flex items-center gap-3 p-3 rounded-xl bg-[var(--peach)]/25 border border-[var(--line)] mb-5">
          {image && (
            <div className="w-13 h-13 rounded-lg overflow-hidden shrink-0 border border-[var(--line)] bg-[var(--surface)]">
              <Image
                src={image}
                alt={product.name}
                width={52}
                height={52}
                className="w-full h-full object-cover"
                loader={publicImageLoader}
                sizes="52px"
              />
            </div>
          )}
          <div className="min-w-0 flex-1">
            <h3 className="text-xs sm:text-sm font-bold truncate text-[var(--ink)]">
              {product.name}
            </h3>
            {storeName && (
              <p className="text-[11px] text-[var(--muted)] truncate">by {storeName}</p>
            )}
            {formattedPrice && (
              <p className="text-xs font-bold text-[var(--orange)] mt-0.5">
                {formattedPrice} {product.unit ? `/ ${product.unit}` : ''}
              </p>
            )}
          </div>
        </div>

        {/* Share Destinations Grid */}
        <div className="grid grid-cols-3 sm:grid-cols-5 gap-2 mb-5">
          {channels.map((ch) => (
            <button
              key={ch.name}
              type="button"
              onClick={ch.action}
              disabled={!shareUrl}
              className="flex flex-col items-center gap-1.5 p-2 rounded-xl hover:bg-[var(--peach)]/30 transition-colors group cursor-pointer"
            >
              <div
                className="w-11 h-11 rounded-full flex items-center justify-center text-white shadow-xs group-hover:scale-108 transition-transform"
                style={{ backgroundColor: ch.bgColor }}
              >
                {ch.icon}
              </div>
              <span className="text-[10px] sm:text-[11px] font-medium text-[var(--ink)]">
                {ch.name}
              </span>
            </button>
          ))}
        </div>

        {/* Native Share button (if supported on mobile/system) */}
        {canNativeShare && (
          <button
            type="button"
            onClick={handleNativeShare}
            disabled={!shareUrl}
            className="w-full mb-4 py-2.5 px-3 rounded-xl border border-[var(--line)] bg-[var(--surface)] hover:bg-[var(--peach)]/30 text-xs font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <Share2 className="w-4 h-4 text-[var(--orange)]" />
            <span>More apps & options…</span>
          </button>
        )}

        {error && (
          <InlineAlert as="p" role="alert" className="mb-3 text-xs text-[var(--muted)]">
            {error}
          </InlineAlert>
        )}
        {/* Copy Link Section */}
        <div className="space-y-1.5">
          <label htmlFor={linkId} className="text-[11px] font-semibold text-[var(--muted)] block">
            Or copy product link
          </label>
          <div className="flex items-center gap-2">
            <input
              id={linkId}
              type="text"
              readOnly
              value={shareUrl}
              className="flex-1 text-xs px-3 py-2 rounded-xl border border-[var(--line)] bg-[var(--surface)] text-[var(--ink)] truncate focus:outline-hidden"
              onClick={(e) => (e.target as HTMLInputElement).select()}
            />
            <button
              type="button"
              onClick={handleCopy}
              disabled={!shareUrl}
              className="px-4 py-2 rounded-xl bg-[var(--orange)] text-white text-xs font-bold flex items-center gap-1.5 hover:opacity-90 transition-opacity cursor-pointer shrink-0"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5" />
                  <span>Copied!</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copy</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </Modal>
  );
}
