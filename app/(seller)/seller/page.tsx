import React from 'react';
import type { Metadata } from 'next';
import PlatformHeader from '@/components/navigation/PlatformHeader';
import PlatformFooter from '@/components/navigation/PlatformFooter';
import MerchantDashboard from '@/components/seller/MerchantDashboard';

export const metadata: Metadata = {
  title: 'Merchant Dashboard · MartsPlaza',
  description:
    'Overview of your shop, sales performance, orders, catalog health, and daily actions on MartsPlaza.',
};

export default function SellerDashboardPage() {
  return (
    <div className="min-h-screen flex flex-col bg-[var(--paper)] text-[var(--ink)]">
      <PlatformHeader />
      <main className="flex-1">
        <MerchantDashboard />
      </main>
      <PlatformFooter />
    </div>
  );
}
