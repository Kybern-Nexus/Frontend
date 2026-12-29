'use client';

import { pollingInterval } from '@/lib/query-polling';

import { InlineAlert } from '@/components/ui/inline-alert';

import Link from 'next/link';
import { FormEvent, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import api from '@/config/axiosConfig';
import styles from './checkout.module.css';
import CustomSelect from '../ui/customSelect';

type Bank = {
  id: string;
  state: string;
  expired: boolean;
  account_name: string | null;
  account_last_four: string;
};
type Stock = {
  id: string;
  product_name: string;
  variant_name: string;
  quantity: string;
  unit_name: string;
  disposition: string | null;
  can_assess: boolean;
};
type RefundSource = {
  source_kind: 'dispute' | 'cancellation';
  source_id: string;
  version: string;
  eligible: boolean;
  seller_funding_eligible?: boolean;
  blockers?: string[];
  fee_confirmation_required: boolean;
  effective_deduction_percent: string;
  gross_minor: number;
  amount_minor: number;
  retained_provider_fee_minor: number;
  retained_commission_minor: number;
};
type Overview = {
  store_credit_restored_minor: number;
  sources?: RefundSource[];
  wallet_refunds_available?: boolean;
  wallet_refunds?: {
    reference: string;
    state: string;
    expected_minor: number;
    credited_minor: number;
    pending_minor: number;
    store_credit_issued_minor: number;
    store_credit_offer_minor: number;
    store_credit_policy: string;
  }[];
  bank_verification_available: boolean;
  financial_processing_available: boolean;
  bank: Bank | null;
  operations: {
    reference: string;
    state: string;
    amount_minor: number;
    buyer_receives_minor: number;
    buyer_withdrawal_fee_minor: number;
    confirmation_required: boolean;
    quote_version: string;
    quote_expires_at: string;
    quote_expired: boolean;
    bank_resolution_id: string;
    refund_completed: boolean;
    reconciliation_required: boolean;
  }[];
  stock_outcomes: Stock[];
};
const money = (minor: number) =>
  new Intl.NumberFormat('en-NG', { style: 'currency', currency: 'NGN' }).format(minor / 100);
type Command = { url: string; body: object };

function BankForm({
  path,
  bank,
  refresh,
}: {
  path: string;
  bank: Bank | null;
  refresh: () => Promise<unknown>;
}) {
  const banks = useQuery({
    queryKey: ['refund-banks', path],
    queryFn: async () =>
      (await api.get<{ banks: { code: string; name: string }[] }>(`${path}/refund-bank/banks`)).data
        .banks,
    retry: false,
    gcTime: 0,
  });
  const [code, setCode] = useState('');
  const [number, setNumber] = useState('');
  const [ack, setAck] = useState(false);
  const [command, setCommand] = useState<Command | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  async function execute(next: Command) {
    setCommand(next);
    setBusy(true);
    setMessage('');
    try {
      await api.post(next.url, next.body);
      setNumber('');
      setAck(false);
      setCommand(null);
      setMessage('Bank details updated. This does not mean a refund has been paid.');
      await refresh();
    } catch {
      setMessage(
        'Could not confirm this request. Retry it, or sign in again if your recent authentication expired.'
      );
    } finally {
      setBusy(false);
    }
  }
  function resolve(event: FormEvent) {
    event.preventDefault();
    void execute({
      url: `${path}/refund-bank/resolve`,
      body: { client_id: crypto.randomUUID(), bank_code: code, account_number: number },
    });
  }
  return (
    <section className={styles.notice} aria-label="Refund bank account">
      <h4 className="font-bold">Your refund bank account</h4>
      <p>
        Check the resolved account name before confirming. Full account details are not shared with
        the merchant.
      </p>
      {bank && (
        <p>
          {bank.account_name ?? 'Name not resolved'} · account ending {bank.account_last_four} ·{' '}
          {bank.expired
            ? 'confirmation expired'
            : bank.state === 'confirmed'
              ? 'confirmed'
              : 'not yet confirmed'}
        </p>
      )}
      {bank?.state === 'resolved' && !bank.expired && (
        <>
          <label className="flex gap-2">
            <input
              type="checkbox"
              checked={ack}
              disabled={busy || !!command}
              onChange={(e) => setAck(e.target.checked)}
            />{' '}
            I recognise this account name and want my refund sent here.
          </label>
          <button
            className={styles.link}
            disabled={!ack || busy || !!command}
            onClick={() =>
              void execute({
                url: `${path}/refund-bank/confirm`,
                body: { resolution_id: bank.id, acknowledged: true },
              })
            }
          >
            Confirm refund account
          </button>
        </>
      )}
      <form onSubmit={resolve} className="space-y-3">
        <fieldset disabled={busy || !!command} className="space-y-3">
          <label className="block">
            Bank
            <CustomSelect
              label="Choose your bank"
              value={code}
              options={[
                { value: '', label: 'Choose your bank' },
                ...(banks.data?.map((b) => ({
                  value: b.code,
                  label: b.name,
                })) || []),
              ]}
              onChange={(value) => setCode(value)}
              required
            />
          </label>
          <label className="block">
            Account number
            <input
              required
              className="block border p-2"
              type="text"
              inputMode="numeric"
              autoComplete="off"
              pattern="[0-9]{10}"
              maxLength={10}
              value={number}
              onChange={(e) => setNumber(e.target.value.replace(/\D/g, ''))}
            />
          </label>
          <button
            className={styles.link}
            disabled={banks.isError || !banks.data?.length}
            type="submit"
          >
            Check account name
          </button>
        </fieldset>
      </form>
      {banks.isError && (
        <InlineAlert as="p" role="alert">
          Bank verification is unavailable.{' '}
          <button className={styles.link} onClick={() => void banks.refetch()}>
            Try again
          </button>
        </InlineAlert>
      )}
      {command && (
        <button className={styles.link} disabled={busy} onClick={() => void execute(command)}>
          Retry the same bank request
        </button>
      )}
      {message && (
        <p role="status">
          {message}{' '}
          <Link className={styles.link} href="/login">
            Sign in again
          </Link>
        </p>
      )}
    </section>
  );
}

function StockControl({
  item,
  path,
  refresh,
}: {
  item: Stock;
  path: string;
  refresh: () => Promise<unknown>;
}) {
  const [restock, setRestock] = useState(false);
  const [resalable, setResalable] = useState(false);
  const [command, setCommand] = useState<object | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  async function save() {
    const body = command ?? {
      client_id: crypto.randomUUID(),
      disposition: restock ? 'restock' : 'do_not_restock',
      resalable: restock && resalable,
    };
    setCommand(body);
    setBusy(true);
    try {
      await api.post(`${path}/refund-stock/${item.id}`, body);
      setCommand(null);
      await refresh();
    } catch {
      setMessage('Could not confirm this stock update. Retry the same assessment.');
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className={styles.notice}>
      <p>
        {item.product_name} · {item.variant_name} · {item.quantity} {item.unit_name}
      </p>
      {item.disposition ? (
        <p>
          {item.disposition === 'restock'
            ? 'Returned to available stock'
            : 'Kept out of available stock'}
        </p>
      ) : item.can_assess ? (
        <>
          <fieldset disabled={busy || !!command}>
            <label className="block">
              <input
                type="checkbox"
                checked={restock}
                onChange={(e) => {
                  setRestock(e.target.checked);
                  setResalable(false);
                }}
              />{' '}
              Restore this returned quantity to stock
            </label>
            {restock && (
              <label className="block">
                <input
                  type="checkbox"
                  checked={resalable}
                  onChange={(e) => setResalable(e.target.checked)}
                />{' '}
                I checked the original product and variant; the goods are safe and resalable.
              </label>
            )}
          </fieldset>
          <button
            className={styles.link}
            disabled={busy || (restock && !resalable)}
            onClick={() => void save()}
          >
            {command ? 'Retry stock assessment' : 'Save stock assessment'}
          </button>
        </>
      ) : (
        <p>Stock assessment awaits verified receipt or automatic cancellation processing.</p>
      )}
      {message && <p role="status">{message}</p>}
    </div>
  );
}

function WithdrawalQuote({
  path,
  operation,
  bank,
  refresh,
}: {
  path: string;
  operation: Overview['operations'][number];
  bank: Bank | null;
  refresh: () => Promise<unknown>;
}) {
  const [acknowledged, setAcknowledged] = useState(false);
  const [pending, setPending] = useState<Command | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const expired = operation.quote_expired;
  const currentBank =
    bank && !bank.expired && bank.state === 'confirmed' && bank.id === operation.bank_resolution_id;
  async function confirm(command?: Command) {
    const next = command ?? {
      url: `${path}/refunds/${encodeURIComponent(operation.reference)}/confirm-withdrawal`,
      body: {
        client_id: crypto.randomUUID(),
        quote_version: operation.quote_version,
        acknowledged: true,
      },
    };
    setPending(next);
    setBusy(true);
    setMessage('');
    try {
      const result = await api.post<{ state: string }>(next.url, next.body);
      setPending(null);
      setAcknowledged(false);
      setMessage(
        result.data.state === 'cancelled'
          ? 'This quote expired or changed. Refresh your bank details and request a new quote.'
          : 'Withdrawal approved for processing. Bank payment is not confirmed yet.'
      );
      await refresh();
    } catch {
      setMessage(
        'Confirmation could not be verified. Retry the same request or refresh the quote.'
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <section aria-label="Confirm refund withdrawal" className={styles.notice}>
      <p>Approved refund: {money(operation.amount_minor)}</p>
      <p>Withdrawal fee, including applicable VAT: {money(operation.buyer_withdrawal_fee_minor)}</p>
      <p>
        <strong>Your bank receives: {money(operation.buyer_receives_minor)}</strong>
      </p>
      {currentBank && (
        <p>
          To {bank.account_name}, account ending {bank.account_last_four}.
        </p>
      )}
      <p>
        The withdrawal fee is deducted from your refund. You must confirm this quote before we
        submit the bank payment.
      </p>
      <p>Quote expires {new Date(operation.quote_expires_at).toLocaleString()}.</p>
      {(expired || !currentBank) && (
        <p role="status">
          Refresh the quote and confirm your current bank details before continuing.
        </p>
      )}
      <label>
        <input
          type="checkbox"
          checked={acknowledged}
          disabled={busy || !!pending || expired || !currentBank}
          onChange={(event) => setAcknowledged(event.target.checked)}
        />
        I accept the displayed withdrawal fee and the exact amount my bank will receive.
      </label>
      <button
        type="button"
        className={styles.button}
        disabled={busy || !acknowledged || expired || !currentBank}
        onClick={() => void confirm(pending ?? undefined)}
      >
        {busy ? 'Confirming…' : pending ? 'Retry same confirmation' : 'Confirm withdrawal'}
      </button>
      {message && <p role="status">{message}</p>}
    </section>
  );
}

function RefundFeeReview({
  source,
  path,
  refresh,
}: {
  source: RefundSource;
  path: string;
  refresh: () => Promise<unknown>;
}) {
  const [ack, setAck] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function confirm() {
    setBusy(true);
    setError('');
    try {
      await api.post(`${path}/refunds/confirm-fees`, {
        source_kind: source.source_kind,
        source_id: source.source_id,
        version: source.version,
        acknowledged: true,
      });
      await refresh();
    } catch {
      setError(
        'Could not confirm this breakdown. Refresh and review the current amounts before retrying.'
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className={styles.notice} aria-label="Review refund deductions">
      <h4 className="font-bold">Review your refund</h4>
      <p>
        Total retained charges: approximately {source.effective_deduction_percent}% of the approved
        amount. The exact amounts below control your refund.
      </p>
      <p>Approved amount before retained charges: {money(source.gross_minor)}</p>
      <p>Non-refundable payment processing charge: {money(source.retained_provider_fee_minor)}</p>
      <p>MartsPlaza commission already collected: {money(source.retained_commission_minor)}</p>
      <p>
        <strong>Refund to your buyer wallet: {money(source.amount_minor)}</strong>
      </p>
      <p>
        These charges are retained from the original payment. No uncollected or waived commission is
        deducted. A separate bank withdrawal has its own disclosed fee and minimum.
      </p>
      <label className="flex gap-2">
        <input
          type="checkbox"
          checked={ack}
          disabled={busy}
          onChange={(e) => setAck(e.target.checked)}
        />
        I have reviewed the retained charges and agree to this wallet refund amount.
      </label>
      <button className={styles.link} disabled={!ack || busy} onClick={() => void confirm()}>
        {busy ? 'Confirming…' : 'Confirm refund breakdown'}
      </button>
      {error && (
        <InlineAlert as="p" role="alert">
          {error}
        </InlineAlert>
      )}
    </section>
  );
}

function AcceptStoreCredit({
  refund,
  refresh,
}: {
  refund: NonNullable<Overview['wallet_refunds']>[number];
  refresh: () => Promise<unknown>;
}) {
  const [ack, setAck] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function accept() {
    setBusy(true);
    setError('');
    try {
      await api.post(`/api/v1/commerce/store-credit/refunds/${refund.reference}/accept`, {
        expected_minor: refund.store_credit_offer_minor,
        policy: refund.store_credit_policy,
        acknowledged: true,
      });
      await refresh();
    } catch {
      setError(
        'Could not confirm acceptance. Refresh the refund and retry the same amount; no credit is assumed issued.'
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className={styles.notice} aria-label="Accept same-store refund credit">
      <p>
        The seller still owes {money(refund.store_credit_offer_minor)}. This amount has not been
        credited to your buyer wallet. You can keep it pending for payment, or choose same-store
        credit toward a future eligible purchase. Accepting store credit replaces the cash owed for
        this amount.
      </p>
      <label className="flex gap-2">
        <input
          type="checkbox"
          checked={ack}
          disabled={busy}
          onChange={(e) => setAck(e.target.checked)}
        />
        I choose this amount as credit owed by this seller. It is not buyer wallet cash, has no
        automatic expiry, and can only be applied at this store.
      </label>
      <p>
        A later checkout must still meet the payment provider’s minimum cash amount. If that paid
        order is refunded, used credit is restored separately from its cash refund.
      </p>
      <button
        type="button"
        className={styles.link}
        disabled={!ack || busy}
        onClick={() => void accept()}
      >
        {busy ? 'Confirming…' : 'Accept same-store credit'}
      </button>
      {error && (
        <InlineAlert as="p" role="alert">
          {error}
        </InlineAlert>
      )}
    </section>
  );
}

export default function RefundCenter({
  orderId,
  principal,
  merchant,
}: {
  orderId: string;
  principal?: string;
  merchant: boolean;
}) {
  const path = `/api/v1/commerce/orders/${orderId}`;
  const query = useQuery({
    queryKey: ['refund-overview', principal, orderId],
    enabled: !!principal,
    queryFn: async () => (await api.get<Overview>(`${path}/refunds`)).data,
    refetchInterval: pollingInterval(10000),
    retry: false,
    gcTime: 0,
  });
  const [processing, setProcessing] = useState(false);
  const [message, setMessage] = useState('');
  async function process() {
    setProcessing(true);
    try {
      await api.post(`${path}/refunds/process`, { client_id: crypto.randomUUID() });
      setMessage(
        'Processing check requested. Payment is complete only when the financial partner confirms it.'
      );
      await query.refetch();
    } catch {
      setMessage('Could not request a processing check. Please try again.');
    } finally {
      setProcessing(false);
    }
  }
  const data = query.data;
  return (
    <section className={styles.card} aria-label="Refund progress">
      <h3 className="font-bold">Refund progress</h3>
      {query.isPending && <p role="status">Loading refund progress…</p>}
      {query.isError && (
        <InlineAlert as="p" role="alert">
          Could not load refund progress.
        </InlineAlert>
      )}
      <button className={styles.link} onClick={() => void query.refetch()}>
        Refresh refund progress
      </button>
      {data && (
        <>
          {data.sources?.some((source) =>
            source.blockers?.includes('courier_cancellation_pending')
          ) && (
            <InlineAlert as="p" role="status">
              Your cancellation is recorded. This refund is waiting for courier cancellation checks
              before it can be processed.
            </InlineAlert>
          )}
          {!merchant &&
            data.sources
              ?.filter(
                (source) =>
                  (source.eligible || source.seller_funding_eligible) &&
                  source.fee_confirmation_required
              )
              .map((source) => (
                <RefundFeeReview
                  key={source.version}
                  source={source}
                  path={path}
                  refresh={() => query.refetch()}
                />
              ))}
          {!data.operations.length && <p>No bank refund has been submitted for this order.</p>}
          {data.operations.map((op) => (
            <div key={op.reference} className={styles.notice}>
              <p>
                {op.reference} · {money(op.amount_minor)}
              </p>
              <p>
                {op.refund_completed
                  ? 'Bank payment confirmed'
                  : op.state === 'awaiting_confirmation'
                    ? 'Review and confirm the withdrawal fee'
                    : op.state === 'failed'
                      ? 'Payment failed; review required'
                      : op.reconciliation_required
                        ? 'Financial partner confirmation requires review'
                        : op.state === 'cancelled'
                          ? 'This unsubmitted refund was cancelled'
                          : 'Refund processing pending'}
              </p>
              {!merchant && op.confirmation_required && (
                <WithdrawalQuote
                  key={`${op.reference}:${op.quote_version}`}
                  path={path}
                  operation={op}
                  bank={data.bank}
                  refresh={() => query.refetch()}
                />
              )}
              {op.refund_completed && op.reconciliation_required && (
                <p>
                  The confirmed bank payment is recorded; a later provider discrepancy needs review.
                </p>
              )}
            </div>
          ))}
          {data.store_credit_restored_minor > 0 && (
            <p className={styles.notice}>
              Same-store credit restored: {money(data.store_credit_restored_minor)}. This is
              separate from your cash refund and remains owed by the original seller. Availability
              is checked at checkout.
            </p>
          )}
          {data.wallet_refunds?.map((refund) => (
            <div className={styles.notice} key={refund.reference}>
              <p>Approved refund amount · {money(refund.expected_minor)}</p>
              <p>
                Confirmed wallet credit: {money(refund.credited_minor)} · Still pending:{' '}
                {money(refund.pending_minor)}
              </p>
              {refund.pending_minor > 0 && refund.credited_minor > 0 && (
                <p>
                  The remaining approved refund is still owed by the seller. It is not available
                  wallet cash and will not be marked paid without verified funding or an explicitly
                  accepted credit resolution.
                </p>
              )}
              {refund.store_credit_issued_minor > 0 && (
                <p>
                  Seller credit issued separately: {money(refund.store_credit_issued_minor)}. It is
                  owed by this store and available through its checkout, subject to prior use and
                  reservations. It is not wallet cash.
                </p>
              )}
              {!merchant && refund.store_credit_offer_minor > 0 && (
                <AcceptStoreCredit
                  key={`${refund.reference}:${refund.store_credit_offer_minor}`}
                  refund={refund}

                  refresh={() => query.refetch()}
                />
              )}
              <p>
                Funds are held in your protected MartsPlaza wallet. A wallet credit is separate from
                a bank withdrawal.
              </p>
            </div>
          ))}
          {!merchant && data.wallet_refunds_available && (
            <Link href="/account/wallet" className={styles.link}>
              View buyer wallet and bank withdrawals
            </Link>
          )}
          {!merchant &&
            !data.wallet_refunds_available &&
            (data.bank_verification_available ? (
              <BankForm
                key={`${principal}:${orderId}`}
                path={path}
                bank={data.bank}
                refresh={() => query.refetch()}
              />
            ) : (
              <p>Refund bank verification is awaiting financial-partner activation.</p>
            ))}
          {data.financial_processing_available || data.wallet_refunds_available ? (
            <button className={styles.link} disabled={processing} onClick={() => void process()}>
              Check pending refund processing
            </button>
          ) : (
            <p>
              Live refund processing is awaiting financial-partner activation. An agreed resolution
              alone does not send money.
            </p>
          )}
          {merchant &&
            data.stock_outcomes.map((item) => (
              <StockControl key={item.id} item={item} path={path} refresh={() => query.refetch()} />
            ))}
        </>
      )}
      {message && <p role="status">{message}</p>}
    </section>
  );
}
