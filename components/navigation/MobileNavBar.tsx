'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { LayoutGrid, Heart, MessageSquare, Package } from 'lucide-react';

export default function MobileNavBar() {
  const pathname = usePathname();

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

  const links = [
    { href: '/explore', label: 'Discover', icon: LayoutGrid },
    { href: '/saved', label: 'Saved', icon: Heart },
    { href: '/messages', label: 'Messages', icon: MessageSquare },
    { href: '/orders', label: 'Orders', icon: Package },
  ];

  return (
    <nav
      className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-[var(--surface)]/95 backdrop-blur-md border-t border-[var(--line)] flex items-center justify-around py-2 px-2 shadow-lg"
      aria-label="Mobile Bottom Navigation"
    >
      {links.map(({ href, label, icon: Icon }) => {
        const isActive =
          pathname === href || (href === '/explore' && (pathname === '/' || pathname === '/home'));

        return (
          <Link
            key={href}
            href={href}
            className={`flex flex-col items-center justify-center py-1 px-3 rounded-xl transition ${
              isActive
                ? 'text-[var(--orange)] font-bold'
                : 'text-[var(--muted)] hover:text-[var(--ink)]'
            }`}
          >
            <Icon className="w-5 h-5 mb-0.5" />
            <span className="text-[10px]">{label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
