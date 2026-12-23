'use client';

import { useEffect, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';

/**
 * Connects to WS /api/v1/conversations/{id}/ws using session cookies for
 * instant real-time updates ("thread.updated" & "marts.typing").
 */
export function useConversationSocket(conversationId: string | null | undefined, enabled = true) {
  const queryClient = useQueryClient();
  const [connected, setConnected] = useState(false);
  const [martsTyping, setMartsTyping] = useState(false);
  const typingTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (!enabled || !conversationId || typeof window === 'undefined') {
      setConnected(false);
      setMartsTyping(false);
      return;
    }

    let cancelled = false;
    let ws: WebSocket | null = null;
    let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
    let pingTimer: ReturnType<typeof setInterval> | null = null;
    let attempt = 0;

    const apiBase = (process.env.NEXT_PUBLIC_API_BASE_URL || window.location.origin).replace(
      /\/+$/,
      ''
    );
    const wsBase = apiBase.replace(/^https:\/\//i, 'wss://').replace(/^http:\/\//i, 'ws://');
    const url = `${wsBase}/api/v1/conversations/${encodeURIComponent(conversationId)}/ws`;

    const connect = () => {
      if (cancelled) return;
      try {
        ws = new WebSocket(url);
      } catch {
        scheduleReconnect();
        return;
      }

      ws.onopen = () => {
        if (cancelled) return;
        attempt = 0;
        setConnected(true);
        pingTimer = setInterval(() => {
          if (ws && ws.readyState === WebSocket.OPEN) {
            ws.send('ping');
          }
        }, 20_000);
      };

      ws.onmessage = (event) => {
        if (cancelled || typeof event.data !== 'string') return;
        try {
          const msg = JSON.parse(event.data) as { event?: string };
          if (msg.event === 'marts.typing') {
            setMartsTyping(true);
            if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
            typingTimerRef.current = setTimeout(() => setMartsTyping(false), 20_000);
          } else if (msg.event === 'thread.updated') {
            setMartsTyping(false);
            void queryClient.invalidateQueries({ queryKey: ['conversation', conversationId] });
            void queryClient.invalidateQueries({ queryKey: ['conversations'] });
            void queryClient.invalidateQueries({ queryKey: ['merchant-conversation'] });
            void queryClient.invalidateQueries({ queryKey: ['offers'] });
          }
        } catch {
          // ignore
        }
      };

      ws.onerror = () => setConnected(false);
      ws.onclose = () => {
        setConnected(false);
        if (pingTimer) {
          clearInterval(pingTimer);
          pingTimer = null;
        }
        if (!cancelled) scheduleReconnect();
      };
    };

    const scheduleReconnect = () => {
      if (cancelled) return;
      attempt += 1;
      const delayMs = Math.min(15_000, 1_000 * Math.pow(2, Math.min(attempt, 4)));
      reconnectTimer = setTimeout(connect, delayMs);
    };

    connect();

    return () => {
      cancelled = true;
      if (reconnectTimer) clearTimeout(reconnectTimer);
      if (pingTimer) clearInterval(pingTimer);
      if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
      setConnected(false);
      setMartsTyping(false);
      try {
        ws?.close();
      } catch {
        // ignore
      }
    };
  }, [conversationId, enabled, queryClient]);

  return { connected, martsTyping };
}
