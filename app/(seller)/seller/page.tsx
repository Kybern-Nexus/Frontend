import React from 'react';
import type { Metadata } from 'next';
import MerchantDashboard from '@/components/seller/MerchantDashboard';

export const metadata: Metadata = {
  title: 'Merchant Dashboard · MartsPlaza',
  description:
    'Overview of your shop, sales performance, orders, catalog health, and daily actions on MartsPlaza.',
};

export default function SellerDashboardPage() {
  return <MerchantDashboard />;
}
