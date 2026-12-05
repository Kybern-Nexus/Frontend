'use client';

import { Dropdown } from '@/components/ui/dropdown';
import { getMerchantNavItems, isMerchantWorkspacePath } from '@/components/seller/merchantNav';
import { useUnreadNotifications } from '@/hooks/useUnreadNotifications';
import { useUnreadConversations } from '@/hooks/useUnreadConversations';
import { storePath } from '@/lib/store-url';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname, useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import api from '@/config/axiosConfig';
import {
  Search,
  Heart,
  ShoppingBag,
  User,
  MapPin,
  ChevronDown,
  ArrowRight,
  LogOut,
  Store,
  CheckCircle2,
  Bell,
  Menu,
  X,
  Sun,
  Moon,
} from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { useUpgradeToSeller } from '@/hooks/useUpgradeToSeller';
import { useTheme } from '@/components/theme/ThemeProvider';
import { useDiscoveryPreferences } from '@/lib/discovery-preferences';

interface PlatformHeaderProps {
  onSearch?: (query: string) => void;
  currentSearch?: string;
  storeContext?: { id: string | number; name: string } | null;
  hideContextBar?: boolean;
}

export default function PlatformHeader({
  onSearch,
  currentSearch = '',
  storeContext = null,
  hideContextBar = false,
}: PlatformHeaderProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logoutUser } = useAuth();
  const sellerUpgrade = useUpgradeToSeller();
  const { resolvedTheme, toggleTheme } = useTheme();

  const [search, setSearch] = useState({ source: currentSearch, value: currentSearch });
  if (search.source !== currentSearch) setSearch({ source: currentSearch, value: currentSearch });
  const query = search.value;
  const setQuery = (value: string) => setSearch({ source: currentSearch, value });
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [userDropdownOpen, setUserDropdownOpen] = useState(false);
  const discovery = useDiscoveryPreferences();
  const locationLabel = storeContext
    ? 'Marketplace preferences'
    : discovery.query.isError
      ? 'Preferences unavailable'
      : discovery.ready
        ? discovery.locationLabel
        : 'Discovery preferences';
  const { data: cartData } = useQuery({
    queryKey: ['market-cart', user?.id ?? 'guest'],
    retry: false,
    staleTime: 15000,
    queryFn: async () => {
      try {
        const res = await api.get<{
          stores?: { items?: { quantity?: string | number }[] }[];
        }>('/api/v1/commerce/cart');
        return res.data;
      } catch {
        return null;
      }
    },
  });
  const cartCount =
    cartData?.stores?.reduce(
      (sum, store) =>
        sum + (store.items?.reduce((n, item) => n + (Number(item.quantity) || 1), 0) ?? 0),
      0
    ) ?? 0;
  const { unreadCount: unreadNotifications } = useUnreadNotifications();
  const { unreadCount: unreadMessages } = useUnreadConversations();
  const totalUnread = unreadNotifications + unreadMessages;

  const isMerchant = user?.role === 'MERCHANT';

  const searchInputRef = useRef<HTMLInputElement>(null);

  const isAuthPage = [
    '/login',
    '/sign-up',
    '/forgot-password',
    '/reset-password',
    '/verify-email',
    '/verify-successful',
    '/user-type',
    '/check-email',
  ].some((route) => pathname?.startsWith(route));

  const isMerchantDashboard = isMerchantWorkspacePath(pathname || '');
  const merchantNavItems = isMerchantDashboard
    ? getMerchantNavItems(
        pathname || '',
        typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null
      )
    : [];

  const showContextBar = !hideContextBar && !isMerchantDashboard;

  // Global "/" keyboard shortcut to focus search
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (
        e.key === '/' &&
        document.activeElement?.tagName !== 'INPUT' &&
        document.activeElement?.tagName !== 'TEXTAREA'
      ) {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (onSearch) {
      onSearch(query);
    } else if (storeContext) {
      router.push(`${storePath(storeContext)}${query ? `?q=${encodeURIComponent(query)}` : ''}`);
    } else {
      router.push(query ? `/?q=${encodeURIComponent(query)}` : '/');
    }
  };

  return (
    <header
      className={`sticky top-0 z-40 bg-[#1a1a1a] border-b border-[var(--line)] transition-colors ${
        isMerchantDashboard ? 'min-[901px]:hidden' : ''
      }`}
    >
      {/* Top Bar */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 sm:h-[90px] flex items-center justify-between gap-2 sm:gap-4">
        {/* Logo */}
        <Link
          href="/"
          className="flex items-center gap-2 shrink-0 group focus:outline-none"
          aria-label="MartsPlaza Home"
        >
          <Image
            src="/assets/design-header-logo.svg"
            alt="MartsPlaza"
            width={220}
            height={60}
            className="h-9 sm:h-12 w-[120px] sm:w-[176px]"
            priority
          />
        </Link>

        {/* Search Bar (Desktop) */}
        <form
          onSubmit={handleSearchSubmit}
          className="hidden md:flex flex-1 max-w-xl items-center relative border border-[var(--line)] bg-[var(--paper)] rounded-full px-4 py-2 hover:border-[var(--line-strong)] focus-within:border-[var(--orange)] focus-within:ring-2 focus-within:ring-[var(--orange)]/20 transition"
        >
          <Search className="w-4 h-4 text-[var(--muted)] shrink-0 mr-2.5" />
          <input
            ref={searchInputRef}
            aria-label={storeContext ? `Search ${storeContext.name}` : 'Search'}
            maxLength={100}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={
              storeContext ? `Search ${storeContext.name}` : 'What are you looking for today?'
            }
            className="w-full bg-transparent text-xs sm:text-sm text-[var(--ink)] placeholder-[var(--muted)]/60 focus:outline-none"
          />
          <kbd className="hidden lg:inline-flex items-center justify-center text-[10px] text-[var(--muted)] bg-[var(--surface)] border border-[var(--line)] rounded px-1.5 py-0.5 ml-2 font-mono">
            /
          </kbd>
          <button
            type="submit"
            aria-label="Search"
            className="ml-2 w-7 h-7 rounded-full bg-[var(--action-bg)] text-[var(--action-text)] flex items-center justify-center hover:brightness-110 cursor-pointer shrink-0 transition"
          >
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </form>

        {/* Header Actions: Search + Cart + Hamburger icon at far right */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={() => {
              if (typeof window !== 'undefined' && window.innerWidth >= 768) {
                searchInputRef.current?.focus();
              } else {
                setMobileSearchOpen(!mobileSearchOpen);
              }
            }}
            className="p-2 rounded-xl text-white/90 hover:text-[var(--lime)] hover:bg-white/10 transition cursor-pointer"
            aria-label="Search"
            title="Search"
          >
            <Search className="w-5 h-5" />
          </button>

          {/* Cart */}
          <Link
            href="/cart"
            className="relative p-2 rounded-xl text-white/90 hover:text-[var(--lime)] hover:bg-white/10 flex items-center justify-center transition"
            aria-label="Cart"
            title="Cart"
          >
            <ShoppingBag className="w-5 h-5" />
            {cartCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 min-w-4 h-4 px-1 rounded-full bg-[var(--action-bg)] text-[var(--action-text)] text-[10px] font-black flex items-center justify-center leading-none">
                {cartCount}
              </span>
            )}
          </Link>

          {/* Hamburger Menu */}
          <Dropdown
            open={userDropdownOpen}
            onOpenChange={setUserDropdownOpen}
            trigger={(triggerProps) => (
              <button
                type="button"
                {...triggerProps}
                className="relative p-2 rounded-xl text-white/90 hover:text-[var(--lime)] hover:bg-white/10 flex items-center justify-center transition cursor-pointer"
                aria-label="Menu"
                aria-expanded={userDropdownOpen}
              >
                {userDropdownOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
                {totalUnread > 0 && !userDropdownOpen && (
                  <span className="absolute -top-0.5 -right-0.5 min-w-4 h-4 px-1 rounded-full bg-[var(--action-bg)] text-[var(--action-text)] text-[10px] font-black flex items-center justify-center leading-none">
                    {totalUnread > 99 ? '99+' : totalUnread}
                  </span>
                )}
              </button>
            )}
          >
            {/* Hamburger Dropdown Menu */}
            {userDropdownOpen && (
              <div className="absolute right-0 mt-2 w-64 max-h-[80vh] overflow-y-auto bg-[var(--surface)] border border-[var(--line)] rounded-2xl shadow-xl py-2 z-50 text-xs text-[var(--ink)] animate-in fade-in zoom-in-95 duration-150">
                {user && isMerchantDashboard ? (
                  <>
                    <div className="px-4 py-2.5 border-b border-[var(--line)]">
                      <p className="font-bold truncate">
                        {user.first_name
                          ? `${user.first_name} ${user.last_name || ''}`.trim()
                          : user.email}
                      </p>
                      <p className="text-[11px] text-[var(--muted)] truncate">Merchant workspace</p>
                    </div>
                    {merchantNavItems.map((item) => {
                      const Icon = item.icon;
                      const badge =
                        item.href === '/notifications'
                          ? unreadNotifications
                          : item.href === '/seller/conversations'
                            ? unreadMessages
                            : 0;
                      return (
                        <Link
                          key={item.label}
                          href={item.href}
                          onClick={() => setUserDropdownOpen(false)}
                          className={`flex items-center justify-between gap-2.5 px-4 py-2.5 transition ${
                            item.active
                              ? 'bg-[var(--peach)] text-[var(--orange)] font-bold'
                              : 'hover:bg-[var(--paper)]'
                          }`}
                        >
                          <span className="flex items-center gap-2.5">
                            <Icon className="w-4 h-4 shrink-0" />
                            <span>{item.label}</span>
                          </span>
                          {badge > 0 && (
                            <span className="min-w-5 h-5 px-1.5 rounded-full bg-[var(--action-bg)] text-[var(--action-text)] text-[10px] font-black flex items-center justify-center">
                              {badge > 99 ? '99+' : badge}
                            </span>
                          )}
                        </Link>
                      );
                    })}
                    <div className="border-t border-[var(--line)] my-1" />
                    <Link
                      href="/"
                      onClick={() => setUserDropdownOpen(false)}
                      className="flex items-center gap-2.5 px-4 py-2.5 hover:bg-[var(--paper)] transition"
                    >
                      <Store className="w-4 h-4 text-[var(--muted)]" />
                      <span>Back to Marketplace</span>
                    </Link>
                    <button
                      type="button"
                      onClick={toggleTheme}
                      className="w-full flex items-center justify-between px-4 py-2.5 hover:bg-[var(--paper)] transition cursor-pointer text-left"
                    >
                      <span className="flex items-center gap-2.5">
                        {resolvedTheme === 'dark' ? (
                          <Sun className="w-4 h-4 text-[#FFB36D]" />
                        ) : (
                          <Moon className="w-4 h-4 text-[var(--orange)]" />
                        )}
                        <span>Theme</span>
                      </span>
                      <span className="text-[11px] font-semibold text-[var(--muted)]">
                        {resolvedTheme === 'dark' ? 'Dark' : 'Light'}
                      </span>
                    </button>
                    <div className="border-t border-[var(--line)] my-1" />
                    <button
                      type="button"
                      onClick={async () => {
                        setUserDropdownOpen(false);
                        await logoutUser();
                      }}
                      className="w-full flex items-center gap-2.5 px-4 py-2.5 text-[var(--red)] hover:bg-[var(--red-soft)] transition cursor-pointer"
                    >
                      <LogOut className="w-4 h-4" />
                      <span>Sign out</span>
                    </button>
                  </>
                ) : user ? (
                  <>
                    <div className="px-4 py-2.5 border-b border-[var(--line)]">
                      <p className="font-bold truncate">
                        {user.first_name
                          ? `${user.first_name} ${user.last_name || ''}`.trim()
                          : user.email}
                      </p>
                      <p className="text-[11px] text-[var(--muted)] truncate">{user.email}</p>
                      <span className="inline-block mt-1 text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-[var(--peach)] text-[var(--orange)] border border-[var(--orange)]/30">
                        {user.role || 'BUYER'}
                      </span>
                    </div>

                    {user.role === 'MERCHANT' && (
                      <>
                        <Link
                          href="/seller"
                          onClick={() => setUserDropdownOpen(false)}
                          className="flex items-center gap-2.5 px-4 py-2.5 hover:bg-[var(--paper)] transition font-semibold"
                        >
                          <Store className="w-4 h-4 text-[var(--orange)]" />
                          <span>Merchant Workspace</span>
                        </Link>
                        {user.has_store === false && (
                          <Link
                            href="/create-store"
                            onClick={() => setUserDropdownOpen(false)}
                            className="flex items-center gap-2.5 px-4 py-2.5 text-[var(--orange)] font-semibold hover:bg-[var(--paper)] transition"
                          >
                            <CheckCircle2 className="w-4 h-4" />
                            <span>Complete store setup</span>
                          </Link>
                        )}
                      </>
                    )}

                    <Link
                      href="/account/profile"
                      onClick={() => setUserDropdownOpen(false)}
                      className="flex items-center gap-2.5 px-4 py-2.5 hover:bg-[var(--paper)] transition"
                    >
                      <User className="w-4 h-4 text-[var(--muted)]" />
                      <span>My Profile</span>
                    </Link>

                    <Link
                      href="/notifications"
                      onClick={() => setUserDropdownOpen(false)}
                      className="flex items-center justify-between gap-2.5 px-4 py-2.5 hover:bg-[var(--paper)] transition"
                    >
                      <span className="flex items-center gap-2.5">
                        <Bell className="w-4 h-4 text-[var(--muted)]" />
                        <span>Notification</span>
                      </span>
                      {unreadNotifications > 0 && (
                        <span className="min-w-5 h-5 px-1.5 rounded-full bg-[var(--action-bg)] text-[var(--action-text)] text-[10px] font-black flex items-center justify-center">
                          {unreadNotifications > 99 ? '99+' : unreadNotifications}
                        </span>
                      )}
                    </Link>

                    <Link
                      href="/saved"
                      onClick={() => setUserDropdownOpen(false)}
                      className="flex items-center gap-2.5 px-4 py-2.5 hover:bg-[var(--paper)] transition"
                    >
                      <Heart className="w-4 h-4 text-[var(--muted)]" />
                      <span>Saved</span>
                    </Link>

                    <button
                      type="button"
                      onClick={toggleTheme}
                      className="w-full flex items-center justify-between px-4 py-2.5 hover:bg-[var(--paper)] transition cursor-pointer text-left"
                    >
                      <span className="flex items-center gap-2.5">
                        {resolvedTheme === 'dark' ? (
                          <Sun className="w-4 h-4 text-[#FFB36D]" />
                        ) : (
                          <Moon className="w-4 h-4 text-[var(--orange)]" />
                        )}
                        <span>Theme</span>
                      </span>
                      <span className="text-[11px] font-semibold text-[var(--muted)]">
                        {resolvedTheme === 'dark' ? 'Dark' : 'Light'}
                      </span>
                    </button>

                    {user.role !== 'MERCHANT' && (
                      <button
                        type="button"
                        disabled={sellerUpgrade.isPending}
                        onClick={() => {
                          setUserDropdownOpen(false);
                          sellerUpgrade.startSellerUpgrade();
                        }}
                        className="w-full flex items-center gap-2.5 px-4 py-2.5 hover:bg-[var(--paper)] transition text-left cursor-pointer disabled:opacity-50"
                      >
                        <Store className="w-4 h-4 text-[var(--orange)]" />
                        <span>{sellerUpgrade.isPending ? 'Upgrading…' : 'Upgrade to seller'}</span>
                      </button>
                    )}

                    <div className="border-t border-[var(--line)] my-1" />

                    <button
                      type="button"
                      onClick={async () => {
                        setUserDropdownOpen(false);
                        await logoutUser();
                      }}
                      className="w-full flex items-center gap-2.5 px-4 py-2.5 text-[var(--red)] hover:bg-[var(--red-soft)] transition cursor-pointer"
                    >
                      <LogOut className="w-4 h-4" />
                      <span>Sign out</span>
                    </button>
                  </>
                ) : (
                  <>
                    <Link
                      href="/login"
                      onClick={() => setUserDropdownOpen(false)}
                      className="flex items-center gap-2.5 px-4 py-2.5 font-semibold hover:bg-[var(--paper)] transition"
                    >
                      <User className="w-4 h-4 text-[var(--orange)]" />
                      <span>Log in</span>
                    </Link>
                    <Link
                      href="/sign-up"
                      onClick={() => setUserDropdownOpen(false)}
                      className="flex items-center gap-2.5 px-4 py-2.5 hover:bg-[var(--paper)] transition"
                    >
                      <Store className="w-4 h-4 text-[var(--muted)]" />
                      <span>Create an account</span>
                    </Link>
                    <button
                      type="button"
                      onClick={toggleTheme}
                      className="w-full flex items-center justify-between px-4 py-2.5 hover:bg-[var(--paper)] transition cursor-pointer text-left"
                    >
                      <span className="flex items-center gap-2.5">
                        {resolvedTheme === 'dark' ? (
                          <Sun className="w-4 h-4 text-[#FFB36D]" />
                        ) : (
                          <Moon className="w-4 h-4 text-[var(--orange)]" />
                        )}
                        <span>Theme</span>
                      </span>
                      <span className="text-[11px] font-semibold text-[var(--muted)]">
                        {resolvedTheme === 'dark' ? 'Dark' : 'Light'}
                      </span>
                    </button>
                  </>
                )}
              </div>
            )}
          </Dropdown>
        </div>
      </div>

      {/* Mobile Search Bar (Collapsible) */}
      {mobileSearchOpen && (
        <div className="md:hidden px-4 pb-3 pt-1 border-t border-[var(--line)] bg-[var(--paper)]">
          <form
            onSubmit={(e) => {
              handleSearchSubmit(e);
              setMobileSearchOpen(false);
            }}
            className="flex items-center border border-[var(--line)] bg-[var(--surface)] rounded-full px-3.5 py-1.5"
          >
            <Search className="w-4 h-4 text-[var(--muted)] shrink-0 mr-2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              aria-label={storeContext ? `Search ${storeContext.name}` : 'Search'}
              maxLength={100}
              placeholder={storeContext ? `Search ${storeContext.name}` : 'Search marketplace...'}
              className="w-full bg-transparent text-xs text-[var(--ink)] placeholder-[var(--muted)]/60 focus:outline-none"
            />
            <button
              type="submit"
              className="ml-2 w-6 h-6 rounded-full bg-[var(--action-bg)] text-[var(--action-text)] flex items-center justify-center shrink-0"
            >
              <ArrowRight className="w-3 h-3" />
            </button>
          </form>
        </div>
      )}

      {/* Sub Context Bar */}
      {showContextBar && (
        <div className="border-t border-[var(--line)] bg-[var(--surface)] text-[var(--ink)]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-10 sm:h-[50px] flex items-center justify-between text-xs">
            {/* Main Links */}
            <nav
              className={`flex items-center gap-4 sm:gap-6 font-semibold h-full ${storeContext ? 'min-w-0 flex-1' : ''}`}
              aria-label="Main Navigation"
            >
              {storeContext ? (
                <>
                  <span
                    className="min-w-0 max-w-[240px] truncate text-[var(--orange)] font-bold"
                    title={storeContext.name}
                  >
                    {storeContext.name}
                  </span>
                  <Link
                    href="/"
                    className="shrink-0 text-[var(--muted)] hover:text-[var(--ink)] flex items-center gap-1 transition"
                  >
                    <span>
                      Explore<span className="hidden sm:inline"> MartsPlaza</span>
                    </span>
                    <ArrowRight className="w-3 h-3" />
                  </Link>
                </>
              ) : (
                <>
                  <Link
                    href="/"
                    className={`relative h-full flex items-center transition ${
                      pathname === '/'
                        ? 'text-[var(--ink)] font-bold after:absolute after:bottom-0 after:left-0 after:right-0 after:h-0.5 after:bg-[var(--orange)]'
                        : 'text-[var(--muted)] hover:text-[var(--ink)]'
                    }`}
                  >
                    Discover
                  </Link>
                  <Link
                    href="/orders"
                    className={`relative h-full flex items-center transition ${
                      pathname === '/orders' || pathname?.startsWith('/orders/')
                        ? 'text-[var(--ink)] font-bold after:absolute after:bottom-0 after:left-0 after:right-0 after:h-0.5 after:bg-[var(--orange)]'
                        : 'text-[var(--muted)] hover:text-[var(--ink)]'
                    }`}
                  >
                    My orders
                  </Link>
                  <Link
                    href="/notifications"
                    className={`relative h-full flex items-center gap-1.5 transition ${
                      pathname === '/notifications'
                        ? 'text-[var(--ink)] font-bold after:absolute after:bottom-0 after:left-0 after:right-0 after:h-0.5 after:bg-[var(--orange)]'
                        : 'text-[var(--muted)] hover:text-[var(--ink)]'
                    }`}
                  >
                    <span>Updates</span>
                    {unreadNotifications > 0 && (
                      <span className="inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full bg-[var(--orange)] text-white text-[10px] font-bold leading-none">
                        {unreadNotifications > 99 ? '99+' : unreadNotifications}
                      </span>
                    )}
                  </Link>
                </>
              )}
            </nav>

            {/* Right: Location & Merchant CTA */}
            <div className="flex items-center gap-3">
              <Link
                href="/account/preferences"
                aria-label={
                  storeContext
                    ? `${locationLabel}: marketplace discovery settings`
                    : `Change discovery location: ${locationLabel}`
                }
                className="inline-flex items-center gap-1.5 text-[var(--muted)] hover:text-[var(--ink)] text-xs transition cursor-pointer"
              >
                <MapPin className="w-3.5 h-3.5 text-[var(--orange)]" />
                <span className="hidden sm:inline">{locationLabel}</span>
                <ChevronDown className="w-3 h-3 opacity-70" />
              </Link>

              {!isMerchantDashboard &&
                (isMerchant ? (
                  user?.has_store === false ? (
                    <Link
                      href="/create-store"
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[var(--action-bg)] text-[var(--action-text)] text-[11px] font-extrabold hover:brightness-110 transition shadow-2xs"
                    >
                      <span>Complete store setup</span>
                      <ArrowRight className="w-3 h-3" />
                    </Link>
                  ) : (
                    <Link
                      href="/seller"
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[var(--action-bg)] text-[var(--action-text)] text-[11px] font-extrabold hover:brightness-110 transition shadow-2xs"
                    >
                      <span>View store</span>
                      <ArrowRight className="w-3 h-3" />
                    </Link>
                  )
                ) : user ? (
                  <button
                    type="button"
                    disabled={sellerUpgrade.isPending}
                    onClick={() => sellerUpgrade.startSellerUpgrade()}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[var(--action-bg)] text-[var(--action-text)] text-[11px] font-extrabold hover:brightness-110 transition shadow-2xs cursor-pointer disabled:opacity-50"
                  >
                    <span>{sellerUpgrade.isPending ? 'Opening…' : 'Open a store'}</span>
                    <ArrowRight className="w-3 h-3" />
                  </button>
                ) : (
                  <Link
                    href="/create-store"
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[var(--action-bg)] text-[var(--action-text)] text-[11px] font-extrabold hover:brightness-110 transition shadow-2xs"
                  >
                    <span>Open a store</span>
                    <ArrowRight className="w-3 h-3" />
                  </Link>
                ))}
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
