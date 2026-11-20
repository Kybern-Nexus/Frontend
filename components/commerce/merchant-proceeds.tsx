'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import axios from 'axios';
import api from '@/config/axiosConfig';
import { useAuth } from '@/hooks/useAuth';
import dashboard from '@/components/seller/MerchantDashboard.module.css';
import { formatProceedsMoney as amount } from '@/lib/proceeds';
import styles from './checkout.module.css';
import own from './merchant-proceeds.module.css';

type Summary = {
  store_name: string;
  coverage: string;
  held_minor: string | null;
  disputed_minor: string | null;
  available_minor: string | null;
  processing_minor: string | null;
  reconciliation_required: boolean;
  cash_refund_owed_minor: string;
  store_credit_owed_minor: string;
  store_credit_reserved_minor: string;
  refund_obligations_block_payout: boolean;
};
type Payout = {
  id: string;
  reference: string;
  state: string;
  execution_status: string;
  amount_minor: string;
  fee_minor: string;
  bank_net_minor: string;
  returned_minor: string | null;
  created_at: string;
  reconciliation_required: boolean;
  restoration_pending: boolean;
};
type History = { total: number; page_size: number; items: Payout[] };
const base = '/api/v1/commerce';
function useProceeds() {
  const { user, isInitializing } = useAuth();
  const enabled = !isInitializing && user?.role === 'MERCHANT';
  const query = useQuery({
    queryKey: ['merchant-proceeds', user?.id],
    enabled,
    retry: false,
    gcTime: 0,
    refetchInterval: 30000,
    queryFn: async () => (await api.get<Summary>(`${base}/proceeds`)).data,
  });
  return { query, enabled, isInitializing };
}
function SummaryCards({ data }: { data: Summary }) {
  return (
    <>
      {data.reconciliation_required && (
        <p role="status" className={own.notice}>
          Some proceeds require financial review. Displayed balances do not override a payment hold
          or authorize a withdrawal.
        </p>
      )}
      <div className={dashboard.reportMoneyGrid} aria-label="Store proceeds balances">
        {[
          [
            'Available proceeds',
            data.available_minor,
            'Released proceeds; bank payout is separate.',
          ],
          ['Pending proceeds', data.held_minor, 'Awaiting applicable release conditions.'],
          [
            'Payout processing',
            data.processing_minor,
            'Earmarked for a payout, not confirmed bank receipt.',
          ],
          ['Disputed proceeds', data.disputed_minor, 'Affected proceeds remain held.'],
        ].map(([label, value, description], index) => (
          <section
            className={`${dashboard.moneyCard} ${index === 0 ? dashboard.moneyFeatured : ''}`}
            key={label}
          >
            <div className={dashboard.moneyHeader}>
              <span>{label}</span>
            </div>
            <strong className={dashboard.moneyAmount}>{amount(value)}</strong>
            <small className={dashboard.moneyDesc}>{description}</small>
          </section>
        ))}
      </div>
      {(data.refund_obligations_block_payout ||
        BigInt(data.store_credit_owed_minor ?? '0') > BigInt(0)) && (
        <section className={own.notice} aria-label="Outstanding buyer refunds">
          <h3>Refunds still owed to buyers</h3>
          <p>Pending wallet refunds: {amount(data.cash_refund_owed_minor)}.</p>
          <p>
            Same-store credit still owed: {amount(data.store_credit_owed_minor)}. This includes{' '}
            {amount(data.store_credit_reserved_minor)} reserved for unpaid orders.
          </p>
          <p>
            Choosing credit does not clear the debt. It is redeemed only when the new order is paid.
            Unresolved cash refunds require review before a withdrawal can proceed. Accepted credit
            remains a separate store obligation. These amounts are separate from the proceeds
            balances above.
          </p>
        </section>
      )}
      {data.coverage === 'incomplete' && (
        <p role="status">
          Some confirmed payments need accounting review. Their balances are unavailable rather than
          estimated.
        </p>
      )}
    </>
  );
}
const states: { [key: string]: string } = {
  requested: 'Request recorded',
  submitting: 'Submission in progress',
  unknown: 'Awaiting provider confirmation',
  pending: 'Processing',
  succeeded: 'Provider reports payout success',
  failed: 'Payout failed',
  reversed: 'Payout reversed',
};
export default function MerchantProceeds() {
  const { query, enabled, isInitializing } = useProceeds();
  const { user } = useAuth();
  const [page, setPage] = useState(1);
  const [payoutAmount, setPayoutAmount] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [payoutSuccess, setPayoutSuccess] = useState<string | null>(null);
  const [payoutError, setPayoutError] = useState<string | null>(null);

  const eligibility = useQuery({
    queryKey: ['payout-eligibility', user?.id],
    enabled,
    retry: false,
    gcTime: 0,
    queryFn: async () => (await api.get(`${base}/payouts/eligibility`)).data,
  });
  const history = useQuery({
    queryKey: ['merchant-payouts', user?.id, page],
    enabled,
    retry: false,
    gcTime: 0,
    refetchInterval: 30000,
    queryFn: async () => (await api.get<History>(`${base}/payouts`, { params: { page } })).data,
  });

  const handleRequestPayout = async (e: React.FormEvent) => {
    e.preventDefault();
    setPayoutError(null);
    setPayoutSuccess(null);
    const amountNum = parseFloat(payoutAmount);
    if (isNaN(amountNum) || amountNum < 1000) {
      setPayoutError('Minimum withdrawal amount is ₦1,000.');
      return;
    }
    const amountMinor = Math.round(amountNum * 100);
    const availableMinor = parseInt(query.data?.available_minor || '0', 10);
    if (amountMinor > availableMinor) {
      setPayoutError('Requested amount exceeds available proceeds.');
      return;
    }
    setIsSubmitting(true);
    try {
      const res = await api.post(`${base}/payouts`, {
        client_id: crypto.randomUUID(),
        amount_minor: amountMinor,
      });
      setPayoutSuccess(`Payout requested successfully. Reference: ${res.data.reference}`);
      setPayoutAmount('');
      void query.refetch();
      void history.refetch();
    } catch (err: unknown) {
      const msg =
        axios.isAxiosError(err) && err.response?.data?.detail
          ? String(err.response.data.detail)
          : 'Unable to initiate payout request. Please try again.';
      setPayoutError(msg);
    } finally {
      setIsSubmitting(false);
    }
  };
  return (
    <div className={`${dashboard.container} ${own.main}`}>
      <div className={styles.top}>
        <div>
          <span className={styles.eyebrow}>Know where every amount stands</span>
          <h1 className={dashboard.pageTitle}>Your payouts</h1>
          <p>Order payment, fund release and bank payout are separate events.</p>
        </div>
        <Link className={styles.link} href="/seller">
          Merchant dashboard →
        </Link>
      </div>
      {isInitializing ? (
        <p role="status">Checking your session…</p>
      ) : !enabled ? (
        <p>Please sign in as a merchant to view proceeds.</p>
      ) : (
        <>
          {query.isPending ? (
            <p role="status">Loading proceeds…</p>
          ) : query.isError ? (
            <p role="alert">
              Proceeds could not be loaded.{' '}
              <button onClick={() => void query.refetch()}>Try again</button>
            </p>
          ) : (
            <>
              <p className={styles.caption}>{query.data.store_name}</p>
              <SummaryCards data={query.data} />
            </>
          )}
          <div className={styles.columns}>
            <section className={dashboard.card} aria-label="Payout availability">
              <span className={styles.eyebrow}>From proceeds to payout</span>
              <h2>Request a payout</h2>
              <p>
                Only eligible released proceeds can be requested. Pending, disputed and processing
                amounts are not available for a new payout.
              </p>
              {eligibility.isPending ? (
                <p role="status">Checking verification availability…</p>
              ) : eligibility.isError ? (
                <div role="alert" className={own.notice}>
                  <p>Verification availability could not be confirmed.</p>
                  <button onClick={() => void eligibility.refetch()}>Check again</button>
                </div>
              ) : eligibility.data?.withdrawals_enabled ? (
                <div className="mt-4 space-y-4">
                  {eligibility.data.bank && (
                    <div className="p-3 rounded-xl border border-[var(--line)] bg-[var(--surface)] text-xs text-[var(--ink)] flex items-center justify-between">
                      <div>
                        <strong>{eligibility.data.bank.bank_name}</strong>
                        <span className="text-[var(--muted)]">
                          {' '}
                          •••• {eligibility.data.bank.account_last_four}
                        </span>
                        <div className="text-[var(--muted)]">
                          {eligibility.data.bank.account_name}
                        </div>
                      </div>
                      <Link
                        href="/seller/verification"
                        className="text-[var(--orange)] font-semibold hover:underline text-xs"
                      >
                        Manage
                      </Link>
                    </div>
                  )}

                  {payoutSuccess && (
                    <div
                      role="status"
                      className="p-3 rounded-xl border border-emerald-200 bg-emerald-50 text-emerald-800 text-xs"
                    >
                      {payoutSuccess}
                    </div>
                  )}
                  {payoutError && (
                    <div
                      role="alert"
                      className="p-3 rounded-xl border border-rose-200 bg-rose-50 text-rose-800 text-xs"
                    >
                      {payoutError}
                    </div>
                  )}

                  <form onSubmit={handleRequestPayout} className="space-y-3">
                    <div>
                      <div className="flex justify-between items-center text-xs mb-1">
                        <label htmlFor="payout-amount" className="font-semibold text-[var(--ink)]">
                          Amount (₦)
                        </label>
                        <span className="text-[var(--muted)]">
                          Max: {amount(query.data?.available_minor)}
                        </span>
                      </div>
                      <div className="relative">
                        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--muted)] font-bold text-sm">
                          ₦
                        </span>
                        <input
                          id="payout-amount"
                          type="number"
                          step="1"
                          min="1000"
                          max={
                            query.data?.available_minor
                              ? Math.floor(parseInt(query.data.available_minor, 10) / 100)
                              : undefined
                          }
                          value={payoutAmount}
                          onChange={(e) => setPayoutAmount(e.target.value)}
                          placeholder="1,000"
                          disabled={
                            isSubmitting ||
                            !query.data?.available_minor ||
                            parseInt(query.data.available_minor, 10) < 100000
                          }
                          className="w-full pl-8 pr-16 py-2.5 rounded-xl border border-[var(--line)] bg-[var(--surface)] text-sm font-semibold text-[var(--ink)] focus:outline-none focus:border-[var(--orange)]"
                        />
                        {query.data?.available_minor &&
                          parseInt(query.data.available_minor, 10) >= 100000 && (
                            <button
                              type="button"
                              onClick={() => {
                                const availKobo = parseInt(query.data.available_minor || '0', 10);
                                setPayoutAmount(String(Math.floor(availKobo / 100)));
                              }}
                              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs font-bold text-[var(--orange)] px-2 py-1 rounded bg-[var(--peach)] hover:opacity-80 transition"
                            >
                              Max
                            </button>
                          )}
                      </div>
                    </div>

                    <div className="flex justify-between items-center text-xs text-[var(--muted)] py-1">
                      <span>Provider fee: ₦0.00</span>
                      <span>
                        Net to bank:{' '}
                        <strong className="text-[var(--ink)]">
                          ₦{payoutAmount ? Number(payoutAmount).toLocaleString() : '0'}
                        </strong>
                      </span>
                    </div>

                    <div className={own.actions}>
                      <button
                        type="submit"
                        disabled={
                          isSubmitting ||
                          !payoutAmount ||
                          parseFloat(payoutAmount) < 1000 ||
                          !query.data?.available_minor ||
                          parseInt(query.data.available_minor, 10) < 100000 ||
                          parseFloat(payoutAmount) * 100 > parseInt(query.data.available_minor, 10)
                        }
                        className={own.payoutSubmitBtn}
                      >
                        {isSubmitting ? 'Submitting…' : 'Request payout'}
                      </button>
                    </div>
                  </form>
                </div>
              ) : (
                <>
                  <div className={own.notice}>
                    <h3>
                      {eligibility.data?.bank_setup_available
                        ? 'Bank account confirmation required'
                        : 'Withdrawals are not available yet'}
                    </h3>
                    <p>
                      {eligibility.data?.message ||
                        'Identity and bank verification are not available yet. No verified status or bank beneficiary has been confirmed here.'}
                    </p>
                    {eligibility.data?.bank_setup_available && (
                      <div className="mt-3">
                        <Link
                          href="/seller/verification"
                          className="inline-flex items-center gap-1 text-xs font-bold text-[var(--orange)] hover:underline"
                        >
                          Set up payout bank account →
                        </Link>
                      </div>
                    )}
                  </div>
                  <div className={own.actions}>
                    <button disabled aria-describedby="payout-closed">
                      Request payout
                    </button>
                  </div>
                  <p id="payout-closed" className={styles.caption}>
                    No payout can be initiated from this page. Provider fees, limits and bank
                    details must be confirmed before withdrawals become available.
                  </p>
                </>
              )}
            </section>
            <aside className={dashboard.card}>
              <h2>How proceeds become available</h2>
              <p>
                Verified handover starts the buyer’s confirmation window. Satisfactory receipt
                confirmation or the three-day deadline allows review of eligible undisputed
                quantities.
              </p>
              <p>
                A financial partner’s confirmed release must be recorded before those proceeds
                become available. An item dispute holds its affected quantity.
              </p>
              <p className={styles.caption}>
                These are accounting records, not money held by MartsPlaza or proof of bank
                settlement.
              </p>
              <Link className={styles.link} href="/seller/orders">
                View store orders →
              </Link>
            </aside>
          </div>
          <section className={`${dashboard.card} ${own.history}`} aria-label="Payout history">
            <h2>Payout history</h2>
            {history.isPending ? (
              <p role="status">Loading payout history…</p>
            ) : history.isError ? (
              <p role="alert">
                Payout history could not be loaded.{' '}
                <button onClick={() => void history.refetch()}>Try again</button>
              </p>
            ) : (
              <>
                {history.data.items.length === 0 ? (
                  <p>No payout requests on this page.</p>
                ) : (
                  history.data.items.map((row) => (
                    <article
                      className={own.row}
                      key={row.id}
                      aria-label={`Payout ${row.reference}`}
                    >
                      <div>
                        <strong>{row.reference}</strong>
                        <p>{new Date(row.created_at).toLocaleString()}</p>
                        <p>{states[row.state] ?? 'Status requires review'}</p>
                        {row.reconciliation_required && (
                          <p role="status">
                            Financial review required. This record does not authorize another
                            payout.
                          </p>
                        )}
                        {row.restoration_pending && (
                          <p>Return to proceeds is awaiting confirmation.</p>
                        )}
                        {row.execution_status === 'waiting_provider' && (
                          <p>Waiting for the financial provider.</p>
                        )}
                      </div>
                      <dl>
                        <dt>Requested</dt>
                        <dd>{amount(row.amount_minor)}</dd>
                        <dt>Quoted provider fee</dt>
                        <dd>{amount(row.fee_minor)}</dd>
                        <dt>Quoted bank amount</dt>
                        <dd>{amount(row.bank_net_minor)}</dd>
                        {row.returned_minor !== null && (
                          <>
                            <dt>Provider-confirmed returned amount</dt>
                            <dd>{amount(row.returned_minor)}</dd>
                          </>
                        )}
                      </dl>
                    </article>
                  ))
                )}
                <div className={own.actions} aria-label="Payout history pages">
                  <button disabled={page === 1} onClick={() => setPage(page - 1)}>
                    Previous
                  </button>
                  <span>Page {page}</span>
                  <button
                    disabled={page >= 500 || page * history.data.page_size >= history.data.total}
                    onClick={() => setPage(page + 1)}
                  >
                    Next
                  </button>
                </div>
              </>
            )}
          </section>
        </>
      )}
    </div>
  );
}
