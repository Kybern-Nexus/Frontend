'use client';
import { InlineAlert } from '@/components/ui/inline-alert';
import { notificationLink } from '@/lib/notification-links';

import React, { useState } from 'react';
import Link from 'next/link';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Bell, Check, Trash2, ArrowRight } from 'lucide-react';
import api from '@/config/axiosConfig';
import { useAuth } from '@/hooks/useAuth';
import styles from './NotificationsView.module.css';
import NotificationPreferences from './NotificationPreferences';

interface NotificationItem {
  id: string;
  user_id: string;
  title: string;
  body: string;
  type: string;
  read: boolean;
  created_at: string;
  href?: string | null;
}

interface NotificationPage {
  notifications: NotificationItem[];
  total: number;
  unread_count: number;
  has_more: boolean;
}

export default function NotificationsView() {
  const { user, isInitializing } = useAuth();
  const queryClient = useQueryClient();
  const [filter, setFilter] = useState<'all' | 'unread'>('all');

  const [offset, setOffset] = useState(0);
  const pageSize = 25;
  const {
    data: page,
    isLoading,
    isError,
    refetch,
  } = useQuery<NotificationPage>({
    queryKey: ['notifications', user?.id, filter, offset],
    enabled: Boolean(user) && !isInitializing,
    queryFn: async () => {
      const res = await api.get<NotificationPage>('/api/v1/notifications', {
        params: { unread_only: filter === 'unread', limit: pageSize, offset },
      });
      return res.data;
    },
  });

  const markReadMutation = useMutation({
    mutationFn: async (notificationId: string) => {
      await api.post('/api/v1/notifications/read', undefined, {
        params: { notification_id: notificationId },
      });
    },
    onSuccess: () => {
      setOffset(0);
      void queryClient.invalidateQueries({ queryKey: ['notifications', user?.id] });
    },
  });

  const markAllReadMutation = useMutation({
    mutationFn: async () => {
      await api.post('/api/v1/notifications/read_all');
    },
    onSuccess: () => {
      setOffset(0);
      void queryClient.invalidateQueries({ queryKey: ['notifications', user?.id] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (notificationId: string) => {
      await api.delete(`/api/v1/notifications/delete/${encodeURIComponent(notificationId)}`);
    },
    onSuccess: () => {
      setOffset(0);
      void queryClient.invalidateQueries({ queryKey: ['notifications', user?.id] });
    },
  });

  if (isInitializing) {
    return (
      <div className={styles.wrap}>
        <p className="text-sm text-[var(--muted)]">Checking your session…</p>
      </div>
    );
  }

  if (!user) {
    return (
      <div className={styles.wrap}>
        <div className={styles.pageTop}>
          <div>
            <span className={styles.eyebrow}>Stay in the know</span>
            <h1 className={styles.pageTitle}>Your updates</h1>
            <p className={styles.subheading}>
              Sign in to view orders, conversations and important account updates.
            </p>
          </div>
        </div>
        <div className={styles.emptyCard}>
          <div className="w-12 h-12 rounded-full bg-[var(--peach)] text-[var(--orange)] flex items-center justify-center mx-auto mb-4">
            <Bell className="w-6 h-6" />
          </div>
          <h2 className={styles.emptyTitle}>Sign in to view notifications</h2>
          <p className={styles.emptyText}>
            Keep track of live order movements, negotiation offers, and store updates.
          </p>
          <Link href="/login" className={styles.primaryBtn}>
            Sign in to MartsPlaza <ArrowRight className="w-4 h-4 ml-1" />
          </Link>
        </div>
      </div>
    );
  }

  const unreadCount = page?.unread_count ?? 0;
  const filteredNotifications = page?.notifications ?? [];
  const changeFilter = (value: 'all' | 'unread') => {
    setOffset(0);
    setFilter(value);
  };

  return (
    <div className={styles.wrap}>
      <div className={styles.pageTop}>
        <div>
          <span className={styles.eyebrow}>Stay in the know</span>
          <h1 className={styles.pageTitle}>Your updates</h1>
          <p className={styles.subheading}>Orders, conversations and important account updates.</p>
        </div>
      </div>

      <NotificationPreferences key={user.id} userId={user.id} />
      <div className={styles.notificationToolbar}>
        <div className={styles.tabsGroup} role="group" aria-label="Notification filter">
          <button
            type="button"
            className={`${styles.tabBtn} ${filter === 'all' ? styles.tabBtnActive : ''}`}
            onClick={() => changeFilter('all')}
            aria-pressed={filter === 'all'}
          >
            All {page?.total ?? 0}
          </button>
          <button
            type="button"
            className={`${styles.tabBtn} ${filter === 'unread' ? styles.tabBtnActive : ''}`}
            onClick={() => changeFilter('unread')}
            aria-pressed={filter === 'unread'}
          >
            Unread {unreadCount}
          </button>
        </div>

        <button
          type="button"
          className={styles.textLink}
          disabled={unreadCount === 0 || markAllReadMutation.isPending}
          onClick={() => markAllReadMutation.mutate()}
        >
          {markAllReadMutation.isPending ? 'Updating…' : 'Mark all as read'}
        </button>
      </div>

      {(markReadMutation.isError || markAllReadMutation.isError || deleteMutation.isError) && (
        <InlineAlert as="p" role="alert">
          Unable to update your notifications. Please try again.
        </InlineAlert>
      )}
      {isLoading ? (
        <p className="text-sm text-[var(--muted)] py-8 text-center">Loading notifications…</p>
      ) : isError ? (
        <div className={styles.emptyCard}>
          <p className="text-sm text-red-500 mb-3">Unable to load your notifications.</p>
          <button type="button" onClick={() => void refetch()} className={styles.primaryBtn}>
            Try again
          </button>
        </div>
      ) : filteredNotifications.length > 0 ? (
        <section className={styles.notificationList} aria-label="Your notifications">
          {filteredNotifications.map((n) => (
            <article
              key={n.id}
              className={`${styles.notificationItem} ${!n.read ? styles.unread : ''}`}
            >
              <div className={styles.taskIcon}>
                <Bell className="w-4 h-4" />
              </div>
              <div className={styles.itemBody}>
                <div className={styles.itemHeader}>
                  <h2 className={styles.itemTitle}>{n.title}</h2>
                  {!n.read && <span className={styles.unreadDot} aria-label="Unread" />}
                </div>
                <p className={styles.itemText}>{n.body}</p>
                <div className={styles.itemMeta}>
                  <span>
                    {n.created_at
                      ? new Intl.DateTimeFormat('en-NG', {
                          dateStyle: 'medium',
                          timeStyle: 'short',
                        }).format(new Date(n.created_at))
                      : 'Recent update'}
                  </span>
                </div>
                <div className={styles.actions}>
                  {notificationLink(n.href) && (
                    <Link
                      href={notificationLink(n.href)!}
                      className={styles.actionBtn}
                      onClick={() => {
                        if (!n.read) markReadMutation.mutate(n.id);
                      }}
                    >
                      View update <ArrowRight className="w-3.5 h-3.5 inline ml-1" />
                    </Link>
                  )}
                  {!n.read && (
                    <button
                      type="button"
                      className={styles.actionBtn}
                      disabled={markReadMutation.isPending}
                      onClick={() => markReadMutation.mutate(n.id)}
                    >
                      <Check className="w-3.5 h-3.5 inline mr-1" />
                      Mark as read
                    </button>
                  )}
                  <button
                    type="button"
                    className={styles.deleteBtn}
                    disabled={deleteMutation.isPending}
                    onClick={() => deleteMutation.mutate(n.id)}
                    aria-label={`Delete notification: ${n.title}`}
                  >
                    <Trash2 className="w-3.5 h-3.5 inline mr-1" />
                    Delete
                  </button>
                </div>
              </div>
            </article>
          ))}
        </section>
      ) : (
        <section className={styles.emptyCard}>
          <h2 className={styles.emptyTitle}>
            {filter === 'unread' ? 'You’re all caught up.' : 'A little quiet, for now.'}
          </h2>
          <p className={styles.emptyText}>
            {filter === 'unread'
              ? 'You have no unread updates. Your previous updates are in All.'
              : 'Updates about your orders, conversations, and account activity will appear here.'}
          </p>
          {filter === 'unread' ? (
            <button type="button" className={styles.primaryBtn} onClick={() => changeFilter('all')}>
              View all updates
            </button>
          ) : (
            <Link href="/" className={styles.primaryBtn}>
              Keep discovering
            </Link>
          )}
        </section>
      )}
      {!isLoading && !isError && (offset > 0 || page?.has_more) && (
        <nav className={styles.actions} aria-label="Notification pages">
          <button
            type="button"
            className={styles.actionBtn}
            disabled={offset === 0}
            onClick={() => setOffset(Math.max(0, offset - pageSize))}
          >
            Previous
          </button>
          <span>Page {Math.floor(offset / pageSize) + 1}</span>
          <button
            type="button"
            className={styles.actionBtn}
            disabled={!page?.has_more}
            onClick={() => setOffset(offset + pageSize)}
          >
            Next
          </button>
        </nav>
      )}
    </div>
  );
}
