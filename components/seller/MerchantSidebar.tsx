'use client';

import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname, useSearchParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { useSyncExternalStore } from 'react';
import { ArrowLeft, Moon, Sun } from 'lucide-react';
import { useTheme } from '@/components/theme/ThemeProvider';
import api from '@/config/axiosConfig';
import { useAuth } from '@/hooks/useAuth';
import { useUnreadNotifications } from '@/hooks/useUnreadNotifications';
import { useUnreadConversations } from '@/hooks/useUnreadConversations';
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
  const { unreadCount: unreadNotifications } = useUnreadNotifications();
  const { unreadCount: unreadMessages } = useUnreadConversations();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { resolvedTheme, toggleTheme } = useTheme();
  const mounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false
  );
  const isDark = mounted && resolvedTheme === 'dark';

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
        const badge =
          item.href === '/seller/notifications'
            ? unreadNotifications
            : item.href === '/seller/conversations'
              ? unreadMessages
              : 0;
        return (
          <Link
            key={item.label}
            href={item.href}
            className={`${styles.sidebarLink} ${item.active ? styles.sidebarLinkActive : ''}`}
          >
            <Icon className={styles.sidebarLinkIcon} />
            <span className="flex-1">{item.label}</span>
            {badge > 0 && (
              <span className="min-w-5 h-5 px-1.5 rounded-full bg-[var(--action-bg)] text-[var(--action-text)] text-[10px] font-black flex items-center justify-center">
                {badge > 99 ? '99+' : badge}
              </span>
            )}
          </Link>
        );
      })}
      <div className="mt-auto pt-3 border-t border-[var(--line)] space-y-1">
        <button
          type="button"
          onClick={toggleTheme}
          aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
          className={`${styles.sidebarLink} w-full text-left cursor-pointer`}
        >
          {isDark ? (
            <Sun className={styles.sidebarLinkIcon} />
          ) : (
            <Moon className={styles.sidebarLinkIcon} />
          )}
          <span>{isDark ? 'Light mode' : 'Dark mode'}</span>
        </button>
        <Link href="/" className={styles.sidebarLink}>
          <ArrowLeft className={styles.sidebarLinkIcon} />
          <span>Back to Marketplace</span>
        </Link>
      </div>
    </aside>
  );
}
