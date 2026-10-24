import React from 'react';
import type { Metadata } from 'next';
import PlatformHeader from '@/components/navigation/PlatformHeader';
import PlatformFooter from '@/components/navigation/PlatformFooter';
import StoreSetupWizard from '@/components/store/StoreSetupWizard';

export const metadata: Metadata = {
  title: 'Set Up Your Store · MartsPlaza',
  description:
    'Give your store a home on MartsPlaza. Set opening hours, merchant presence, and shareable storefront.',
};

export default function CreateStorePage() {
  return (
    <div className="min-h-screen flex flex-col bg-[var(--paper)] text-[var(--ink)]">
      <PlatformHeader />
      <main className="flex-1">
        <StoreSetupWizard />
      </main>
      <PlatformFooter />
    </div>
  );
}
