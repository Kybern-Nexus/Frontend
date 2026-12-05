'use client';

import { useQuery } from '@tanstack/react-query';
import api from '@/config/axiosConfig';
import { useAuth } from '@/hooks/useAuth';

export function useUnreadNotifications() {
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
    staleTime: 15000,
    refetchInterval: 30000,
    retry: false,
  });

  return {
    unreadCount: query.data ?? 0,
    isLoading: query.isLoading,
  };
}
