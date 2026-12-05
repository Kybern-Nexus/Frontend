'use client';

import { InlineAlert } from '@/components/ui/inline-alert';
import { SkeletonBar } from '@/components/ui/loading-skeletons';
import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import api from '@/config/axiosConfig';
import styles from './NotificationsView.module.css';

type PushStatus = {
  available: boolean;
  registered: boolean;
  delivery_available: boolean;
  public_key: string | null;
  registration_token: string;
};

export default function BrowserPushPreferences({ userId }: { userId: string }) {
  const [supported, setSupported] = useState(false);
  const [busy, setBusy] = useState(false);
  const [permission, setPermission] = useState<NotificationPermission | null>(null);
  const [registeredLocally, setRegisteredLocally] = useState(false);
  const [message, setMessage] = useState('');
  useEffect(() => {
    let mounted = true;
    const inspect = () => {
      const available =
        window.isSecureContext &&
        'serviceWorker' in navigator &&
        'PushManager' in window &&
        'Notification' in window;
      setSupported(available);
      if (!available) return;
      setPermission(Notification.permission);
      void navigator.serviceWorker
        .getRegistration('/notification-sw.js')
        .then((registration) => registration?.pushManager.getSubscription())
        .then((subscription) => {
          if (mounted) setRegisteredLocally(Boolean(subscription));
        })
        .catch(() => {
          if (mounted) setRegisteredLocally(false);
        });
    };
    inspect();
    window.addEventListener('focus', inspect);
    return () => {
      mounted = false;
      window.removeEventListener('focus', inspect);
    };
  }, []);
  const query = useQuery({
    queryKey: ['browser-push', userId],
    queryFn: async () => (await api.get<PushStatus>('/api/v1/notifications/push')).data,
  });

  async function enable() {
    if (!query.data?.public_key) return;
    setBusy(true);
    setMessage('');
    let created: PushSubscription | null = null;
    try {
      // Permission stays inside the user's click, before registration awaits.
      const permission = await Notification.requestPermission();
      setPermission(permission);
      if (permission !== 'granted') {
        setMessage(
          'Notifications were not enabled. You can change permission in your browser settings.'
        );
        return;
      }
      const registration = await navigator.serviceWorker.register('/notification-sw.js');
      await navigator.serviceWorker.ready;
      const encoded = query.data.public_key.replace(/-/g, '+').replace(/_/g, '/');
      const raw = atob(encoded + '='.repeat((4 - (encoded.length % 4)) % 4));
      const key = Uint8Array.from(raw, (character) => character.charCodeAt(0));
      const existing = await registration.pushManager.getSubscription();
      const subscription =
        existing ??
        (await registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: key,
        }));
      if (!existing) created = subscription;
      const serialized = subscription.toJSON();
      await api.put('/api/v1/notifications/push', {
        subscription: { endpoint: serialized.endpoint, keys: serialized.keys },
        registration_token: query.data.registration_token,
      });
      setRegisteredLocally(true);
      const refreshed = await query.refetch();
      setMessage(
        refreshed.data?.delivery_available
          ? 'Browser notifications enabled for this sign-in.'
          : 'This browser is registered. Push delivery is not available yet.'
      );
    } catch {
      if (created) await created.unsubscribe().catch(() => false);
      setMessage(
        'Could not register this browser. Try again, or reset browser notifications if this browser was used for another sign-in.'
      );
    } finally {
      setBusy(false);
    }
  }

  async function disable() {
    setBusy(true);
    setMessage('');
    try {
      // Revoke server delivery first, even if local browser cleanup later fails.
      await api.delete('/api/v1/notifications/push');
      await query.refetch();
      const registration = await navigator.serviceWorker.getRegistration('/notification-sw.js');
      const subscription = await registration?.pushManager.getSubscription();
      if (subscription && !(await subscription.unsubscribe()))
        throw new Error('Unsubscribe failed');
      setRegisteredLocally(false);
      setMessage('Browser notifications reset.');
    } catch {
      setMessage('Could not finish resetting browser notifications. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  const isPushEnabled = Boolean(
    query.data?.registered && registeredLocally && permission === 'granted'
  );

  return (
    <div className={styles.preferencesBody}>
      {query.isLoading ? (
        <div className="py-2" role="status" aria-label="Checking browser registration">
          <SkeletonBar className="h-6 w-full rounded-lg" />
        </div>
      ) : query.isError ? (
        <InlineAlert as="div" role="alert">
          <p>Unable to load browser notification settings.</p>
          <button type="button" className={styles.actionBtn} onClick={() => void query.refetch()}>
            Try again
          </button>
        </InlineAlert>
      ) : (
        <>
          {!supported ? (
            <p className={styles.itemText}>
              Push notifications require HTTPS and a supported browser.
            </p>
          ) : (
            <div className="space-y-2">
              <label className={styles.preferenceRow}>
                <span>
                  Push notifications
                  <span className="block text-[11px] font-normal text-[var(--muted)]">
                    {busy
                      ? 'Updating browser notifications…'
                      : !query.data?.available
                        ? 'Not available on this server yet'
                        : isPushEnabled
                          ? 'Enabled for this browser and sign-in'
                          : 'Receive instant alerts in this browser'}
                  </span>
                </span>
                <input
                  type="checkbox"
                  checked={isPushEnabled}
                  disabled={busy || !query.data?.available}
                  onChange={(event) => {
                    if (event.target.checked) void enable();
                    else void disable();
                  }}
                />
              </label>
              {query.data?.registered && !isPushEnabled && (
                <button
                  type="button"
                  className={styles.actionBtn}
                  disabled={busy}
                  onClick={() => void disable()}
                >
                  Reset browser registration
                </button>
              )}
            </div>
          )}
        </>
      )}
      {message && (
        <p role="status" className="text-xs text-[var(--muted)] mt-2">
          {message}
        </p>
      )}
    </div>
  );
}
