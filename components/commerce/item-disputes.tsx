'use client';

import { InlineAlert } from '@/components/ui/inline-alert';
import { Select } from '@/components/ui/select';

import { useRef, useState, useSyncExternalStore, type FormEvent } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { isAxiosError } from 'axios';
import api from '@/config/axiosConfig';
import styles from './checkout.module.css';
import DisputeEvidence, { type EvidencePhoto, type PhotoLimits } from './dispute-evidence';
import DisputeResolution, { type Resolution } from './dispute-resolution';
import DecisionReview, { type HumanDecision } from './decision-review';
import ReturnReadiness, { type ReturnReadinessData } from './return-readiness';
import ReturnWorkflow, { type ReturnFlow } from './return-workflow';

type Item = {
  item_id: string;
  product_name: string;
  variant_name: string;
  unit_name: string;
  quantity: string;
  remaining_quantity?: string;
};
export type DisputeCard = {
  settlement_complete?: boolean;
  id: string;
  reference: string;
  reason: string;
  state:
    | 'open'
    | 'awaiting_support'
    | 'resolution_agreed'
    | 'review_window'
    | 'review_requested'
    | 'under_review'
    | 'decision_ready';
  human_decision: HumanDecision | null;
  resolution: Resolution | null;
  support_requested: boolean;
  escalation_due_at: string;
  financial_review_required: boolean;
  items: Item[];
};
export type DisputeSummary = {
  change_of_mind?: { available: boolean; due_at: string | null };
  cases: DisputeCard[];
  available_items: Item[];
  can_open: boolean;
  has_more: boolean;
};
type Detail = DisputeCard & {
  return_readiness: ReturnReadinessData;
  return_flow: ReturnFlow;
  has_more_messages: boolean;
  messages_page: number;
  photo_limits: PhotoLimits;
  messages: {
    id: string;
    kind: string;
    author: 'buyer' | 'seller' | 'system';
    text: string | null;
    evidence: EvidencePhoto[];
    occurred_at: string;
  }[];
};
const reasons: Record<string, string> = {
  missing: 'Missing or not received',
  incorrect: 'Incorrect item',
  damaged: 'Damaged or defective',
  misrepresented: 'Materially misrepresented',
  change_of_mind: 'Changed my mind · merchant return policy',
};
type Pending = { url: string; body: object; kind: 'open' | 'statement' | 'support' };

function subscribeCaseLink(notify: () => void) {
  window.addEventListener('hashchange', notify);
  window.addEventListener('popstate', notify);
  return () => {
    window.removeEventListener('hashchange', notify);
    window.removeEventListener('popstate', notify);
  };
}
function linkedCase() {
  if (typeof window === 'undefined') return '';
  return (
    /^#dispute-([0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12})$/i.exec(window.location.hash)?.[1] ??
    ''
  );
}
const serverCaseLink = () => '';

