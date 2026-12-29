'use client';

import { pollingInterval } from '@/lib/query-polling';
import { InlineAlert } from '@/components/ui/inline-alert';
import { PageLoadingSkeleton, SkeletonBar } from '@/components/ui/loading-skeletons';
import { RefundFunding } from './refund-funding';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import axios from 'axios';
import api from '@/config/axiosConfig';
import { useAuth } from '@/hooks/useAuth';
import dashboard from '@/components/seller/MerchantDashboard.module.css';
import PayoutReviewNotice from '@/components/seller/PayoutReviewNotice';
import MerchantBenefits from '@/components/seller/MerchantBenefits';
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
type FeeQuote = {
  id: string;
  state: string;
  bank_net_minor: string;
  fee_minor: string | null;
  amount_minor: string | null;
  available_minor: string;
  expires_at: string;
  quote_version: string | null;
  confirmation_required: boolean;
  expired: boolean;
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
    staleTime: 15_000,
    refetchInterval: pollingInterval(30000),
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
          ['Available to withdraw', data.available_minor, 'Released & ready for bank payout.'],
          [
            'Pending buyer confirmation',
            data.held_minor,
            'Held in escrow until receipt is confirmed.',
          ],
          ['Payout processing', data.processing_minor, 'Withdrawal transfer in progress.'],
          ['Held in disputes', data.disputed_minor, 'Paused while an order issue is open.'],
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
          <h3>Outstanding buyer refunds</h3>
          <p>
            Wallet refunds owed: {amount(data.cash_refund_owed_minor)} · Store credit owed:{' '}
            {amount(data.store_credit_owed_minor)} ({amount(data.store_credit_reserved_minor)}{' '}
            reserved).
          </p>
          <p>Pending cash refunds must be resolved before withdrawing.</p>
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

  const [feeQuote, setFeeQuote] = useState<FeeQuote | null>(null);
  const [feeConsent, setFeeConsent] = useState(false);
  const [quoteExpired, setQuoteExpired] = useState(false);
  useEffect(() => {
    if (!feeQuote) return;
    const timer = setTimeout(
      () => setQuoteExpired(true),
      Math.max(0, Date.parse(feeQuote.expires_at) - Date.now())
    );
    return () => clearTimeout(timer);
  }, [feeQuote]);
  const quoteCommand = useRef<{ client_id: string; amount_minor: number } | null>(null);
  const confirmationCommand = useRef<{ quote_id: string; client_id: string } | null>(null);

  const eligibility = useQuery({
    queryKey: ['payout-eligibility', user?.id],
    enabled,
    retry: false,
    staleTime: 15_000,
    queryFn: async () => (await api.get(`${base}/payouts/eligibility`)).data,
  });
  const history = useQuery({
    queryKey: ['merchant-payouts', user?.id, page],
    enabled,
    retry: false,
    staleTime: 15_000,
    refetchInterval: pollingInterval(30000),
    queryFn: async () => (await api.get<History>(`${base}/payouts`, { params: { page } })).data,
  });

  const handleRequestPayout = async (e: React.FormEvent) => {
    e.preventDefault();
    setPayoutError(null);
    setPayoutSuccess(null);
    const parsed = /^(\d+)(?:\.(\d{1,2}))?$/.exec(payoutAmount);
    const exact = parsed
      ? BigInt(parsed[1]) * BigInt(100) + BigInt((parsed[2] || '').padEnd(2, '0'))
      : BigInt(0);
    if (exact < BigInt(100000) || exact > BigInt(Number.MAX_SAFE_INTEGER)) {
      setPayoutError('Enter at least ₦1,000, with no more than two decimal places.');
      return;
    }
    const amountMinor = Number(exact);
    if (feeQuote?.expired || quoteExpired) quoteCommand.current = null;
    if (!quoteCommand.current || quoteCommand.current.amount_minor !== amountMinor) {
      quoteCommand.current = { client_id: crypto.randomUUID(), amount_minor: amountMinor };
    }
    setIsSubmitting(true);
    try {
      const res = await api.post<FeeQuote>(`${base}/payouts/quotes`, quoteCommand.current);
      setFeeQuote(res.data);
      setFeeConsent(false);
      setQuoteExpired(false);
      if (res.data.expired) quoteCommand.current = null;
    } catch (err: unknown) {
      if (axios.isAxiosError(err) && err.response?.status === 409) quoteCommand.current = null;
      const msg =
        axios.isAxiosError(err) && err.response?.data?.detail
          ? String(err.response.data.detail)
          : 'Unable to initiate payout request. Please try again.';
      setPayoutError(msg);
    } finally {
      setIsSubmitting(false);
    }
  };
  const confirmPayout = async () => {
    if (!feeQuote?.quote_version || !feeConsent) return;
    if (confirmationCommand.current?.quote_id !== feeQuote.id) {
      confirmationCommand.current = { quote_id: feeQuote.id, client_id: crypto.randomUUID() };
    }
    setIsSubmitting(true);
    setPayoutError(null);
    try {
      await api.post(`${base}/payouts`, {
        ...confirmationCommand.current,
        quote_version: feeQuote.quote_version,
        acknowledged: true,
      });
      setPayoutSuccess('Payout requested. Track bank payment in your payout history below.');
      setFeeQuote(null);
      setFeeConsent(false);
      setPayoutAmount('');
      quoteCommand.current = null;
      void query.refetch();
      void history.refetch();
    } catch (err) {
      setPayoutError(
        axios.isAxiosError(err) && typeof err.response?.data?.detail === 'string'
          ? err.response.data.detail
          : 'Unable to confirm payout. Retry this same confirmation.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };
  const refreshQuote = async () => {
    if (!feeQuote) return;
    setIsSubmitting(true);
    setPayoutError(null);
    try {
      const res = await api.get<FeeQuote>(`${base}/payouts/quotes/${feeQuote.id}`);
      setFeeQuote(res.data);
      setFeeConsent(false);
      setQuoteExpired(false);
    } catch (err) {
      setPayoutError(
        axios.isAxiosError(err) && typeof err.response?.data?.detail === 'string'
          ? err.response.data.detail
          : 'Fee confirmation is unavailable. Check again shortly.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };
  return (
    <div className={`${dashboard.container} ${own.main} space-y-6 pt-2`}>
      <div className={styles.top}>
        <div>
          <span className={styles.eyebrow}>Proceeds & payouts</span>
          <h1 className={dashboard.pageTitle}>Your payouts</h1>
          {query.data?.store_name && (
            <p className="text-xs text-[var(--muted)] mt-1">{query.data.store_name}</p>
          )}
        </div>
        <Link className={styles.link} href="/seller">
          Merchant dashboard →
        </Link>
      </div>
      {isInitializing ? (
        <PageLoadingSkeleton variant="workspace" label="Checking your session…" />
      ) : !enabled ? (
        <p>Please sign in as a merchant to view proceeds.</p>
      ) : (
        <div className="space-y-6">
          <MerchantBenefits />
          {query.isPending ? (
            <PageLoadingSkeleton variant="workspace" label="Loading proceeds…" />
          ) : query.isError ? (
            <InlineAlert as="p" role="alert">
              Proceeds could not be loaded.{' '}
              <button onClick={() => void query.refetch()}>Try again</button>
            </InlineAlert>
          ) : (
            <SummaryCards data={query.data} />
          )}
          {user?.id && (
            <RefundFunding principalKey={user.id} onUpdated={() => void query.refetch()} />
          )}
          <div className="grid grid-cols-1 lg:grid-cols-[1.35fr_1fr] gap-6 items-start">
            <section className={`${dashboard.card} space-y-4`} aria-label="Payout availability">
              <span className={styles.eyebrow}>Withdraw</span>
              <h2>Request a payout</h2>
              {eligibility.isPending ? (
                <p role="status">Checking verification availability…</p>
              ) : eligibility.isError ? (
                <InlineAlert as="div" role="alert" className={own.notice}>
                  <p>Verification availability could not be confirmed.</p>
                  <button onClick={() => void eligibility.refetch()}>Check again</button>
                </InlineAlert>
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
                    <InlineAlert
                      as="div"
                      variant="success"
                      role="status"
                      className="p-3 rounded-xl border border-emerald-200 bg-emerald-50 text-emerald-800 text-xs"
                    >
                      {payoutSuccess}
                    </InlineAlert>
                  )}
                  {payoutError && (
                    <InlineAlert
                      as="div"
                      role="alert"
                      className="p-3 rounded-xl border border-rose-200 bg-rose-50 text-rose-800 text-xs"
                    >
                      {payoutError}
                    </InlineAlert>
                  )}

                  <form onSubmit={handleRequestPayout} className="space-y-3">
                    <div>
                      <div className="flex justify-between items-center text-xs mb-1">
                        <label htmlFor="payout-amount" className="font-semibold text-[var(--ink)]">
                          Amount to receive in your bank (₦)
                        </label>
                        <span className="text-[var(--muted)]">
                          Available: {amount(query.data?.available_minor)}
                        </span>
                      </div>
                      <div className="relative">
                        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--muted)] font-bold text-sm">
                          ₦
                        </span>
                        <input
                          id="payout-amount"
                          type="number"
                          step="0.01"
                          min="1000"
                          value={payoutAmount}
                          onChange={(e) => {
                            setPayoutAmount(e.target.value);
                            setFeeQuote(null);
                            setFeeConsent(false);
                          }}
                          placeholder="1,000"
                          disabled={
                            isSubmitting ||
                            !query.data?.available_minor ||
                            parseInt(query.data.available_minor, 10) < 100000
                          }
                          className="w-full pl-8 pr-16 py-2.5 rounded-xl border border-[var(--line)] bg-[var(--surface)] text-sm font-semibold text-[var(--ink)] focus:outline-none focus:border-[var(--orange)]"
                        />
                      </div>
                    </div>

                    <p className="text-xs text-[var(--muted)]">
                      Provider fee is shown before you confirm.
                    </p>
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
                        {isSubmitting ? 'Checking…' : 'Review fees'}
                      </button>
                    </div>
                  </form>
                  {feeQuote && (
                    <section className={own.quoteCard} aria-label="Review payout fees">
                      <div className={own.quoteHeader}>
                        <h3>Review your withdrawal</h3>
                        {feeQuote.state !== 'unknown' &&
                          feeQuote.state !== 'consumed' &&
                          feeQuote.state !== 'review' && (
                            <span className={own.quoteBadge}>
                              Valid until {new Date(feeQuote.expires_at).toLocaleTimeString()}
                            </span>
                          )}
                      </div>
                      {feeQuote.state === 'unknown' ? (
                        <div className={own.quoteFooter}>
                          <p>
                            The provider fee is not confirmed yet. No withdrawal has been executed.
                          </p>
                          <div className={own.quoteActions}>
                            <button
                              type="button"
                              className={own.payoutSubmitBtn}
                              disabled={isSubmitting}
                              onClick={() => void refreshQuote()}
                            >
                              Check fee quote
                            </button>
                          </div>
                        </div>
                      ) : feeQuote.state === 'consumed' ? (
                        <p>
                          This withdrawal has already been requested. Check your payout history
                          below.
                        </p>
                      ) : feeQuote.state === 'review' ? (
                        <p>This quote requires review. No withdrawal has been executed.</p>
                      ) : (
                        <>
                          <div className={own.quoteBreakdown}>
                            <div className={own.quoteRow}>
                              <span>To your bank</span>
                              <span>{amount(feeQuote.bank_net_minor)}</span>
                            </div>
                            <div className={own.quoteRow}>
                              <span>Provider withdrawal fee</span>
                              <span>{amount(feeQuote.fee_minor)}</span>
                            </div>
                            <div className={own.quoteTotal}>
                              <span>Total from your proceeds</span>
                              <span>{amount(feeQuote.amount_minor)}</span>
                            </div>
                          </div>
                          {feeQuote.expired || quoteExpired ? (
                            <p className="mt-3 text-sm" style={{ color: 'var(--muted)' }}>
                              This quote has expired. Request a fresh fee quote above.
                            </p>
                          ) : feeQuote.confirmation_required ? (
                            <div className={own.quoteFooter}>
                              <label className={own.quoteConsent}>
                                <input
                                  type="checkbox"
                                  checked={feeConsent}
                                  onChange={(e) => setFeeConsent(e.target.checked)}
                                />
                                <span>I agree to this fee and total deduction.</span>
                              </label>
                              <div className={own.quoteActions}>
                                <button
                                  type="button"
                                  className={own.payoutSubmitBtn}
                                  disabled={isSubmitting || !feeConsent}
                                  onClick={() => void confirmPayout()}
                                >
                                  {isSubmitting ? 'Confirming…' : 'Confirm withdrawal'}
                                </button>
                              </div>
                            </div>
                          ) : (
                            <>
                              <p>
                                Your available proceeds cannot cover this bank amount plus its fee.
                              </p>
                              {feeQuote.fee_minor !== null &&
                                BigInt(feeQuote.available_minor) - BigInt(feeQuote.fee_minor) >=
                                  BigInt(100000) && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const adjusted =
                                        BigInt(feeQuote.available_minor) -
                                        BigInt(feeQuote.fee_minor!);
                                      setPayoutAmount(
                                        `${adjusted / BigInt(100)}.${(adjusted % BigInt(100)).toString().padStart(2, '0')}`
                                      );
                                      setFeeQuote(null);
                                      setFeeConsent(false);
                                    }}
                                  >
                                    Adjust amount for this fee
                                  </button>
                                )}
                              <p>
                                Review a fresh quote after changing the amount; its fee may differ.
                              </p>
                            </>
                          )}
                        </>
                      )}
                    </section>
                  )}
                </div>
              ) : (
                <div className={own.notice}>
                  <h3>
                    {eligibility.data?.status === 'review_required'
                      ? 'Payouts paused for review'
                      : eligibility.data?.bank_setup_available
                        ? 'Bank account confirmation required'
                        : 'Withdrawals are not available yet'}
                  </h3>
                  {eligibility.data?.status === 'review_required' ? (
                    <PayoutReviewNotice
                      storeName={eligibility.data.store_name}
                      refresh={() => eligibility.refetch()}
                      busy={eligibility.isFetching}
                    />
                  ) : (
                    <p>
                      {eligibility.data?.message ||
                        'Verify your payout bank account to enable withdrawals.'}
                    </p>
                  )}
                  {eligibility.data?.status !== 'review_required' &&
                    eligibility.data?.bank_setup_available && (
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
              )}
            </section>
            <aside className={`${dashboard.card} space-y-3`}>
              <h2>How proceeds become available</h2>
              <p className="text-sm text-[var(--muted)] leading-relaxed">
                Funds move from Pending to Available once payment release is confirmed when the
                buyer confirms receipt, or 24 hours after a seller-requested release notice with no
                dispute.
              </p>
              <Link className={`${styles.link} inline-block pt-1`} href="/seller/orders">
                View store orders →
              </Link>
            </aside>
          </div>
          <section className={`${dashboard.card} ${own.history}`} aria-label="Payout history">
            <h2>Payout history</h2>
            {history.isPending ? (
              <div className="space-y-2 py-2" role="status" aria-label="Loading payout history">
                <SkeletonBar className="h-10 w-full rounded-xl" />
                <SkeletonBar className="h-10 w-full rounded-xl" />
              </div>
            ) : history.isError ? (
              <InlineAlert as="p" role="alert">
                Payout history could not be loaded.{' '}
                <button onClick={() => void history.refetch()}>Try again</button>
              </InlineAlert>
            ) : (
              <>
                {history.data.items.length === 0 ? (
                  <p>No payout requests on this page.</p>
                ) : (
                  history.data.items.map((row) => {
                    const statusText = states[row.state] ?? 'Status requires review';
                    const isPaid = row.state === 'paid' || row.state === 'settled';
                    return (
                      <article
                        className={own.row}
                        key={row.id}
                        aria-label={`Payout ${row.reference}`}
                      >
                        <div className={own.rowTop}>
                          <div>
                            <div className={own.rowRef}>{row.reference}</div>
                            <div className={own.rowDate}>
                              {new Date(row.created_at).toLocaleString()}
                            </div>
                          </div>
                          <span
                            className={`${own.rowStatus} ${
                              isPaid ? own.rowStatusSuccess : own.rowStatusWarn
                            }`}
                          >
                            {statusText}
                          </span>
                        </div>
                        <dl className={own.rowMetrics}>
                          <div className={own.rowMetric}>
                            <dt>To your bank</dt>
                            <dd>{amount(row.bank_net_minor)}</dd>
                          </div>
                          <div className={own.rowMetric}>
                            <dt>Provider fee</dt>
                            <dd>{amount(row.fee_minor)}</dd>
                          </div>
                          <div className={own.rowMetric}>
                            <dt>Total deducted</dt>
                            <dd>{amount(row.amount_minor)}</dd>
                          </div>
                          {row.returned_minor !== null && (
                            <div className={own.rowMetric}>
                              <dt>Returned amount</dt>
                              <dd>{amount(row.returned_minor)}</dd>
                            </div>
                          )}
                        </dl>
                        {row.reconciliation_required && (
                          <p className={own.rowNote} role="status">
                            Financial review required. This record does not authorize another
                            payout.
                          </p>
                        )}
                        {row.restoration_pending && (
                          <p className={own.rowNote}>
                            Return to proceeds is awaiting confirmation.
                          </p>
                        )}
                        {row.execution_status === 'waiting_provider' && (
                          <p className={own.rowNote}>Waiting for the financial provider.</p>
                        )}
                      </article>
                    );
                  })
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
        </div>
      )}
    </div>
  );
}
