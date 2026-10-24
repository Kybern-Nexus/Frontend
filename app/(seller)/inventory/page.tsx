import React from 'react';
import type { Metadata } from 'next';
import PlatformHeader from '@/components/navigation/PlatformHeader';
import PlatformFooter from '@/components/navigation/PlatformFooter';
import InventoryManagement from '@/components/inventory/InventoryManagement';

export const metadata: Metadata = {
  title: 'Products & Inventory · MartsPlaza',
  description:
    'Manage your products, variant stock levels, restocks, external sales, and pricing boundaries on MartsPlaza.',
};

export default function InventoryPage() {
  return (
    <div className="min-h-screen flex flex-col bg-[var(--paper)] text-[var(--ink)]">
      <PlatformHeader />
      <main className="flex-1">
        <InventoryManagement />
      </main>
      <PlatformFooter />
    </div>
  );
}
