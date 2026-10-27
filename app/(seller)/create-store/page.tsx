import React from 'react';
import type { Metadata } from 'next';
import StoreSetupWizard from '@/components/store/StoreSetupWizard';

export const metadata: Metadata = {
  title: 'Set Up Your Store · MartsPlaza',
  description:
    'Give your store a home on MartsPlaza. Set opening hours, merchant presence, and shareable storefront.',
};

export default function CreateStorePage() {
  return <StoreSetupWizard />;
}
