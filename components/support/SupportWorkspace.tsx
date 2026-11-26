'use client';

import { InlineAlert } from '@/components/ui/inline-alert';
import { useEffect, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { isAxiosError } from 'axios';
import api from '@/config/axiosConfig';
import { useAuth } from '@/hooks/useAuth';
import CaseActions from './CaseActions';
import WorkPanel from './WorkPanel';
import type { DisputeCard } from '@/components/commerce/item-disputes';
import styles from '@/components/commerce/checkout.module.css';

type Access = {
  staff_name: string;
  state: 'invited' | 'active';
  permissions: string[];
  mfa_verified: boolean;
};
type Queue = {
  total: number;
  items: {
    id: string;
    reference: string;
    store_name: string;
    buyer_name: string;
    opened_at: string;
  }[];
};
type Detail = DisputeCard & {
  case_version: string;
  requires_return_resolution?: boolean;
  has_more_messages: boolean;
  messages: { id: string; author: string; text: string | null; evidence: { id: string }[] }[];
};
function problem(error: unknown) {
  return isAxiosError(error) && typeof error.response?.data?.detail === 'string'
    ? error.response.data.detail
    : 'The request could not be confirmed. Please try again.';
}

export default function SupportWorkspace() {
  const { user, isInitializing } = useAuth();
  return (
    <SupportSession key={user?.id ?? 'anonymous'} user={user} isInitializing={isInitializing} />
  );
}

function SupportSession({
  user,
  isInitializing,
}: {
  user: ReturnType<typeof useAuth>['user'];
  isInitializing: boolean;
}) {
  const [setup, setSetup] = useState<{ secret: string; expires: number } | null>(null);
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<string | null>(null);
  const [discussionPage, setDiscussionPage] = useState(1);
  const [actionLocked, setActionLocked] = useState(false);
  const access = useQuery({
    queryKey: ['support-access', user?.id],
    enabled: Boolean(user),
    retry: false,
    gcTime: 0,
    refetchInterval: 30000,
    queryFn: async ({ signal }) =>
      (await api.get<Access>('/api/v1/support/access', { signal })).data,
  });
  const refreshAccess = access.refetch;
  const verified = access.isSuccess && !access.isError && access.data.mfa_verified;
  const queue = useQuery({
    queryKey: ['support-cases', user?.id, page, search],
    enabled: verified && Boolean(access.data?.permissions.includes('cases.read')),
    retry: false,
    gcTime: 0,
    queryFn: async ({ signal }) =>
      (await api.get<Queue>('/api/v1/support/cases', { params: { page, q: search }, signal })).data,
  });
  const detail = useQuery({
    queryKey: ['support-case', user?.id, selected, discussionPage],
    enabled: verified && Boolean(selected),
    retry: false,
    gcTime: 0,
    queryFn: async ({ signal }) =>
      (
        await api.get<Detail>(`/api/v1/support/cases/${selected}`, {
          params: { page: discussionPage },
          signal,
        })
      ).data,
  });
  useEffect(() => {
    if (!setup) return;
    const timer = setTimeout(() => setSetup(null), Math.max(0, setup.expires - Date.now()));
    return () => clearTimeout(timer);
  }, [setup]);
  useEffect(() => {
    if (
      (isAxiosError(queue.error) && queue.error.response?.status === 403) ||
      (isAxiosError(detail.error) && detail.error.response?.status === 403)
    )
      void refreshAccess();
  }, [queue.error, detail.error, refreshAccess]);

  async function begin() {
    setBusy(true);
    setMessage('');
    try {
      const response = await api.post<{ secret: string; expires_in_seconds: number }>(
        '/api/v1/support/mfa/enroll'
      );
      setSetup({
        secret: response.data.secret,
        expires: Date.now() + response.data.expires_in_seconds * 1000,
      });
    } catch (error) {
      setMessage(problem(error));
    } finally {
      setBusy(false);
    }
  }
  async function verify(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setMessage('');
    try {
      await api.post('/api/v1/support/mfa/verify', { code });
      setSetup(null);
      await access.refetch();
    } catch (error) {
      setMessage(problem(error));
    } finally {
      setCode('');
      setBusy(false);
    }
  }
  return (
    <div className={styles.page}>
      <main className={styles.main}>
        <div className={styles.top}>
          <div>
            <span className={styles.eyebrow}>MARTSPLAZA SUPPORT</span>
            <h1>Support workspace</h1>
            <p className={styles.caption}>Private access for invited staff.</p>
          </div>
          <Link className={styles.link} href="/">
            Back to MartsPlaza
          </Link>
        </div>
        {isInitializing || (user && access.isPending) ? (
          <p role="status">Checking support access…</p>
        ) : !user ? (
          <Link href="/login" className={styles.link}>
            Sign in to continue
          </Link>
        ) : access.isError ? (
          <section className={styles.card}>
            <h2>Support access unavailable</h2>
            <InlineAlert as="p" role="alert">
              {problem(access.error)}
            </InlineAlert>
            <button className={styles.button} onClick={() => void access.refetch()}>
              Check access again
            </button>
          </section>
        ) : access.data && !verified ? (
          <section className={styles.card}>
            <h2>
              {access.data.state === 'invited'
                ? 'Set up your authenticator'
                : 'Verify your support session'}
            </h2>
            <p className={styles.caption}>
              Use an authenticator app for your MartsPlaza support account. Verification applies
              only to this browser session and expires automatically.
            </p>
            {access.data.state === 'invited' && (
              <>
                <button className={styles.button} disabled={busy} onClick={() => void begin()}>
                  Begin authenticator setup
                </button>
                {setup && (
                  <div className={styles.notice}>
                    <p>
                      In your authenticator, add a time-based account named MartsPlaza support and
                      enter this setup key. Keep it private.
                    </p>
                    <code style={{ overflowWrap: 'anywhere' }}>{setup.secret}</code>
                    <p>
                      This setup expires after five minutes. Enter the six-digit code below to
                      finish.
                    </p>
                    <button className={styles.link} type="button" onClick={() => setSetup(null)}>
                      Hide setup key
                    </button>
                  </div>
                )}
              </>
            )}
            <form onSubmit={verify} className={styles.form}>
              <label>
                Authenticator code
                <input
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  pattern="[0-9]{6}"
                  maxLength={6}
                  value={code}
                  onChange={(event) => setCode(event.target.value.replace(/[^0-9]/g, ''))}
                  required
                  disabled={busy}
                />
              </label>
              <button className={styles.button} disabled={busy || code.length !== 6}>
                {busy ? 'Verifying…' : 'Verify support access'}
              </button>
            </form>
            {message && (
              <InlineAlert as="p" role="alert">
                {message}
              </InlineAlert>
            )}
          </section>
        ) : verified && access.data ? (
          <div className={styles.stack}>
            <p className={styles.notice}>
              Signed in as {access.data.staff_name}. Case decisions and financial transfers are
              separate operations.
            </p>
            <WorkPanel account={user.id} />
            {!access.data.permissions.includes('cases.read') ? (
              <p>No case-reading permission is assigned to your staff account.</p>
            ) : (
              <section className={styles.card} aria-label="Assigned support cases">
                <h2>Your assigned cases</h2>
                <label>
                  Find assigned cases
                  <input
                    value={search}
                    maxLength={80}
                    disabled={actionLocked}
                    onChange={(event) => {
                      setSearch(event.target.value);
                      setPage(1);
                    }}
                  />
                </label>
                {queue.isPending ? (
                  <p role="status">Loading assigned cases…</p>
                ) : queue.isError ? (
                  <InlineAlert as="p" role="alert">
                    {problem(queue.error)}
                  </InlineAlert>
                ) : (
                  queue.data && (
                    <>
                      <p>
                        {queue.data.total} assigned case{queue.data.total === 1 ? '' : 's'}
                      </p>
                      {queue.data.items.map((item) => (
                        <div className={styles.item} key={item.id}>
                          <div>
                            <h3>{item.reference}</h3>
                            <p>
                              {item.store_name} · {item.buyer_name}
                            </p>
                            <button
                              className={styles.link}
                              type="button"
                              disabled={actionLocked}
                              onClick={() => {
                                setSelected(item.id);
                                setDiscussionPage(1);
                              }}
                            >
                              Open case {item.reference}
                            </button>
                          </div>
                        </div>
                      ))}
                      {queue.data.total === 0 && <p>No cases are assigned to you.</p>}
                      <div className={styles.top}>
                        <button
                          className={`${styles.button} ${styles.secondary}`}
                          disabled={actionLocked || page === 1}
                          onClick={() => setPage((value) => value - 1)}
                        >
                          Previous cases
                        </button>
                        <span>Page {page}</span>
                        <button
                          className={`${styles.button} ${styles.secondary}`}
                          disabled={actionLocked || page * 20 >= queue.data.total}
                          onClick={() => setPage((value) => value + 1)}
                        >
                          Next cases
                        </button>
                      </div>
                    </>
                  )
                )}
              </section>
            )}
            {selected && (
              <section className={styles.card} aria-label="Support case detail">
                <button
                  type="button"
                  className={styles.link}
                  disabled={detail.isFetching}
                  onClick={() => void detail.refetch()}
                >
                  Refresh case
                </button>
                {detail.isPending ? (
                  <p role="status">Loading case…</p>
                ) : detail.isError ? (
                  <InlineAlert as="p" role="alert">
                    {problem(detail.error)}
                  </InlineAlert>
                ) : (
                  detail.data && (
                    <>
                      <h2>{detail.data.reference}</h2>
                      <p>Case status: {detail.data.state.replaceAll('_', ' ')}</p>
                      {detail.data.items.map((item) => (
                        <p key={item.item_id}>
                          <strong>{item.product_name}</strong> · {item.variant_name} ·{' '}
                          {item.quantity} {item.unit_name}
                        </p>
                      ))}
                      {detail.data.human_decision && (
                        <div className={styles.notice}>
                          <h3>Recorded human decision</h3>
                          <p>{detail.data.human_decision.reason}</p>
                        </div>
                      )}
                      <h3>Case discussion</h3>
                      {detail.data.messages.map((entry) => (
                        <article key={entry.id} className={styles.item}>
                          <div>
                            <strong>{entry.author}</strong>
                            {entry.text && <p style={{ whiteSpace: 'pre-wrap' }}>{entry.text}</p>}
                            {entry.evidence.map((photo, index) => (
                              <p key={photo.id}>
                                <a
                                  className={styles.link}
                                  href={`/api/v1/support/cases/${selected}/evidence/${photo.id}`}
                                >
                                  Download photo evidence {index + 1}
                                </a>
                              </p>
                            ))}
                          </div>
                        </article>
                      ))}
                      <div className={styles.top}>
                        <button
                          className={`${styles.button} ${styles.secondary}`}
                          disabled={actionLocked || discussionPage === 1}
                          onClick={() => setDiscussionPage((value) => value - 1)}
                        >
                          Newer discussion
                        </button>
                        <span>Discussion page {discussionPage}</span>
                        <button
                          className={`${styles.button} ${styles.secondary}`}
                          disabled={actionLocked || !detail.data.has_more_messages}
                          onClick={() => setDiscussionPage((value) => value + 1)}
                        >
                          Older discussion
                        </button>
                      </div>
                    </>
                  )
                )}
                {detail.data &&
                  !(
                    isAxiosError(detail.error) &&
                    [401, 403, 404].includes(detail.error.response?.status ?? 0)
                  ) && (
                    <CaseActions
                      key={selected}
                      data={detail.data}
                      permissions={access.data.permissions}
                      readUnavailable={detail.isError}
                      onRefresh={() => detail.refetch()}
                      onLock={setActionLocked}
                    />
                  )}
              </section>
            )}
          </div>
        ) : null}
      </main>
    </div>
  );
}
