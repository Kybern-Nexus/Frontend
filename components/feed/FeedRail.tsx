'use client';

import React from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import api from '@/config/axiosConfig';
import {
  Home,
  Heart,
  ShoppingBag,
  Bell,
  LayoutGrid,
  Shirt,
  Home as HomeIcon,
  Smartphone,
  Leaf,
  Sparkles,
  BookOpen,
  ArrowRight,
} from 'lucide-react';
import { ChatIcon } from '@/components/icon/FeedIcons';
import { FEED_CATEGORIES } from '@/lib/sample-catalog';
import { useAuth } from '@/hooks/useAuth';
import { useUnreadConversations } from '@/hooks/useUnreadConversations';
import { useUnreadNotifications } from '@/hooks/useUnreadNotifications';

interface FeedRailProps {
  currentCategory: string;
  onSelectCategory: (category: string) => void;
}

const CATEGORY_ICONS: Record<string, React.ReactNode> = {
  'All finds': <LayoutGrid className="w-4 h-4 shrink-0" />,
  Fashion: <Shirt className="w-4 h-4 shrink-0" />,
  'Home & living': <HomeIcon className="w-4 h-4 shrink-0" />,
  Electronics: <Smartphone className="w-4 h-4 shrink-0" />,
  'Food & groceries': <Leaf className="w-4 h-4 shrink-0" />,
  Beauty: <Sparkles className="w-4 h-4 shrink-0" />,
  'Books & more': <BookOpen className="w-4 h-4 shrink-0" />,
};

export default function FeedRail({ currentCategory, onSelectCategory }: FeedRailProps) {
  const categories = FEED_CATEGORIES;

  const { user } = useAuth();
  const { unreadCount: unreadConversations } = useUnreadConversations();
  const { unreadCount: unreadNotifications } = useUnreadNotifications();

  return (
    <aside className="sticky top-[88px] min-w-0 pt-1 hidden md:block">
      {/* Title */}
      <div className="text-[10px] uppercase tracking-[1.4px] text-[var(--muted)] font-bold px-3 pb-3">
        Your Marketplace
      </div>

      {/* Nav Links */}
      <nav aria-label="Feed navigation" className="flex flex-col gap-1">
        <Link
          href="/"
          className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-xs font-semibold bg-[var(--peach)] text-[var(--orange)] relative transition-colors"
        >
          <Home className="w-4 h-4" />
          <span>Home feed</span>
          <span className="w-1.5 h-1.5 rounded-full bg-[var(--orange)] ml-auto" />
        </Link>
        <Link
          href="/saved"
          className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-xs text-[var(--ink)] hover:bg-[var(--peach)]/50 transition-colors"
        >
          <Heart className="w-4 h-4 text-[var(--muted)]" />
          <span>Saved finds</span>
        </Link>
        <Link
          href="/messages"
          className="flex items-center justify-between gap-2 px-3 py-2.5 rounded-lg text-xs text-[var(--ink)] hover:bg-[var(--peach)]/50 transition-colors"
        >
          <span className="flex items-center gap-3 min-w-0">
            <ChatIcon size={16} className="w-4 h-4 text-[var(--muted)] shrink-0" />
            <span className="truncate">Conversations</span>
          </span>
          {unreadConversations > 0 && (
            <span className="inline-flex items-center justify-center min-w-[18px] h-[18px] px-1.5 rounded-full bg-[var(--orange)] text-white text-[10px] font-bold leading-none shrink-0">
              {unreadConversations > 99 ? '99+' : unreadConversations}
            </span>
          )}
        </Link>
        <Link
          href="/orders"
          className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-xs text-[var(--ink)] hover:bg-[var(--peach)]/50 transition-colors"
        >
          <ShoppingBag className="w-4 h-4 text-[var(--muted)]" />
          <span>My orders</span>
        </Link>
        <Link
          href="/notifications"
          className="flex items-center justify-between gap-2 px-3 py-2.5 rounded-lg text-xs text-[var(--ink)] hover:bg-[var(--peach)]/50 transition-colors"
        >
          <span className="flex items-center gap-3 min-w-0">
            <Bell className="w-4 h-4 text-[var(--muted)] shrink-0" />
            <span className="truncate">Notifications</span>
          </span>
          {unreadNotifications > 0 && (
            <span className="inline-flex items-center justify-center min-w-[18px] h-[18px] px-1.5 rounded-full bg-[var(--orange)] text-white text-[10px] font-bold leading-none shrink-0">
              {unreadNotifications > 99 ? '99+' : unreadNotifications}
            </span>
          )}
        </Link>
      </nav>

      <div className="h-px bg-[var(--line)] my-5 mx-3" />

      {/* Categories */}
      <div className="text-[10px] uppercase tracking-[1.4px] text-[var(--muted)] font-bold px-3 pb-3">
        Find Your Interests
      </div>
      <div className="flex flex-col gap-1">
        {categories.map(({ label }) => {
          const isActive = currentCategory === label;
          return (
            <button
              key={label}
              onClick={() => onSelectCategory(label)}
              aria-pressed={isActive}
              className={`flex items-center gap-3 px-3 py-2 rounded-lg text-xs w-full text-left transition-colors cursor-pointer ${
                isActive
                  ? 'bg-[var(--peach)] text-[var(--orange)] font-bold'
                  : 'text-[var(--ink)] hover:bg-[var(--peach)]/50'
              }`}
            >
              <span className={isActive ? 'text-[var(--orange)]' : 'text-[var(--muted)]'}>
                {CATEGORY_ICONS[label] || <LayoutGrid className="w-4 h-4 shrink-0" />}
              </span>
              <span>{label}</span>
            </button>
          );
        })}
      </div>

      {/* Merchant Promo */}
      {user?.role !== 'MERCHANT' && (
        <Link
          href="/create-store"
          className="mt-6 p-3 flex items-center gap-2.5 rounded-xl bg-[var(--peach)] border border-[var(--line-strong)]/30 text-[var(--ink)] hover:border-[var(--orange)] transition-colors group block"
        >
          <div className="w-8 h-8 rounded-lg bg-[var(--surface)] text-[var(--orange)] flex items-center justify-center shrink-0 shadow-sm border border-[var(--line)]">
            <Sparkles className="w-4 h-4" />
          </div>
          <div className="text-[10px] leading-tight">
            <span className="text-[var(--muted)]">Got something to sell?</span>
            <strong className="block text-xs text-[var(--orange)] mt-0.5 group-hover:underline flex items-center gap-1 font-bold">
              Open your store <ArrowRight className="w-3 h-3 inline" />
            </strong>
          </div>
        </Link>
      )}
    </aside>
  );
}
