'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { ArrowUp, Bell, ShoppingCart } from 'lucide-react';
import { ChatIcon } from '@/components/icon/FeedIcons';
import api from '@/config/axiosConfig';
import { useAuth } from '@/hooks/useAuth';
import { useUnreadConversations } from '@/hooks/useUnreadConversations';
import { useUnreadNotifications } from '@/hooks/useUnreadNotifications';
import { isMerchantWorkspaceRoute } from './MobileNavBar';

export default function FloatingQuickActions() {
  const pathname = usePathname() || '/';
  const { user } = useAuth();
  const { unreadCount: unreadConversations } = useUnreadConversations();
  const { unreadCount: unreadNotifications } = useUnreadNotifications();

  const isAuthRoute =
    pathname.startsWith('/login') ||
    pathname.startsWith('/sign-up') ||
    pathname.startsWith('/verify') ||
    pathname.startsWith('/forgot') ||
    pathname.startsWith('/reset') ||
    pathname.startsWith('/user-type') ||
    pathname.startsWith('/check-email') ||
    pathname.startsWith('/dispatch');

  const isHidden = isAuthRoute || isMerchantWorkspaceRoute(pathname);

  const cartQuery = useQuery({
    queryKey: ['market-cart', user?.id ?? 'guest'],
    queryFn: async () => {
      const response = await api.get<{
        stores?: Array<{ items?: unknown[] }>;
        item_count?: number;
        items?: unknown[];
      }>('/api/v1/commerce/cart');
      return response.data;
    },
    enabled: Boolean(user) && !isHidden,
    retry: false,
    staleTime: 30_000,
  });

  if (isHidden) return null;

  const cartCount = Array.isArray(cartQuery.data?.stores)
    ? cartQuery.data.stores.reduce(
        (sum, storeGroup) => sum + (Array.isArray(storeGroup.items) ? storeGroup.items.length : 0),
        0
      )
    : typeof cartQuery.data?.item_count === 'number'
      ? cartQuery.data.item_count
      : Array.isArray(cartQuery.data?.items)
        ? cartQuery.data.items.length
        : 0;

  const handleScrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    document.querySelectorAll('main, section').forEach((el) => {
      if (el.scrollTop > 0) {
        el.scrollTo({ top: 0, behavior: 'smooth' });
      }
    });
  };

  const messagesHref = '/messages';

  return (
    <div
      aria-label="Quick actions"
      className="fixed bottom-[84px] right-3 md:bottom-7 md:right-6 z-40 flex flex-col items-center gap-2.5"
    >
      <button
        type="button"
        aria-label="Scroll to top"
        onClick={handleScrollToTop}
        className="w-11 h-11 rounded-full bg-gradient-to-br from-[#d96c06] to-[#c48d06] text-white shadow-lg flex items-center justify-center hover:scale-105 active:scale-95 transition-transform cursor-pointer"
      >
        <ArrowUp className="w-5 h-5 stroke-[2.2]" />
      </button>

      <div className="bg-[#a3ab00] text-white rounded-full py-2.5 px-2 shadow-lg flex flex-col items-center gap-3">
        <Link
          href="/cart"
          aria-label={cartCount > 0 ? `Cart (${cartCount} items)` : 'Cart'}
          className="relative p-1.5 rounded-full hover:bg-black/10 transition-colors"
        >
          <ShoppingCart className="w-5 h-5" />
          {cartCount > 0 && (
            <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-[16px] px-1 rounded-full bg-[#d96c06] text-white text-[9px] font-bold flex items-center justify-center leading-none">
              {cartCount > 99 ? '99+' : cartCount}
            </span>
          )}
        </Link>

        <Link
          href="/notifications"
          aria-label={
            unreadNotifications > 0
              ? `Notifications (${unreadNotifications} unread)`
              : 'Notifications'
          }
          className="relative p-1.5 rounded-full hover:bg-black/10 transition-colors"
        >
          <Bell className="w-5 h-5" />
          {unreadNotifications > 0 && (
            <span
              aria-hidden="true"
              className="absolute top-1 right-1 w-2.5 h-2.5 rounded-full bg-[#d96c06] ring-2 ring-[#a3ab00]"
            />
          )}
        </Link>

        <Link
          href={messagesHref}
          aria-label={
            unreadConversations > 0
              ? `Conversations (${unreadConversations} unread)`
              : 'Conversations'
          }
          className="relative p-1.5 rounded-full hover:bg-black/10 transition-colors"
        >
          <ChatIcon size={20} className="w-5 h-5" />
          {unreadConversations > 0 && (
            <span
              aria-hidden="true"
              className="absolute top-1 right-1 w-2.5 h-2.5 rounded-full bg-[#d96c06] ring-2 ring-[#a3ab00]"
            />
          )}
        </Link>
      </div>
    </div>
  );
}
