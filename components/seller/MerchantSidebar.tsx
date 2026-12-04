'use client';

import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname, useSearchParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft } from 'lucide-react';
import api from '@/config/axiosConfig';
import { useAuth } from '@/hooks/useAuth';
import { publicImagePath, publicImageLoader } from '@/components/media/product-image';
import { getMerchantNavItems } from './merchantNav';
import styles from './MerchantDashboard.module.css';

interface StoreData {
  id: string;
  store_name: string;
  logo_url?: string;
}

export default function MerchantSidebar() {
  const { user, isInitializing } = useAuth();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const storeQuery = useQuery({
    queryKey: ['merchant-sidebar-store', user?.id],
    enabled: user?.role === 'MERCHANT' && !isInitializing,
    queryFn: async () => (await api.get<{ data: StoreData }>('/api/v1/store/store')).data.data,
    retry: false,
    staleTime: 60000,
  });

  const store = storeQuery.data;
  const storeInitials = store?.store_name
    ? store.store_name
        .split(/\s+/)
        .filter(Boolean)
        .map((w) => w[0])
        .slice(0, 2)
        .join('')
        .toUpperCase()
    : 'MS';

  const navItems = getMerchantNavItems(pathname || '', searchParams);

  return (
    <aside className={styles.workspaceSidebar} aria-label="Merchant Navigation">
      <div className={styles.sidebarStoreCard}>
        {publicImagePath(store?.logo_url || '') ? (
          <div className="w-[34px] h-[34px] rounded-lg overflow-hidden flex-shrink-0 border border-[var(--line)]">
            <Image
              src={publicImagePath(store?.logo_url || '')!}
              alt={store?.store_name || 'Store'}
              width={34}
              height={34}
              loader={publicImageLoader}
              className="object-cover w-full h-full"
            />
          </div>
        ) : (
          <span className={styles.sidebarStoreAvatar}>{storeInitials}</span>
        )}
        <div className="min-w-0">
          <strong className="block truncate text-sm">
            {store?.store_name || (storeQuery.isPending ? 'Loading store…' : 'Store unavailable')}
          </strong>
          <small>Merchant workspace</small>
        </div>
      </div>

      {storeQuery.isError && (
        <button
          type="button"
          className={styles.sidebarLink}
          onClick={() => void storeQuery.refetch()}
        >
          Retry store details
        </button>
      )}
      {navItems.map((item) => {
        const Icon = item.icon;
        return (
          <Link
            key={item.label}
            href={item.href}
            className={`${styles.sidebarLink} ${item.active ? styles.sidebarLinkActive : ''}`}
          >
            <Icon className={styles.sidebarLinkIcon} />
            <span>{item.label}</span>
          </Link>
        );
      })}
      <div className="mt-auto pt-3 border-t border-[var(--line)]">
        <Link href="/" className={styles.sidebarLink}>
          <ArrowLeft className={styles.sidebarLinkIcon} />
          <span>Back to Marketplace</span>
        </Link>
      </div>
    </aside>
  );
}
