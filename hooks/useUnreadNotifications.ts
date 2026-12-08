'use client';

import { pollingInterval } from '@/lib/query-polling';

import { useQuery } from '@tanstack/react-query';
import api from '@/config/axiosConfig';
import { useAuth } from '@/hooks/useAuth';

export function useUnreadNotifications(poll = false) {
  const { user, isInitializing } = useAuth();

  const query = useQuery({
    queryKey: ['notifications', user?.id, 'unread-count'],
    enabled: Boolean(user?.id) && !isInitializing,
    queryFn: async () => {
      const res = await api.get<{ unread_count: number }>('/api/v1/notifications', {
        params: { unread_only: true, limit: 1, offset: 0 },
      });
      return res.data.unread_count ?? 0;
    },
    staleTime: 30000,
    refetchInterval: poll ? pollingInterval(60000) : false,
    retry: false,
  });

  return {
    unreadCount: query.data ?? 0,
    isLoading: query.isLoading,
  };
}
