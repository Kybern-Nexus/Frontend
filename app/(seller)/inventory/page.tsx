import React from 'react';
import type { Metadata } from 'next';
import InventoryManagement from '@/components/inventory/InventoryManagement';

export const metadata: Metadata = {
  title: 'Products & Inventory · MartsPlaza',
  description:
    'Manage your products, variant stock levels, restocks, external sales, and pricing boundaries on MartsPlaza.',
};

export default function InventoryPage() {
  return <InventoryManagement />;
}
