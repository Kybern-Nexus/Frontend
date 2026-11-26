'use client';
import { InlineAlert } from '@/components/ui/inline-alert';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import { useAuth } from '@/hooks/useAuth';
import api from '@/config/axiosConfig';
import { cartSession } from '@/lib/cart-session';
import { rememberConversation } from '@/lib/conversation-return';
import Workspace from './workspace';
import styles from './messages.module.css';

export default function ConversationEntry({ viewerId }: { viewerId?: string }) {
  const { user, isInitializing } = useAuth();
  const [guest, setGuest] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const params = useSearchParams();
  const path = usePathname() + (params.size ? '?' + params.toString() : '');
  const login = '/login?next=' + encodeURIComponent(path);
  const account = user?.id || viewerId;
  useEffect(() => {
    if (account || isInitializing) return;
    let active = true;
    cartSession<{ participant_id: string }>('/api/v1/conversations/guest-session')
      .then((data) => {
        if (active) {
          setGuest(data.participant_id);
          setFailed(false);
        }
      })
      .catch(() => {
        if (active) setFailed(true);
      });
    return () => {
      active = false;
    };
  }, [account, isInitializing, attempt]);
  if (!account && !guest)
    return (
      <main className={styles.container}>
        <h1 className={styles.pageTitle}>Store conversations</h1>
        {failed ? (
          <InlineAlert as="div" role="alert" className={styles.emptyState}>
            <p>
              Your guest conversation session is unavailable. Sign in, or explicitly start a new
              guest session.
            </p>
            <Link href={login} onClick={() => rememberConversation(path)}>
              Sign in
            </Link>
            <button
              type="button"
              onClick={async () => {
                try {
                  await api.post('/api/v1/commerce/cart/session/reset');
                  setFailed(false);
                  setAttempt((a) => a + 1);
                } catch {
                  setFailed(true);
                }
              }}
            >
              Start a new guest session
            </button>
          </InlineAlert>
        ) : (
          <p role="status">Opening your conversations…</p>
        )}
      </main>
    );
  return (
    <>
      {!account && (
        <div className="mx-auto mt-4 w-[94%] max-w-[1320px] rounded-xl border border-[var(--line)] bg-[var(--surface)] p-4 text-sm">
          You’re chatting as a guest.{' '}
          <Link
            className="font-semibold underline"
            href={login}
            onClick={() => rememberConversation(path)}
          >
            Sign in
          </Link>{' '}
          or{' '}
          <Link
            className="font-semibold underline"
            href="/sign-up"
            onClick={() => rememberConversation(path)}
          >
            create an account
          </Link>{' '}
          to save this conversation to your account and accept a deal.
        </div>
      )}
      <Workspace key={account || guest!} viewerId={account || guest!} />
    </>
  );
}
