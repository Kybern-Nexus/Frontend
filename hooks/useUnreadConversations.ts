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
  message_version?: number;
  unread?: boolean;
}

export async function markConversationAsRead(conversationId: string): Promise<void> {
  if (!conversationId) return;
  try {
    await api.post(`/api/v1/conversations/${encodeURIComponent(conversationId)}/read`);
  } catch {
    // Guest sessions and transient read-cursor failures should not block viewing messages.
  }
}

export function useUnreadConversations() {
  const { user } = useAuth();

  const threadsQuery = useQuery({
    queryKey: ['conversations-unread', user?.id],
    queryFn: async () => {
      const res = await api.get<{ items: Thread[]; unread_count?: number }>(
        '/api/v1/conversations',
        { params: { page: 1, size: 50 } }
      );
      return {
        items: res.data.items || [],
        unreadCount: res.data.unread_count ?? 0,
      };
    },
    enabled: Boolean(user?.id),
    staleTime: 10000,
    refetchInterval: 15000,
    retry: false,
  });

  return {
    unreadCount: threadsQuery.data?.unreadCount ?? 0,
    threads: threadsQuery.data?.items || [],
    isLoading: threadsQuery.isLoading,
  };
}
