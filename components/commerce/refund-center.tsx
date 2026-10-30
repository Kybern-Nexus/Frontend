'use client';

import Link from 'next/link';
import { FormEvent, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import api from '@/config/axiosConfig';
import styles from './checkout.module.css';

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
type Overview = {
  bank_verification_available: boolean;
  financial_processing_available: boolean;
  bank: Bank | null;
  operations: {
    reference: string;
    state: string;
    amount_minor: number;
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
            <select
              required
              className="block border p-2"
              value={code}
              onChange={(e) => setCode(e.target.value)}
            >
              <option value="">Choose your bank</option>
              {banks.data?.map((b) => (
                <option key={b.code} value={b.code}>
                  {b.name}
                </option>
              ))}
            </select>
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
        <p role="alert">
          Bank verification is unavailable.{' '}
          <button className={styles.link} onClick={() => void banks.refetch()}>
            Try again
          </button>
        </p>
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
    refetchInterval: 10000,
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
      {query.isError && <p role="alert">Could not load refund progress.</p>}
      <button className={styles.link} onClick={() => void query.refetch()}>
        Refresh refund progress
      </button>
      {data && (
        <>
          {!data.operations.length && <p>No bank refund has been submitted for this order.</p>}
          {data.operations.map((op) => (
            <div key={op.reference} className={styles.notice}>
              <p>
                {op.reference} · {money(op.amount_minor)}
              </p>
              <p>
                {op.refund_completed
                  ? 'Bank payment confirmed'
                  : op.state === 'failed'
                    ? 'Payment failed; review required'
                    : op.reconciliation_required
                      ? 'Financial partner confirmation requires review'
                      : op.state === 'cancelled'
                        ? 'This unsubmitted refund was cancelled'
                        : 'Refund processing pending'}
              </p>
              {op.refund_completed && op.reconciliation_required && (
                <p>
                  The confirmed bank payment is recorded; a later provider discrepancy needs review.
                </p>
              )}
            </div>
          ))}
          {!merchant &&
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
          {data.financial_processing_available ? (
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
