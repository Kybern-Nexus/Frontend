'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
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
              <div className={own.notice}>
                <h3>Withdrawals are not available yet</h3>
                {eligibility.isPending ? (
                  <p role="status">Checking verification availability…</p>
                ) : eligibility.isError ? (
                  <p role="alert">
                    Verification availability could not be confirmed.{' '}
                    <button onClick={() => void eligibility.refetch()}>Check again</button>
                  </p>
                ) : (
                  <p>
                    Identity and bank verification are not available yet. No verified status or bank
                    beneficiary has been confirmed here.
                  </p>
                )}
              </div>
              <div className={own.actions}>
                <button disabled aria-describedby="payout-closed">
                  Request payout
                </button>
              </div>
              <p id="payout-closed" className={styles.caption}>
                No payout can be initiated from this page. Provider fees, limits and bank details
                must be confirmed before withdrawals become available.
              </p>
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
