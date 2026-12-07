import type { ComponentType } from 'react';
import {
  Home,
  ShoppingBag,
  Store,
  ShieldAlert,
  Sparkles,
  FileText,
  ShieldCheck,
  Bell,
  HelpCircle,
  MapPin,
  Truck,
  User,
  PackageCheck,
  BarChart3,
} from 'lucide-react';
import { ChatIcon, GridIcon, BoxIcon } from '@/components/icon/FeedIcons';

export type MerchantNavItem = {
  href: string;
  label: string;
  icon: ComponentType<{ className?: string }>;
  active: boolean;
};

export function isMerchantWorkspacePath(pathname: string): boolean {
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

export function getMerchantNavItems(
  pathname: string,
  searchParams?: { get: (key: string) => string | null } | null
): MerchantNavItem[] {
  const orderType = searchParams?.get('type');
  const orderFilter = searchParams?.get('filter');
  const isHelp = searchParams?.get('help') === 'true';

  const isOverview = pathname === '/seller';
  const isStoreSetup = pathname === '/create-store';
  const isDiscoveryLocation = pathname === '/discovery-location';
  const isInventory = pathname === '/inventory' || pathname === '/add-product';
  const isConversations =
    (pathname === '/seller/conversations' || pathname === '/messages') && !isHelp;
  const isPickupOrders = pathname.startsWith('/seller/orders') && orderType === 'pickup';
  const isDisputedOrders = pathname.startsWith('/seller/orders') && orderFilter === 'dispute';
  const isStandardOrders =
    pathname.startsWith('/seller/orders') && !orderType && orderFilter !== 'dispute';
  const isSales = pathname.startsWith('/seller/sales');
  const isFulfilment = pathname === '/fulfilment';
  const isShipping =
    pathname === '/fulfilment/shipping' || pathname === '/fulfilment/shipping-test';
  const isSettings = ['/selling-preferences', '/seller/marts-settings', '/promotions'].includes(
    pathname
  );
  const isPayouts = pathname === '/seller/payouts';
  const isVerification = pathname === '/seller/verification';
  const isNotifications = pathname === '/seller/notifications' || pathname === '/notifications';
  const isProfile = pathname === '/seller/profile';
  const isHelpActive = pathname === '/seller/help';

  return [
    { href: '/seller', label: 'Dashboard', icon: GridIcon, active: isOverview },
    { href: '/create-store', label: 'Store setup', icon: Home, active: isStoreSetup },
    {
      href: '/discovery-location',
      label: 'Discovery & location',
      icon: MapPin,
      active: isDiscoveryLocation,
    },
    { href: '/inventory', label: 'Products & stock', icon: BoxIcon, active: isInventory },
    {
      href: '/fulfilment',
      label: 'Delivery & pickup',
      icon: Truck,
      active: isFulfilment,
    },
    {
      href: '/fulfilment/shipping',
      label: 'Shipping & couriers',
      icon: PackageCheck,
      active: isShipping,
    },
    {
      href: '/seller/conversations',
      label: 'Conversations',
      icon: ChatIcon,
      active: isConversations,
    },
    { href: '/seller/orders', label: 'Orders', icon: ShoppingBag, active: isStandardOrders },
    { href: '/seller/sales', label: 'Sales & buyers', icon: BarChart3, active: isSales },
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
    { href: '/seller/notifications', label: 'Notifications', icon: Bell, active: isNotifications },
    { href: '/seller/profile', label: 'Profile', icon: User, active: isProfile },
    {
      href: '/seller/help',
      label: 'Help & support',
      icon: HelpCircle,
      active: isHelpActive,
    },
  ];
}
