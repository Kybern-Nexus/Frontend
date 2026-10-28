'use client';

import { useQuery } from '@tanstack/react-query';
import api from '@/config/axiosConfig';
import { useAuth } from '@/hooks/useAuth';

interface Thread {
  id: string;
  store_id: string;
  buyer_id: string;
  store_name: string;
  buyer_name: string;
  created_at: string;
}

// The conversation listing has no message/read cursor. Opening a thread must
// not fabricate a server-backed unread count or persist private activity locally.
export function markConversationAsRead(_conversationId: string) {
  void _conversationId;
}

export function useUnreadConversations() {
  const { user } = useAuth();

  const threadsQuery = useQuery({
    queryKey: ['conversations-unread', user?.id],
    queryFn: async () => {
      const res = await api.get<{ items: Thread[] }>('/api/v1/conversations');
      return res.data.items || [];
    },
    enabled: Boolean(user?.id),
    staleTime: 10000,
    refetchInterval: 15000,
  });

  return {
    unreadCount: 0,
    threads: threadsQuery.data || [],
    isLoading: threadsQuery.isLoading,
  };
}
