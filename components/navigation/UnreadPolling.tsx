'use client';

import { useUnreadConversations } from '@/hooks/useUnreadConversations';
import { useUnreadNotifications } from '@/hooks/useUnreadNotifications';

/** One interval owner per tab; navigation components share the query cache. */
export default function UnreadPolling() {
  useUnreadConversations(true);
  useUnreadNotifications(true);
  return null;
}
