'use client';

import React from 'react';
import Link from 'next/link';

import MartsPlazaLogo from './MartsPlazaLogo';
import { useAuth } from '@/hooks/useAuth';
import { useUpgradeToSeller } from '@/hooks/useUpgradeToSeller';

export default function PlatformFooter() {
  const { user } = useAuth();
  const sellerUpgrade = useUpgradeToSeller();
  return (
    <footer className="border-t border-[var(--line)] bg-[var(--surface)] text-[var(--muted)] pt-12 pb-24 md:py-12 px-4 sm:px-6 lg:px-8 mt-12 transition-colors">
      <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-6 text-xs text-center md:text-left">
        <div>
          <div className="mb-2 flex items-center justify-center md:justify-start">
            <MartsPlazaLogo className="h-6 w-auto" />
          </div>
          <p className="leading-relaxed">Your market. Your people. Your kind of deal.</p>
          <small className="text-[10px] block mt-1">
            Independent stores and real conversations across Nigeria.
          </small>
        </div>

        <nav
          className="flex flex-wrap items-center justify-center gap-6 font-semibold"
          aria-label="Footer navigation"
        >
          <Link href="/" className="hover:text-[var(--orange)] transition">
            Explore
          </Link>
          {user?.role === 'MERCHANT' ? (
            user.has_store === false ? (
              <Link href="/create-store" className="hover:text-[var(--orange)] transition">
                Complete store setup
              </Link>
            ) : (
              <Link href="/seller" className="hover:text-[var(--orange)] transition">
                Merchant Workspace
              </Link>
            )
          ) : user ? (
            <button
              type="button"
              disabled={sellerUpgrade.isPending}
              onClick={() => sellerUpgrade.startSellerUpgrade()}
              className="hover:text-[var(--orange)] transition cursor-pointer disabled:opacity-50"
            >
              {sellerUpgrade.isPending ? 'Opening…' : 'Open a store'}
            </button>
          ) : (
            <Link href="/create-store" className="hover:text-[var(--orange)] transition">
              Open a store
            </Link>
          )}
          <Link href="/messages" className="hover:text-[var(--orange)] transition">
            Conversations
          </Link>
          <Link href="/orders" className="hover:text-[var(--orange)] transition">
            My Orders
          </Link>
        </nav>
      </div>
    </footer>
  );
}
