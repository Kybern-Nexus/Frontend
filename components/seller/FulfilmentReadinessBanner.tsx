'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { Truck, ArrowRight, PackageCheck } from 'lucide-react';
import api from '@/config/axiosConfig';
import type { FulfilmentData } from '@/lib/fulfilment';

type ShippingSettingsSummary = {
  revision: number;
  origin: Record<string, unknown> | null;
  profiles?: unknown[];
  default_profile_ids?: string[];
};

export default function FulfilmentReadinessBanner() {
  const pathname = usePathname();
  const isCreateStore = pathname?.startsWith('/create-store');
  const isFulfilmentPage = pathname === '/fulfilment';
  const isShippingPage = pathname?.startsWith('/fulfilment/shipping');

  const fulfilmentQuery = useQuery<FulfilmentData>({
    queryKey: ['merchant-fulfilment-readiness'],
    queryFn: async () => (await api.get('/api/v1/commerce/fulfilment/merchant')).data,
    enabled: !isCreateStore,
    retry: false,
    staleTime: 30_000,
  });

  const shippingQuery = useQuery<ShippingSettingsSummary>({
    queryKey: ['merchant-shipping-readiness'],
    queryFn: async () => (await api.get('/api/v1/commerce/shipping/settings')).data,
    enabled: !isCreateStore && Boolean(fulfilmentQuery.data),
    retry: false,
    staleTime: 30_000,
  });

  if (isCreateStore || fulfilmentQuery.isLoading || !fulfilmentQuery.data) {
    return null;
  }

  const f = fulfilmentQuery.data;
  const deliveryEnabled = f.revision > 0 && Boolean(f.terms?.delivery?.enabled);
  const pickupEnabled = f.revision > 0 && Boolean(f.terms?.pickup?.enabled);
  const needsFulfilment = !deliveryEnabled && !pickupEnabled;

  const sh = shippingQuery.data;
  const needsShipping =
    deliveryEnabled &&
    Boolean(sh) &&
    ((sh?.revision ?? 0) === 0 || !sh?.origin || (sh?.profiles?.length ?? 0) === 0);

  if (!needsFulfilment && !needsShipping) {
    return null;
  }

  if (needsFulfilment && isFulfilmentPage) {
    return null;
  }

  if (needsShipping && !needsFulfilment && isShippingPage) {
    return null;
  }

  const targetHref = needsFulfilment ? '/fulfilment' : '/fulfilment/shipping';
  const ctaLabel = needsFulfilment ? 'Set up delivery & pickup' : 'Confirm shipping & parcels';
  const title = needsFulfilment
    ? 'Buyers cannot check out from your store yet'
    : 'Confirm your pickup address and parcel size for live delivery rates';
  const description = needsFulfilment
    ? 'Publishing products makes them visible, but buyers cannot place orders until you confirm at least one fulfilment option (MartsPlaza delivery or store pickup).'
    : 'MartsPlaza delivery is turned on, but live courier quotes need your confirmed collection address and a parcel profile before buyers can pay.';

  return (
    <div className="px-4 pt-4 sm:px-6">
      <div
        role="status"
        className="flex flex-col gap-3 rounded-2xl border p-4 sm:flex-row sm:items-center sm:justify-between"
        style={{
          backgroundColor: 'var(--peach)',
          borderColor: 'var(--orange)',
        }}
      >
        <div className="flex items-start gap-3">
          <div
            className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl"
            style={{ backgroundColor: 'var(--surface)', color: 'var(--orange)' }}
          >
            {needsFulfilment ? <Truck className="h-5 w-5" /> : <PackageCheck className="h-5 w-5" />}
          </div>
          <div className="space-y-1">
            <p className="text-sm font-bold" style={{ color: 'var(--ink)' }}>
              {title}
            </p>
            <p className="text-xs leading-relaxed" style={{ color: 'var(--muted)' }}>
              {description}
            </p>
          </div>
        </div>

        <Link
          href={targetHref}
          className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-bold transition-opacity hover:opacity-90"
          style={{
            backgroundColor: 'var(--action-bg)',
            color: 'var(--action-text)',
          }}
        >
          <span>{ctaLabel}</span>
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    </div>
  );
}