export default function ItemDisputes({
  orderId,
  data,
  merchant,
  principalKey,
  disabled,
  onRefresh,
}: {
  orderId: string;
  data: DisputeSummary;
  merchant: boolean;
  principalKey: string | undefined;
  disabled: boolean;
  onRefresh: () => Promise<void>;
}) {
  const cache = useQueryClient();
  const [selected, setSelected] = useState<Record<string, string>>({});
  const [reason, setReason] = useState('');
  const [detail, setDetail] = useState('');
  const [declaration, setDeclaration] = useState({
    food: false,
    perishable_food: false,
    opened: false,
    used: false,
  });
  const [ack, setAck] = useState(false);
  const link = useSyncExternalStore(subscribeCaseLink, linkedCase, serverCaseLink);
  const [selection, setSelection] = useState({ id: data.cases[0]?.id || '', hash: '' });
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [messagePage, setMessagePage] = useState({ id: '', value: 1 });
  const [casePage, setCasePage] = useState(1);
  const [busy, setBusy] = useState(false);
  const [evidencePending, setEvidencePending] = useState(false);
  const [resolutionPending, setResolutionPending] = useState(false);
  const [humanPending, setHumanPending] = useState(false);
  const [returnPending, setReturnPending] = useState(false);
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState('');
  const command = useRef<Pending | null>(null);
  const inFlight = useRef(false);
  const base = `/api/v1/commerce/orders/${orderId}/disputes`;
  const caseList = useQuery({
    queryKey: ['item-dispute-list', principalKey, orderId, casePage],
    queryFn: async () =>
      (await api.get<{ cases: DisputeCard[]; has_more: boolean }>(`${base}?page=${casePage}`)).data,
    enabled: casePage > 1,
  });
  const cards = casePage === 1 ? data.cases : (caseList.data?.cases ?? []);
  const hasMore = casePage === 1 ? data.has_more : Boolean(caseList.data?.has_more);
  const ident = link && link !== selection.hash ? link : selection.id || link;
  const text = drafts[ident] || '';
  const page = messagePage.id === ident ? messagePage.value : 1;
  function setSelectedCase(id: string) {
    setSelection({ id, hash: link });
    setMessage('');
  }
  function setPage(next: number | ((value: number) => number)) {
    setMessagePage({ id: ident, value: typeof next === 'function' ? next(page) : next });
  }
  const current = useQuery({
    queryKey: ['item-dispute', principalKey, orderId, ident, page],
    queryFn: async () => (await api.get<Detail>(`${base}/${ident}?messages_page=${page}`)).data,
    enabled: Boolean(ident),
    refetchInterval: 10000,
    refetchIntervalInBackground: false,
  });
  const blocked =
    busy ||
    pending ||
    disabled ||
    evidencePending ||
    resolutionPending ||
    humanPending ||
    returnPending;

  async function send(next?: Pending) {
    if (inFlight.current) return;
    command.current ??= next ?? null;
    if (!command.current) return;
    inFlight.current = true;
    setBusy(true);
    setPending(true);
    setMessage('');
    const kind = command.current.kind;
    try {
      const result = (await api.post<Detail>(command.current.url, command.current.body)).data;
      command.current = null;
      setPending(false);
      setSelectedCase(result.id);
      setPage(1);
      cache.setQueryData(['item-dispute', principalKey, orderId, result.id, 1], result);
      if (kind === 'open') {
        setSelected({});
        setReason('');
        setDetail('');
        setAck(false);
      }
      if (kind === 'statement') setDrafts((previous) => ({ ...previous, [result.id]: '' }));
      setMessage(
        kind === 'support'
          ? 'Support review requested. No release or refund decision has been made.'
          : kind === 'open'
            ? 'Item problem recorded. The affected scope is under review.'
            : 'Statement recorded. It does not change the case decision or move funds.'
      );
      try {
        await onRefresh();
        await cache.invalidateQueries({ queryKey: ['item-dispute-list', principalKey, orderId] });
      } catch {
        setMessage('Your action was recorded. Refresh the order for the latest status.');
      }
    } catch (error) {
      const status = isAxiosError(error) ? error.response?.status : undefined;
      if (status && status >= 400 && status < 500 && status !== 408 && status !== 429) {
        command.current = null;
        setPending(false);
        setAck(false);
        setMessage(
          'The action was not accepted. Refresh and review the item quantities and case status.'
        );
        void onRefresh().catch(() => undefined);
      } else setMessage('The result is not confirmed. Retry the same action to check safely.');
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  }
  function open(event: FormEvent) {
    event.preventDefault();
    if (!ack || !reason || !Object.keys(selected).length) return;
    void send({
      url: base,
      kind: 'open',
      body: {
        client_id: crypto.randomUUID(),
        reason,
        detail,
        ...(reason === 'change_of_mind' ? { return_declaration: declaration } : {}),
        items: Object.entries(selected).map(([item_id, quantity]) => ({ item_id, quantity })),
      },
    });
  }
  return (
    <>
      {(data.cases.length > 0 || casePage > 1) && (
        <section className={styles.card} aria-label="Item disputes">
          <h2 className="font-bold text-xl">Item problems and support</h2>
          {caseList.isError && casePage > 1 ? (
            <InlineAlert as="p" role="alert">
              Cases could not be loaded. Try again.
            </InlineAlert>
          ) : (
            cards.map((item) => (
              <article id={`dispute-${item.id}`} key={item.id} className={styles.notice}>
                <h3 className="font-bold">
                  {item.reference} · {reasons[item.reason] ?? 'Item problem'}
                </h3>
                <p>
                  {item.human_decision
                    ? {
                        review_window: 'Human decision · review window',
                        review_requested: 'Decision review requested',
                        under_review: 'Under human review',
                        decision_ready: 'Decision ready · processing pending',
                      }[item.human_decision.state]
                    : item.state === 'resolution_agreed'
                      ? 'Resolution agreed · processing pending'
                      : item.state === 'awaiting_support'
                        ? 'Awaiting support review'
                        : 'Buyer and seller discussion'}
                </p>
                <ul>
                  {item.items.map((line) => (
                    <li key={line.item_id}>
                      {line.product_name} · {line.variant_name} · {line.quantity} {line.unit_name}
                    </li>
                  ))}
                </ul>
                <p>
                  {item.financial_review_required
                    ? 'Financial review is required for some affected funds. This case has not authorized a refund or release.'
                    : 'Release is paused for the affected quantities. Other eligible items can continue through their normal checks.'}
                </p>
                <button
                  type="button"
                  disabled={blocked}
                  onClick={() => {
                    setSelectedCase(item.id);
                    setPage(1);
                  }}
                  className={styles.link}
                >
                  Open case {item.reference}
                </button>
              </article>
            ))
          )}
          <div className="flex gap-4">
            <button
              type="button"
              className={styles.link}
              disabled={casePage === 1 || blocked}
              onClick={() => setCasePage((p) => p - 1)}
            >
              Newer cases
            </button>
            <button
              type="button"
              className={styles.link}
              disabled={!hasMore || blocked}
              onClick={() => setCasePage((p) => p + 1)}
            >
              Older cases
            </button>
          </div>
        </section>
      )}
      {ident && (
        <section className={styles.card} aria-label="Focused dispute discussion">
          {current.isPending && <p role="status">Loading case…</p>}
          {current.isError && (
            <InlineAlert as="p" role="alert">
              This case could not be loaded. Refresh before taking action.
            </InlineAlert>
          )}
          {current.data && !current.isError && (
            <>
              <h2 className="font-bold text-xl">Case {current.data.reference}</h2>
              {!current.data.human_decision && (
                <p>
                  {current.data.state === 'resolution_agreed'
                    ? 'The agreement is recorded. The original support deadline was '
                    : 'Unresolved cases go to support after '}{' '}
                  <time dateTime={current.data.escalation_due_at}>
                    {new Date(current.data.escalation_due_at).toLocaleString()}
                  </time>
                  . Either party can request support sooner. Messages do not decide a release or
                  refund.
                </p>
              )}
              {current.data.state === 'awaiting_support' && (
                <p>Support review is pending. No release or refund decision has been made.</p>
              )}
              <ol className="space-y-3">
                {current.data.messages.map((entry) => (
                  <li key={entry.id} className={styles.notice}>
                    <strong>
                      {entry.author === 'system'
                        ? 'Case update'
                        : entry.author === 'buyer'
                          ? 'Buyer'
                          : 'Merchant'}
                    </strong>
                    {entry.text ? (
                      <p className="whitespace-pre-wrap break-words">{entry.text}</p>
                    ) : (
                      <p>
                        {entry.kind === 'auto_escalated'
                          ? 'The original discussion window elapsed. Support review is required.'
                          : 'Support review was requested.'}
                      </p>
                    )}
                    {entry.evidence?.map((photo, index) => (
                      <a
                        key={photo.id}
                        className={styles.link}
                        href={`${base}/${ident}/evidence/${photo.id}`}
                        download="case-evidence.webp"
                      >
                        Download evidence photo{entry.evidence.length > 1 ? ` ${index + 1}` : ''}
                      </a>
                    ))}
                    <time dateTime={entry.occurred_at}>
                      {new Date(entry.occurred_at).toLocaleString()}
                    </time>
                  </li>
                ))}
              </ol>
              <div className="flex gap-4">
                <button
                  type="button"
                  disabled={!current.data.has_more_messages || blocked}
                  className={styles.link}
                  onClick={() => setPage((p) => p + 1)}
                >
                  Older statements
                </button>
                <button
                  type="button"
                  disabled={page === 1 || blocked}
                  className={styles.link}
                  onClick={() => setPage((p) => p - 1)}
                >
                  Newer statements
                </button>
              </div>
              <form
                onSubmit={(event) => {
                  event.preventDefault();
                  if (!text.trim()) return;
                  void send({
                    url: `${base}/${ident}/statements`,
                    kind: 'statement',
                    body: { client_id: crypto.randomUUID(), text },
                  });
                }}
                className="space-y-3"
              >
                <label className="block" htmlFor={`dispute-statement-${orderId}`}>
                  Case statement
                </label>
                <textarea
                  id={`dispute-statement-${orderId}`}
                  required
                  maxLength={8000}
                  disabled={blocked}
                  value={text}
                  onChange={(event) => {
                    const value = event.target.value;
                    setDrafts((previous) => ({ ...previous, [ident]: value }));
                  }}
                  className="block w-full rounded-lg border border-[var(--line)] bg-[var(--surface)] p-3"
                />
                <p className={styles.caption}>
                  Only the case participants can access this discussion. Statements are encrypted in
                  storage. Photo evidence can be added below. Keep bank details out of this
                  discussion.
                </p>
                <button type="submit" disabled={blocked || !text.trim()} className={styles.link}>
                  Send case statement
                </button>
              </form>
              {current.data.photo_limits && (
                <DisputeEvidence
                  key={`${principalKey}:${ident}`}
                  orderId={orderId}
                  caseId={ident}
                  limits={current.data.photo_limits}
                  disabled={
                    busy ||
                    pending ||
                    disabled ||
                    resolutionPending ||
                    humanPending ||
                    returnPending
                  }
                  onLockChange={setEvidencePending}
                  onRefresh={async () => {
                    await current.refetch();
                  }}
                />
              )}
              {current.data.human_decision && (
                <DecisionReview
                  key={`human:${principalKey}:${ident}`}
                  orderId={orderId}
                  caseId={ident}
                  data={current.data.human_decision}
                  items={current.data.items}
                  merchant={merchant}
                  disabled={
                    busy ||
                    pending ||
                    disabled ||
                    evidencePending ||
                    resolutionPending ||
                    returnPending
                  }
                  onLockChange={setHumanPending}
                  onRefresh={async () => {
                    await current.refetch();
                    await onRefresh();
                  }}
                />
              )}
              {current.data.return_flow &&
              (current.data.return_flow.proposal ||
                current.data.return_flow.state === 'refund_completed' ||
                current.data.return_readiness?.items.some((item) => item.return_required)) ? (
                <ReturnWorkflow
                  key={`return:${principalKey}:${ident}`}
                  orderId={orderId}
                  caseId={ident}
                  data={current.data.return_flow}
                  items={current.data.return_readiness.items.filter(
                    (item) =>
                      item.return_required ||
                      (current.data.return_flow.state === 'refund_completed' &&
                        item.stage !== 'no_refund_agreed')
                  )}
                  merchant={merchant}
                  disabled={
                    busy ||
                    pending ||
                    disabled ||
                    evidencePending ||
                    humanPending ||
                    resolutionPending
                  }
                  onLockChange={setReturnPending}
                  onRefresh={async () => {
                    await current.refetch();
                    await onRefresh();
                  }}
                />
              ) : (
                current.data.return_readiness && (
                  <ReturnReadiness data={current.data.return_readiness} />
                )
              )}
              {(!current.data.human_decision || current.data.resolution) && (
                <DisputeResolution
                  key={`resolution:${principalKey}:${ident}`}
                  orderId={orderId}
                  caseId={ident}
                  resolution={current.data.resolution}
                  settled={Boolean(current.data.settlement_complete)}
                  readOnly={Boolean(current.data.human_decision)}
                  merchant={merchant}
                  disabled={
                    busy || pending || disabled || evidencePending || humanPending || returnPending
                  }
                  onLockChange={setResolutionPending}
                  onRefresh={async () => {
                    await current.refetch();
                    await onRefresh();
                  }}
                />
              )}
              <button
                type="button"
                disabled={
                  blocked ||
                  current.data.state === 'awaiting_support' ||
                  current.data.support_requested
                }
                className={styles.link}
                onClick={() =>
                  void send({
                    url: `${base}/${ident}/support`,
                    kind: 'support',
                    body: { client_id: crypto.randomUUID() },
                  })
                }
              >
                Request platform support
              </button>
            </>
          )}
        </section>
      )}
      {!merchant && data.can_open && (
        <section className={styles.card} aria-label="Report an item problem">
          <h2 className="font-bold text-xl">Let’s take care of the right item.</h2>
          <p>
            A formal case protects the affected quantities. Select only the items with a problem.
          </p>
          <form onSubmit={open} className="space-y-3">
            <fieldset disabled={blocked} className="space-y-3">
              <legend>Affected items</legend>
              {data.available_items
                .filter((item) => /[1-9]/.test(item.remaining_quantity ?? ''))
                .map((item) => (
                  <div key={item.item_id}>
                    <label className="flex gap-2">
                      <input
                        type="checkbox"
                        checked={item.item_id in selected}
                        onChange={(event) => {
                          setAck(false);
                          setSelected((previous) => {
                            const next = { ...previous };
                            if (event.target.checked) next[item.item_id] = item.remaining_quantity!;
                            else delete next[item.item_id];
                            return next;
                          });
                        }}
                      />
                      {item.product_name} · {item.variant_name} · {item.unit_name}
                    </label>
                    {item.item_id in selected && (
                      <label>
                        Affected quantity ({item.product_name} · {item.variant_name} ·{' '}
                        {item.unit_name})
                        <input
                          type="text"
                          inputMode="decimal"
                          required
                          maxLength={22}
                          pattern="[0-9]+([.][0-9]{1,6})?"
                          value={selected[item.item_id]}
                          onChange={(event) => {
                            setAck(false);
                            setSelected((previous) => ({
                              ...previous,
                              [item.item_id]: event.target.value,
                            }));
                          }}
                        />
                        <span className={styles.caption}>
                          Up to {item.remaining_quantity} {item.unit_name} without an existing case
                          or cancellation.
                        </span>
                      </label>
                    )}
                  </div>
                ))}
              <label className="block text-sm font-medium">
                What happened?
                <Select
                  required
                  value={reason}
                  onChange={(event) => {
                    setAck(false);
                    setReason(event.target.value);
                  }}
                  className="mt-1.5 block w-full rounded-lg border border-[var(--line)] bg-[var(--surface)] p-2.5 text-sm"
                >
                  <option value="">Choose a reason</option>
                  {Object.entries(reasons)
                    .filter(
                      ([value]) => value !== 'change_of_mind' || data.change_of_mind?.available
                    )
                    .map(([value, label]) => (
                      <option key={value} value={value}>
                        {label}
                      </option>
                    ))}
                </Select>
              </label>
              {reason === 'change_of_mind' && (
                <fieldset className={styles.notice}>
                  <legend>Item condition</legend>
                  <p>
                    Describe the affected goods honestly. Opened food and perishable food are
                    excluded from change-of-mind returns; fault remedies remain available.
                  </p>
                  {(
                    [
                      ['food', 'Includes food'],
                      ['perishable_food', 'Includes perishable food'],
                      ['opened', 'Goods have been opened'],
                      ['used', 'Goods have been used'],
                    ] as const
                  ).map(([field, label]) => (
                    <label className="block" key={field}>
                      <input
                        type="checkbox"
                        checked={declaration[field]}
                        onChange={(e) => {
                          setDeclaration({ ...declaration, [field]: e.target.checked });
                          setAck(false);
                        }}
                      />{' '}
                      {label}
                    </label>
                  ))}
                </fieldset>
              )}
              <label className="block">
                Tell us what happened
                <textarea
                  required
                  minLength={5}
                  maxLength={8000}
                  value={detail}
                  onChange={(event) => {
                    setAck(false);
                    setDetail(event.target.value);
                  }}
                  className="block w-full rounded-lg border border-[var(--line)] bg-[var(--surface)] p-3"
                />
              </label>
              <label className="flex gap-2">
                <input
                  type="checkbox"
                  required
                  checked={ack}
                  onChange={(event) => setAck(event.target.checked)}
                />
                I want to open a formal dispute for these quantities. This does not decide a refund.
              </label>
              <button
                type="submit"
                disabled={!ack || !Object.keys(selected).length}
                className={styles.button}
              >
                Open item dispute
              </button>
            </fieldset>
          </form>
        </section>
      )}
      {pending && (
        <button type="button" disabled={busy} onClick={() => void send()} className={styles.link}>
          Retry same case action
        </button>
      )}
      {message && (
        <p role="status" className={styles.notice}>
          {message}
        </p>
      )}
    </>
  );
}
