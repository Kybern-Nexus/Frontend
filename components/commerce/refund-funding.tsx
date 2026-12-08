'use client';

import { pollingInterval } from '@/lib/query-polling';

import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import axios from 'axios';
import api from '@/config/axiosConfig';
import { InlineAlert } from '@/components/ui/inline-alert';
import { ConfirmationDialog } from '@/components/ui/confirmation-dialog';
import { formatProceedsMoney } from '@/lib/proceeds';
import styles from './merchant-proceeds.module.css';
import dashboard from '@/components/seller/MerchantDashboard.module.css';

const path = '/api/v1/commerce/refund-funding';
type Funding = {
  reference: string;
  state: string;
  amount_minor: number;
  fee_minor: number | null;
  total_debit_minor: number | null;
  quote_version: string | null;
  expires_at: string;
  confirmation_required: boolean;
  message: string | null;
};
type Item = {
  refund_reference: string;
  order_reference: string;
  store_name: string;
  pending_minor: number;
  store_credit_accepted: boolean;
  ready_for_funding?: boolean;
  verification_state?: string;
  funding: Funding | null;
};
const money = (value: number | null) => formatProceedsMoney(value === null ? null : String(value));
function failure(error: unknown) {
  return axios.isAxiosError(error) && typeof error.response?.data?.detail === 'string'
    ? error.response.data.detail
    : 'Could not update this refund transfer. Refresh its status before trying again.';
}

/** Repays an original seller's approved cash debt, never an arbitrary wallet send. */
export function RefundFunding({
  principalKey,
  onUpdated,
}: {
  principalKey: string;
  onUpdated?: () => void;
}) {
  const cache = useQueryClient();
  const [review, setReview] = useState<Funding | null>(null);
  const [error, setError] = useState<string | null>(null);
  const query = useQuery({
    queryKey: ['refund-funding', principalKey],
    queryFn: async () => (await api.get<{ items: Item[] }>(path)).data,
    refetchInterval: (q) =>
      q.state.data?.items.some(
        (i) =>
          (i.verification_state &&
            ['queued', 'reading', 'submitting', 'unknown'].includes(i.verification_state)) ||
          (i.funding && !['credited', 'failed', 'expired', 'review'].includes(i.funding.state))
      )
        ? pollingInterval(5000)(q)
        : false,
  });
  const action = useMutation({
    mutationFn: async ({ url, body }: { url: string; body: object }) =>
      (await api.post<Funding>(url, body)).data,
    onMutate: () => setError(null),
    onSuccess: async () => {
      setReview(null);
      await cache.invalidateQueries({ queryKey: ['refund-funding', principalKey] });
      await cache.invalidateQueries({ queryKey: ['merchant-proceeds', principalKey] });
      onUpdated?.();
    },
    onError: (e) => setError(failure(e)),
  });
  return (
    <section className={`${dashboard.card} space-y-3`} aria-label="Outstanding cash refunds">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2>Outstanding cash refunds</h2>
        {query.data?.items.length === 0 && (
          <span className="text-xs font-medium text-[var(--muted)]">
            No outstanding cash refunds
          </span>
        )}
      </div>
      {query.data && query.data.items.length > 0 && (
        <p className="text-xs text-[var(--muted)]">
          Pay an approved refund using held refund funds and available proceeds.
        </p>
      )}
      {query.isPending && <p role="status">Loading refund balances…</p>}
      {query.isError && (
        <InlineAlert>
          Refund balances could not be loaded.{' '}
          <button type="button" onClick={() => void query.refetch()}>
            Try again
          </button>
        </InlineAlert>
      )}
      {error && <InlineAlert>{error}</InlineAlert>}
      {query.data?.items.map((item) => {
        const funding = item.funding;
        const fresh =
          !funding ||
          ['failed', 'expired'].includes(funding.state) ||
          (funding.state === 'quoted' && !funding.confirmation_required);
        return (
          <div className={styles.notice} key={item.refund_reference}>
            <h3>Order {item.order_reference}</h3>
            <p>
              Refund balance still owed: <strong>{money(item.pending_minor)}</strong>
            </p>
            {item.store_credit_accepted && (
              <p>
                This balance is covered by accepted store credit. It cannot also be paid as cash.
              </p>
            )}
            {funding?.message && <p role="status">{funding.message}</p>}
            {fresh &&
              item.pending_minor > 0 &&
              item.ready_for_funding === false &&
              !item.store_credit_accepted && (
                <p role="status">
                  {item.verification_state === 'review' || item.verification_state === 'partial'
                    ? 'This refund needs review before a payment can be prepared.'
                    : 'Verifying the refund’s payment history before preparing a transfer.'}
                </p>
              )}
            {funding &&
              !['quoted', 'credited', 'failed', 'expired', 'review'].includes(funding.state) && (
                <p role="status">
                  {funding.state === 'queued' || funding.state === 'quote_unknown'
                    ? 'Checking recipient and transfer fee…'
                    : 'Transfer is processing. Buyer credit is not yet confirmed.'}
                </p>
              )}
            {fresh &&
              item.pending_minor > 0 &&
              item.ready_for_funding !== false &&
              !item.store_credit_accepted && (
                <button
                  type="button"
                  className={styles.payoutSubmitBtn}
                  disabled={action.isPending}
                  onClick={() =>
                    action.mutate({
                      url: `${path}/${item.refund_reference}/quotes`,
                      body: { client_id: crypto.randomUUID(), expected_minor: item.pending_minor },
                    })
                  }
                >
                  Review refund payment
                </button>
              )}
            {funding?.confirmation_required && (
              <>
                <p>
                  Buyer receives: {money(funding.amount_minor)} · Transfer fee:{' '}
                  {money(funding.fee_minor)} · Total from your proceeds:{' '}
                  {money(funding.total_debit_minor)}
                </p>
                <button
                  type="button"
                  className={styles.payoutSubmitBtn}
                  disabled={action.isPending}
                  onClick={() => {
                    setError(null);
                    setReview(funding);
                  }}
                >
                  Confirm refund payment
                </button>
              </>
            )}
          </div>
        );
      })}
      <ConfirmationDialog
        open={review !== null}
        title="Pay the remaining refund?"
        description={
          review ? (
            <>
              The original buyer receives {money(review.amount_minor)} in their wallet. The transfer
              fee is {money(review.fee_minor)}; your total debit is{' '}
              {money(review.total_debit_minor)}. This pays the approved refund balance and cannot
              also be claimed as store credit.
            </>
          ) : (
            ''
          )
        }
        confirmLabel="Pay refund balance"
        pendingLabel="Confirming…"
        busy={action.isPending}
        error={error}
        onCancel={() => setReview(null)}
        onConfirm={async () => {
          if (!review?.quote_version) return;
          await action.mutateAsync({
            url: `${path}/${review.reference}/confirm`,
            body: { quote_version: review.quote_version, acknowledged: true },
          });
        }}
      />
    </section>
  );
}
