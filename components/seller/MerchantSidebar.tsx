'use client';

import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname, useSearchParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import {
  LayoutGrid,
  Home,
  Package,
  MessageSquare,
  ShoppingBag,
  Store,
  ShieldAlert,
  Sparkles,
  FileText,
  ShieldCheck,
  Bell,
  HelpCircle,
  ArrowUpRight,
} from 'lucide-react';
import api from '@/config/axiosConfig';
import { useAuth } from '@/hooks/useAuth';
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
    queryKey: ['store', user?.id],
    enabled: Boolean(user) && !isInitializing,
    queryFn: async () => (await api.get<StoreData>('/api/v1/store/store')).data,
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

  const orderType = searchParams?.get('type');
  const orderFilter = searchParams?.get('filter');
  const isHelp = searchParams?.get('help') === 'true';

  const isOverview = pathname === '/seller';
  const isStoreSetup = pathname === '/create-store';
  const isInventory = pathname === '/inventory' || pathname === '/add-product';
  const isConversations =
    (pathname === '/seller/conversations' || pathname === '/messages') && !isHelp;
  const isPickupOrders = pathname.startsWith('/seller/orders') && orderType === 'pickup';
  const isDisputedOrders = pathname.startsWith('/seller/orders') && orderFilter === 'dispute';
  const isStandardOrders =
    pathname.startsWith('/seller/orders') && !orderType && orderFilter !== 'dispute';
  const isSettings = [
    '/selling-preferences',
    '/discovery-location',
    '/fulfilment',
    '/promotions',
  ].includes(pathname);
  const isPayouts = pathname === '/seller/payouts';
  const isVerification = pathname === '/seller/verification';
  const isNotifications = pathname === '/notifications';
  const isHelpActive = pathname === '/messages' && isHelp;

  const navItems = [
    { href: '/seller', label: 'Overview', icon: LayoutGrid, active: isOverview },
    { href: '/create-store', label: 'Store setup', icon: Home, active: isStoreSetup },
    { href: '/inventory', label: 'Products & stock', icon: Package, active: isInventory },
    {
      href: '/seller/conversations',
      label: 'Conversations',
      icon: MessageSquare,
      active: isConversations,
    },
    { href: '/seller/orders', label: 'Orders', icon: ShoppingBag, active: isStandardOrders },
    {
      href: '/seller/orders?type=pickup',
      label: 'Pickup orders',
      icon: Store,
      active: isPickupOrders,
    },
    {
      href: '/seller/orders?filter=dispute',
      label: 'Order issues & returns',
      icon: ShieldAlert,
      active: isDisputedOrders,
    },
    { href: '/selling-preferences', label: 'Marts settings', icon: Sparkles, active: isSettings },
    { href: '/seller/payouts', label: 'Proceeds', icon: FileText, active: isPayouts },
    {
      href: '/seller/verification',
      label: 'Bank & verification',
      icon: ShieldCheck,
      active: isVerification,
    },
    { href: '/notifications', label: 'Notifications', icon: Bell, active: isNotifications },
    {
      href: '/messages?help=true',
      label: 'Help & support',
      icon: HelpCircle,
      active: isHelpActive,
    },
  ];

  return (
    <aside className={styles.workspaceSidebar} aria-label="Merchant Navigation">
      <div className={styles.sidebarStoreCard}>
        {store?.logo_url ? (
          <div className="w-[34px] h-[34px] rounded-lg overflow-hidden flex-shrink-0 border border-[var(--line)]">
            <Image
              src={store.logo_url}
              alt={store.store_name}
              width={34}
              height={34}
              className="object-cover w-full h-full"
            />
          </div>
        ) : (
          <span className={styles.sidebarStoreAvatar}>{storeInitials}</span>
        )}
        <div className="min-w-0">
          <strong className="block truncate text-sm">{store?.store_name || 'My Store'}</strong>
          <small>Merchant workspace</small>
        </div>
      </div>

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

      <div className={styles.sidebarBottomDivider}>
        <Link href={store ? `/store/${store.id}` : '/seller'} className={styles.sidebarLink}>
          <ArrowUpRight className={styles.sidebarLinkIcon} />
          <span>View storefront</span>
        </Link>
      </div>
    </aside>
  );
}
