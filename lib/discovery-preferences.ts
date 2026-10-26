'use client';
import { useCallback, useSyncExternalStore } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import api from '@/config/axiosConfig';
import { useAuth } from '@/hooks/useAuth';

export type DiscoveryPreferences = {
  revision: number;
  interests: string[];
  location: string | null;
  state: string | null;
  latitude: number | null;
  longitude: number | null;
  radius_km: number;
  personalization_enabled: boolean;
};
export type DiscoveryChoices = Omit<DiscoveryPreferences, 'revision'>;
export type DiscoveryOptions = { categories: string[]; locations: string[]; states: string[] };
export const defaultDiscovery: DiscoveryPreferences = {
  revision: 0,
  interests: [],
  location: null,
  state: null,
  latitude: null,
  longitude: null,
  radius_km: 50,
  personalization_enabled: false,
};
const storageKey = 'martsplaza-discovery-preferences';
const event = 'martsplaza-discovery-change';
function subscribe(notify: () => void) {
  window.addEventListener('storage', notify);
  window.addEventListener(event, notify);
  return () => {
    window.removeEventListener('storage', notify);
    window.removeEventListener(event, notify);
  };
}
function localSnapshot() {
  try {
    return localStorage.getItem(storageKey) || '';
  } catch {
    return '';
  }
}
function readLocal(raw: string): DiscoveryPreferences {
  try {
    const data = JSON.parse(raw);
    if (
      !Array.isArray(data.interests) ||
      !data.interests.every((x: unknown) => typeof x === 'string')
    )
      return defaultDiscovery;
    const point =
      typeof data.latitude === 'number' &&
      Number.isFinite(data.latitude) &&
      Math.abs(data.latitude) <= 90 &&
      typeof data.longitude === 'number' &&
      Number.isFinite(data.longitude) &&
      Math.abs(data.longitude) <= 180;
    return {
      ...defaultDiscovery,
      interests: data.interests.slice(0, 12),
      personalization_enabled: data.personalization_enabled === true,
      location: typeof data.location === 'string' ? data.location.slice(0, 250) || null : null,
      state: typeof data.state === 'string' ? data.state.slice(0, 100) || null : null,
      latitude: point ? data.latitude : null,
      longitude: point ? data.longitude : null,
      radius_km:
        typeof data.radius_km === 'number' && data.radius_km >= 1 && data.radius_km <= 500
          ? data.radius_km
          : 50,
    };
  } catch {
    return defaultDiscovery;
  }
}
export function discoveryLocationLabel(prefs: DiscoveryPreferences) {
  if (prefs.latitude !== null && prefs.longitude !== null) return `Within ${prefs.radius_km} km`;
  return prefs.state || prefs.location || 'Across Nigeria';
}
export function useDiscoveryPreferences() {
  const { user, isInitializing } = useAuth();
  const cache = useQueryClient();
  const raw = useSyncExternalStore(subscribe, localSnapshot, () => '');
  const local = readLocal(raw);
  const key = ['discovery-preferences', user?.id ?? 'guest'];
  const query = useQuery({
    queryKey: key,
    enabled: !!user && !isInitializing,
    retry: false,
    queryFn: async ({ signal }) =>
      (await api.get<DiscoveryPreferences>('/api/v1/discovery/preferences', { signal })).data,
    gcTime: 0,
  });
  const options = useQuery({
    queryKey: ['discovery-options'],
    retry: false,
    staleTime: 30000,
    queryFn: async ({ signal }) =>
      (await api.get<DiscoveryOptions>('/api/v1/discovery/options', { signal })).data,
  });
  const prefs = user ? (query.data ?? defaultDiscovery) : local;
  const save = useMutation({
    mutationFn: async (choices: DiscoveryChoices) => {
      if (user)
        return (
          await api.put<DiscoveryPreferences>('/api/v1/discovery/preferences', {
            ...choices,
            expected_revision: prefs.revision,
          })
        ).data;
      const next = { ...choices, revision: 0 };
      localStorage.setItem(storageKey, JSON.stringify(next));
      window.dispatchEvent(new Event(event));
      return next;
    },
    onSuccess: (data) => {
      cache.setQueryData(key, data);
      void cache.invalidateQueries({ queryKey: ['social-feed'] });
    },
    onError: () => {
      if (user) void query.refetch();
    },
  });
  const reset = useMutation({
    mutationFn: async () => {
      if (user)
        return (
          await api.post<DiscoveryPreferences>('/api/v1/discovery/preferences/reset', {
            expected_revision: prefs.revision,
          })
        ).data;
      localStorage.removeItem(storageKey);
      window.dispatchEvent(new Event(event));
      return defaultDiscovery;
    },
    onSuccess: (data) => {
      cache.setQueryData(key, data);
      void cache.invalidateQueries({ queryKey: ['social-feed'] });
    },
    onError: () => {
      if (user) void query.refetch();
    },
  });
  const accountId = user?.id;
  const recordSignal = useCallback(
    (productId: string, kind: 'view' | 'like' | 'save') => {
      if (!accountId || !prefs.personalization_enabled) return;
      void api.post('/api/v1/discovery/signals', { product_id: productId, kind }).catch(() => {});
    },
    [accountId, prefs.personalization_enabled]
  );
  return {
    prefs,
    recordSignal,
    options,
    query,
    save,
    reset,
    identityKey: accountId ?? 'guest',
    isAuthenticated: !!user,
    ready: !isInitializing && (!user || (!!query.data && !query.isError)),
    loading: isInitializing || (!!user && query.isPending),
    locationLabel: discoveryLocationLabel(prefs),
  };
}
