'use client';
import { useMemo, useSyncExternalStore } from 'react';
const event = 'martsplaza-finds-change';
function subscribe(notify: () => void) {
  window.addEventListener('storage', notify);
  window.addEventListener(event, notify);
  return () => {
    window.removeEventListener('storage', notify);
    window.removeEventListener(event, notify);
  };
}
export function useLocalFinds(key: 'martsplaza-liked' | 'martsplaza-saved') {
  const raw = useSyncExternalStore(
    subscribe,
    () => {
      try {
        return localStorage.getItem(key) || '[]';
      } catch {
        return '[]';
      }
    },
    () => '[]'
  );
  const ids = useMemo<string[]>(() => {
    try {
      const value = JSON.parse(raw);
      return Array.isArray(value)
        ? value
            .filter((id): id is string => typeof id === 'string' && /^[0-9a-f-]{36}$/.test(id))
            .slice(0, 100)
        : [];
    } catch {
      return [];
    }
  }, [raw]);
  function update(fn: (current: string[]) => string[]) {
    try {
      localStorage.setItem(key, JSON.stringify([...new Set(fn(ids))].slice(0, 100)));
      window.dispatchEvent(new Event(event));
    } catch {
      /* Device storage can be unavailable. */
    }
  }
  return [ids, update] as const;
}
