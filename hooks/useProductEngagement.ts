'use client';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import api from '@/config/axiosConfig';
import { useAuth } from './useAuth';

export function useProductEngagement(productId: string, enabled: boolean) {
  const { user } = useAuth();
  const cache = useQueryClient();
  const [error, setError] = useState('');
  const key = ['product-engagement', user?.id ?? 'guest', productId];
  const count = useQuery({
    queryKey: ['product-like-count', productId],
    enabled,
    queryFn: async () =>
      (await api.get<{ like_count: number }>(`/api/v1/engagement/products/${productId}/likes`))
        .data,
    staleTime: 30000,
    retry: false,
  });
  const state = useQuery({
    queryKey: key,
    enabled: enabled && Boolean(user),
    queryFn: async () =>
      (
        await api.get<{ liked: boolean; saved: boolean }>(
          `/api/v1/engagement/products/${productId}/me`
        )
      ).data,
    retry: false,
  });
  const change = useMutation({
    mutationFn: async ({ kind, active }: { kind: 'like' | 'save'; active: boolean }) => {
      if (!user) throw new Error('Sign in to keep likes and saved finds in your account.');
      const path = `/api/v1/engagement/products/${productId}/${kind}`;
      if (active) await api.put(path);
      else await api.delete(path);
    },
    onSuccess: async (_result, command) => {
      setError('');
      await Promise.all([
        cache.invalidateQueries({ queryKey: key }),
        cache.invalidateQueries({ queryKey: ['product-like-count', productId] }),
        ...(command.kind === 'save'
          ? [cache.invalidateQueries({ queryKey: ['social-feed'] })]
          : []),
      ]);
    },
    onError: (e) =>
      setError(user ? 'Your change could not be saved. Please try again.' : e.message),
  });
  return {
    user,
    liked: state.data?.liked ?? false,
    saved: state.data?.saved ?? false,
    likeCount: count.data?.like_count,
    busy: change.isPending || Boolean(user && state.isPending),
    error: error || (state.isError ? 'Your likes and saves could not be loaded.' : ''),
    change: (kind: 'like' | 'save', active: boolean) => change.mutate({ kind, active }),
  };
}
