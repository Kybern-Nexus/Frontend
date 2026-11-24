'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { User } from 'lucide-react';
import { GridIcon, ChatIcon, BoxIcon } from '@/components/icon/FeedIcons';
import { useAuth } from '@/hooks/useAuth';
import { useUnreadConversations } from '@/hooks/useUnreadConversations';

export function isMerchantWorkspaceRoute(pathname: string) {
  return (
    pathname.startsWith('/seller') ||
    pathname.startsWith('/fulfilment') ||
    pathname === '/inventory' ||
    pathname === '/add-product' ||
    pathname === '/selling-preferences' ||
    pathname === '/create-store' ||
    pathname === '/discovery-location' ||
    pathname === '/promotions'
  );
}

export default function MobileNavBar() {
  const pathname = usePathname() || '/';
  const { user } = useAuth();
  const { unreadCount } = useUnreadConversations();

  // Hide on auth routes
  const isAuthRoute =
    pathname.startsWith('/login') ||
    pathname.startsWith('/sign-up') ||
    pathname.startsWith('/verify') ||
    pathname.startsWith('/forgot') ||
    pathname.startsWith('/reset') ||
    pathname.startsWith('/user-type') ||
    pathname.startsWith('/check-email');

  if (isAuthRoute) return null;

  const isMerchant = user?.role === 'MERCHANT';
  if (isMerchant && isMerchantWorkspaceRoute(pathname)) {
    return null;
  }

  const messagesHref = isMerchant ? '/seller/conversations' : '/messages';
  const ordersHref = isMerchant ? '/seller/orders' : '/orders';
  const profileHref = user ? '/account/profile' : '/login';

  const links = [
    { href: '/', label: 'Discover', icon: GridIcon, isDiscover: true },
    { href: messagesHref, label: 'Messages', icon: ChatIcon, isMessages: true },
    { href: ordersHref, label: 'Orders', icon: BoxIcon, isOrders: true },
    { href: profileHref, label: 'Profile', icon: User, isProfile: true },
  ];

  return (
    <nav
      className="md:hidden fixed bottom-0 left-0 right-0 z-50 bg-[var(--surface)]/95 backdrop-blur-md border-t border-[var(--line)] flex items-center justify-around py-2 px-2 shadow-lg"
      aria-label="Mobile Bottom Navigation"
    >
      {links.map(({ href, label, icon: Icon, isDiscover, isMessages, isOrders, isProfile }) => {
        const isActive =
          (isDiscover && (pathname === '/' || pathname === '/explore')) ||
          (isMessages &&
            (pathname === '/messages' || pathname.startsWith('/seller/conversations'))) ||
          (isOrders && (pathname.startsWith('/orders') || pathname.startsWith('/seller/orders'))) ||
          (isProfile && pathname.startsWith('/account')) ||
          pathname === href;

        return (
          <Link
            key={label}
            href={href}
            className={`flex flex-col items-center justify-center py-1 px-3 rounded-xl transition ${
              isActive
                ? 'text-[var(--orange)] font-bold'
                : 'text-[var(--muted)] hover:text-[var(--ink)]'
            }`}
          >
            <div className="relative">
              <Icon size={20} className="w-5 h-5 mb-0.5" />
              {isMessages && unreadCount > 0 && (
                <span className="absolute -top-1 -right-2 w-3.5 h-3.5 rounded-full bg-[var(--action-bg)] text-[var(--action-text)] text-[9px] font-black flex items-center justify-center leading-none">
                  {unreadCount}
                </span>
              )}
            </div>
            <span className="text-[10px]">{label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
