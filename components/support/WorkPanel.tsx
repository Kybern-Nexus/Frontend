'use client';

import { InlineAlert } from '@/components/ui/inline-alert';
import { useEffect, useId, useState, type FormEvent } from 'react';
import { useQuery } from '@tanstack/react-query';
import { isAxiosError } from 'axios';
import api from '@/config/axiosConfig';
import styles from '@/components/commerce/checkout.module.css';
import CustomSelect from '../ui/customSelect';

type Work = { id: string; reference: string; kind: string; store_name: string };
type Detail = {
  id: string;
  reference: string;
  kind: string;
  version?: string;
  revision?: number;
  rating?: number;
  body?: string;
  reports?: string[];
  comments?: { id: string; body: string; role: string; photos: string[] }[];
  comments_page?: number;
  has_more_comments?: boolean;
  history: { action: string; reason?: string; at: string; comment_id?: string | null }[];
  state?: string;
  reason?: string;
  provider?: string;
  target_reference?: string;
  financial_hold?: boolean;
  settlement?: {
    checkout_total_minor: number;
    currency: string;
    bank_refund_verified: false;
    refund_amount_minor: null;
  };
  evidence?: { id: string; kind: string; label: string }[];
};
type Pending = { url: string; body: object };
export default function WorkPanel({ account }: { account: string }) {
  const [page, setPage] = useState(1);
  const [commentsPage, setCommentsPage] = useState(1);
  const [selected, setSelected] = useState<string | null>(null);
  const queue = useQuery({
    queryKey: ['support-work', account, page],
    retry: false,
    gcTime: 0,
    queryFn: async () =>
      (
        await api.get<{ total: number; items: Work[] }>('/api/v1/support/work', {
          params: { page },
        })
      ).data,
  });
  const detail = useQuery({
    queryKey: ['support-work-detail', account, selected, commentsPage],
    enabled: Boolean(selected),
    retry: false,
    gcTime: 0,
    queryFn: async () =>
      (
        await api.get<Detail>(`/api/v1/support/work/${selected}`, {
          params: { comments_page: commentsPage },
        })
      ).data,
  });
  const [locked, setLocked] = useState(false);
  return (
    <section className={styles.card} aria-label="Assigned moderation and financial reviews">
      <h2>Moderation and financial reviews</h2>
      {queue.isPending ? (
        <p role="status">Loading assigned work…</p>
      ) : queue.isError ? (
        <InlineAlert as="p" role="alert">
          Assigned work is unavailable.
        </InlineAlert>
      ) : (
        queue.data && (
          <>
            <p>{queue.data.total} assigned reviews</p>
            {queue.data.items.map((row) => (
              <div key={row.id} className={styles.item}>
                <div>
                  <h3>
                    {row.reference} · {row.store_name}
                  </h3>
                  <p>{row.kind}</p>
                  <button
                    className={styles.link}
                    disabled={locked}
                    onClick={() => {
                      setSelected(row.id);
                      setCommentsPage(1);
                    }}
                  >
                    Open review {row.reference}
                  </button>
                </div>
              </div>
            ))}
            {queue.data.total === 0 && <p>No moderation or financial reviews assigned.</p>}
            <button
              disabled={locked || page === 1}
              className={styles.button}
              onClick={() => setPage((n) => n - 1)}
            >
              Previous reviews
            </button>{' '}
            <button
              disabled={locked || page * 20 >= queue.data.total}
              className={styles.button}
              onClick={() => setPage((n) => n + 1)}
            >
              Next reviews
            </button>
          </>
        )
      )}
      {selected && (
        <>
          <button
            className={styles.link}
            disabled={detail.isFetching}
            onClick={() => void detail.refetch()}
          >
            Refresh assigned review
          </button>
          {detail.data?.kind === 'moderation' && (
            <div>
              <button
                className={styles.button}
                disabled={locked || commentsPage === 1}
                onClick={() => setCommentsPage((n) => n - 1)}
              >
                Previous comments
              </button>{' '}
              <button
                className={styles.button}
                disabled={locked || !detail.data.has_more_comments}
                onClick={() => setCommentsPage((n) => n + 1)}
              >
                More comments
              </button>
            </div>
          )}
          {detail.isError && (
            <InlineAlert as="p" role="alert">
              This assigned review could not be loaded.
            </InlineAlert>
          )}
          {detail.data &&
            !(
              isAxiosError(detail.error) &&
              [401, 403, 404].includes(detail.error.response?.status ?? 0)
            ) && (
              <WorkControls
                key={selected}
                data={detail.data}
                unavailable={detail.isError}
                onRefresh={() => detail.refetch()}
                onLock={setLocked}
              />
            )}
        </>
      )}
    </section>
  );
}
function WorkControls({
  data,
  unavailable,
  onRefresh,
  onLock,
}: {
  data: Detail;
  unavailable: boolean;
  onRefresh: () => Promise<unknown>;
  onLock: (value: boolean) => void;
}) {
  useEffect(() => () => onLock(false), [onLock]);
  const id = useId();
  const [action, setAction] = useState('');
  const [reason, setReason] = useState('');
  const [target, setTarget] = useState('');
  const [evidence, setEvidence] = useState('');
  const [ack, setAck] = useState('');
  const [pending, setPending] = useState<Pending | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const version = data.version ?? String(data.revision);
  const moderation = data.kind === 'moderation';
  async function send(command: Pending) {
    setBusy(true);
    setPending(command);
    onLock(true);
    setMessage('');
    try {
      await api.post(command.url, command.body);
      setPending(null);
      onLock(false);
      setAck('');
      setMessage('Review action recorded. No money movement is confirmed.');
      await onRefresh().catch(() => undefined);
    } catch (error) {
      const status = isAxiosError(error) ? error.response?.status : undefined;
      const known = status !== undefined && [400, 401, 403, 404, 409, 422].includes(status);
      if (known) {
        setPending(null);
        onLock(false);
        setAck('');
      }
      setMessage(
        known && isAxiosError(error) && typeof error.response?.data?.detail === 'string'
          ? error.response.data.detail
          : 'Outcome unconfirmed. Retry the same review action.'
      );
      if (known) await onRefresh().catch(() => undefined);
    } finally {
      setBusy(false);
    }
  }
  function submit(event: FormEvent) {
    event.preventDefault();
    if (pending || unavailable || ack !== version) return;
    const chosen = data.evidence?.find((e) => e.id === evidence);
    const body = moderation
      ? {
          command_id: crypto.randomUUID(),
          expected_version: version,
          action,
          reason,
          comment_id: target || null,
        }
      : {
          client_id: crypto.randomUUID(),
          expected_revision: data.revision,
          action,
          ...(action === 'record_evidence' && chosen
            ? { evidence_id: chosen.id, evidence_kind: chosen.kind }
            : {}),
        };
    void send({
      url: `/api/v1/support/work/${data.id}/${moderation ? 'moderation' : 'reconciliation'}`,
      body,
    });
  }
  const disabled = busy || Boolean(pending) || unavailable;
  return (
    <div className={styles.stack}>
      <h3>{data.reference}</h3>
      {moderation ? (
        <>
          <p>Rating: {data.rating} / 5</p>
          <p style={{ whiteSpace: 'pre-wrap' }}>{data.body}</p>
          <p>
            Reports:{' '}
            {data.reports?.map((reason) => reason.replaceAll('_', ' ')).join(', ') || 'None'}.
            Reports and low ratings do not automatically justify hiding feedback.
          </p>
          {data.comments?.map((c, index) => (
            <article key={c.id}>
              <h4>
                Comment {(data.comments_page ?? 1) * 20 - 20 + index + 1} · {c.role}
              </h4>
              <p>{c.body}</p>
              {c.photos.map((photo, n) => (
                <p key={photo}>
                  <a
                    className={styles.link}
                    href={`/api/v1/support/work/${data.id}/photos/${photo}`}
                  >
                    Download comment {(data.comments_page ?? 1) * 20 - 20 + index + 1} photo {n + 1}
                  </a>
                </p>
              ))}
            </article>
          ))}
        </>
      ) : (
        <>
          <p>
            {data.target_reference} · {data.provider} · {data.state?.replaceAll('_', ' ')}
          </p>
          <p>{data.reason?.replaceAll('_', ' ')}</p>
          <p>
            Review hold: {data.financial_hold ? 'Active' : 'No case hold recorded'}. Review does not
            clear holds, retry a transfer, establish bank finality or alter balances.
          </p>
          {data.settlement && (
            <p>
              Original checkout total:{' '}
              {new Intl.NumberFormat('en-NG', {
                style: 'currency',
                currency: data.settlement.currency,
              }).format(data.settlement.checkout_total_minor / 100)}
              . Bank refund amount and completion are unverified. A review hold does not freeze
              funds at the provider.
            </p>
          )}
          {data.evidence?.map((e) => (
            <p key={e.id}>{e.label}</p>
          ))}
        </>
      )}
      <details>
        <summary>Review history</summary>
        {data.history.map((h, index) => (
          <p key={index}>
            {h.action.replaceAll('_', ' ')} {h.reason?.replaceAll('_', ' ')} ·{' '}
            {new Date(h.at).toLocaleString()}
          </p>
        ))}
      </details>
      {message && <p role="status">{message}</p>}
      {pending && (
        <button disabled={busy} className={styles.button} onClick={() => void send(pending)}>
          Retry same review action
        </button>
      )}
      <form
        className={styles.form}
        onSubmit={submit}
        aria-label={moderation ? 'Moderate reported review' : 'Review financial reconciliation'}
      >
        <fieldset disabled={disabled}>
          <label htmlFor={`${id}-action`}>Review action</label>
          <CustomSelect
            label="Choose an action"
            value={action}
            onChange={(value) => {
              setAction(value);
              setReason('');
              setAck('');
            }}
            required
            options={
              moderation
                ? [
                    { value: 'hide', label: 'Hide prohibited content' },
                    { value: 'restore', label: 'Restore content' },
                    {
                      value: 'no_action',
                      label: 'Record no violation; keep visibility unchanged',
                    },
                  ]
                : [
                    { value: 'acknowledge', label: 'Acknowledge review' },
                    {
                      value: 'request_evidence',
                      label: 'Record provider-evidence request',
                    },
                    {
                      value: 'record_evidence',
                      label: 'Link existing recorded evidence',
                    },
                    { value: 'keep_held', label: 'Keep case held' },
                  ]
            }
          />
          {moderation ? (
            <>
              <label htmlFor={`${id}-target`}>Content to review</label>
              <CustomSelect
                label="Select Review"
                value={target}
                onChange={(value) => {
                  setTarget(value);
                  setAck('');
                }}
                options={[
                  { value: '', label: 'Original review' },
                  ...(data.comments?.map((c, index) => ({
                    value: String(c.id),
                    label: `Comment ${(data.comments_page ?? 1) * 20 - 20 + index + 1} · ${c.role}`,
                  })) ?? []),
                ]}
              />
              <label htmlFor={`${id}-reason`}>Moderation ground</label>
              <CustomSelect
                label="Choose a permitted ground"
                value={reason}
                required
                options={[
                  { value: 'no_violation', label: 'No prohibited content identified' },
                  { value: 'personal_information', label: 'Exposed personal information' },
                  { value: 'spam', label: 'Spam' },
                  { value: 'threats', label: 'Threats' },
                  { value: 'abuse', label: 'Abusive content' },
                ]}
                onChange={(value) => {
                  setReason(value);
                  setAck('');
                }}
              />
            </>
          ) : (
            action === 'record_evidence' && (
              <>
                <label htmlFor={`${id}-evidence`}>Existing case evidence</label>
                <CustomSelect
                  label="Choose existing evidence"
                  value={evidence}
                  required
                  options={[
                    { value: '', label: 'Choose existing evidence' },
                    ...(data.evidence?.map((e) => ({
                      value: e.id,
                      label: e.label,
                    })) || []),
                  ]}
                  onChange={(value) => {
                    setEvidence(value);
                    setAck('');
                  }}
                />
              </>
            )
          )}
          <label>
            <input
              type="checkbox"
              required
              checked={ack === version}
              onChange={(e) => setAck(e.target.checked ? version : '')}
            />
            {moderation
              ? 'I verified the permitted ground; honest negative feedback alone is not a violation.'
              : 'I reviewed the existing facts; this action does not establish a payment or release funds.'}
          </label>
        </fieldset>
        <button disabled={disabled || ack !== version} className={styles.button}>
          Record review action
        </button>
      </form>
    </div>
  );
}
