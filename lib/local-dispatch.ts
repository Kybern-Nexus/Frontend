export type RiderDispatchStatus = 'awaiting_pickup' | 'picked_up' | 'delivered';

export type LocalDispatchMerchantInfo = {
  partner_code?: string | null;
  partner_name?: string | null;
  whatsapp_url?: string | null;
  whatsapp_text?: string | null;
  rider_link?: string | null;
  rider_status?: RiderDispatchStatus | string | null;
  picked_up_at?: string | null;
  delivered_at?: string | null;
  handover_code_verified?: boolean | null;
  support_phone?: string | null;
};

export type LocalDispatchBuyerInfo = {
  partner_name?: string | null;
  rider_status?: RiderDispatchStatus | string | null;
  picked_up_at?: string | null;
  delivered_at?: string | null;
  delivery_code?: string | null;
  support_phone?: string | null;
};

export type RiderDispatchStop = {
  name?: string | null;
  address?: string | null;
  phone?: string | null;
};

export type RiderDispatchView = {
  order_reference: string;
  partner_name?: string | null;
  status: RiderDispatchStatus | string;
  pickup?: RiderDispatchStop | null;
  delivery?: RiderDispatchStop | null;
  parcel_summary?: string | null;
  expires_at?: string | null;
  handover_code_verified?: boolean | null;
  picked_up_at?: string | null;
  delivered_at?: string | null;
};

export function normalizeRiderStatus(status?: string | null): RiderDispatchStatus {
  if (status === 'delivered') return 'delivered';
  if (status === 'picked_up') return 'picked_up';
  return 'awaiting_pickup';
}

export function merchantRiderStatusLabel(status?: string | null): string {
  const normalized = normalizeRiderStatus(status);
  if (normalized === 'delivered') return 'Delivered — awaiting buyer confirmation';
  if (normalized === 'picked_up') return 'Picked up';
  return 'Awaiting pickup';
}

export function riderShortStatusLabel(status?: string | null): string {
  const normalized = normalizeRiderStatus(status);
  if (normalized === 'delivered') return 'Delivered';
  if (normalized === 'picked_up') return 'Picked up';
  return 'Awaiting pickup';
}

export function sanitizeTelHref(phone?: string | null): string | null {
  if (!phone) return null;
  const trimmed = phone.trim();
  const hasPlus = trimmed.startsWith('+');
  const digits = trimmed.replace(/\D/g, '');
  if (digits.length < 7 || digits.length > 15) return null;
  return `tel:${hasPlus ? '+' : ''}${digits}`;
}

export function safeWhatsAppUrl(raw?: string | null): string | null {
  if (!raw) return null;
  try {
    const parsed = new URL(raw.trim());
    if (parsed.protocol !== 'https:') return null;
    const host = parsed.hostname.toLowerCase();
    if (
      host === 'wa.me' ||
      host === 'api.whatsapp.com' ||
      host === 'web.whatsapp.com' ||
      host === 'whatsapp.com'
    ) {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

export function safeRiderLink(raw?: string | null): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (trimmed.startsWith('/dispatch/')) return trimmed;
  try {
    const parsed = new URL(trimmed);
    const isLocalHttp =
      parsed.protocol === 'http:' &&
      (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1');
    if ((parsed.protocol === 'https:' || isLocalHttp) && parsed.pathname.startsWith('/dispatch/')) {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

export function formatDispatchTime(value?: string | null): string | null {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleString('en-NG', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatDeliveryCode(code?: string | null): string | null {
  if (!code) return null;
  const digits = code.replace(/\D/g, '');
  if (digits.length === 6) return `${digits.slice(0, 3)} ${digits.slice(3)}`;
  const trimmed = code.trim();
  return trimmed || null;
}

export async function copyToClipboard(text: string): Promise<boolean> {
  if (!text) return false;
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      return false;
    }
  }
  return false;
}
