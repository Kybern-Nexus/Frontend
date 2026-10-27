'use client';

import { useState, useEffect, useMemo } from 'react';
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

const STORAGE_KEY_PREFIX = 'marts_conv_read_';

export function markConversationAsRead(conversationId: string) {
  if (typeof window === 'undefined' || !conversationId) return;
  try {
    localStorage.setItem(`${STORAGE_KEY_PREFIX}${conversationId}`, new Date().toISOString());
    window.dispatchEvent(
      new CustomEvent('marts-conversation-read', { detail: { conversationId } })
    );
  } catch {
    // ignore localStorage errors
  }
}

export function useUnreadConversations() {
  const { user } = useAuth();
  const [readTick, setReadTick] = useState(0);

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

  useEffect(() => {
    const handleReadEvent = () => {
      setReadTick((prev) => prev + 1);
    };

    window.addEventListener('marts-conversation-read', handleReadEvent);
    window.addEventListener('storage', handleReadEvent);

    return () => {
      window.removeEventListener('marts-conversation-read', handleReadEvent);
      window.removeEventListener('storage', handleReadEvent);
    };
  }, []);

  const unreadCount = useMemo(() => {
    if (!user || !threadsQuery.data) return 0;
    // readTick is a dependency so re-evaluation happens whenever a conversation is read
    void readTick;
    const threads = threadsQuery.data || [];
    let count = 0;
    for (const t of threads) {
      if (typeof window === 'undefined') continue;
      const lastRead = localStorage.getItem(`${STORAGE_KEY_PREFIX}${t.id}`);
      if (!lastRead) {
        count++;
      } else {
        const readTime = new Date(lastRead).getTime();
        const createdTime = new Date(t.created_at).getTime();
        if (createdTime > readTime) {
          count++;
        }
      }
    }
    return count;
  }, [user, threadsQuery.data, readTick]);

  return {
    unreadCount,
    threads: threadsQuery.data || [],
    isLoading: threadsQuery.isLoading,
  };
}
