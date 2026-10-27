import type { Metadata } from 'next';
import MerchantConversations from '@/components/seller/MerchantConversations';

export const metadata: Metadata = {
  title: 'Store Conversations · MartsPlaza',
  robots: { index: false, follow: false },
};

export default function ConversationsPage() {
  return <MerchantConversations />;
}
