'use client';

import { pollingInterval } from '@/lib/query-polling';

import { InlineAlert } from '@/components/ui/inline-alert';
import { NotificationListSkeleton } from '@/components/ui/loading-skeletons';
import { FormEvent, useState } from 'react';
import Link from 'next/link';
import axios from 'axios';
import { useQuery } from '@tanstack/react-query';
import api from '@/config/axiosConfig';
import { useAuth } from '@/hooks/useAuth';
import CheckoutShell from './checkout-shell';
import styles from './checkout.module.css';
import CustomSelect from '../ui/customSelect';

type Bank = {
  id: string;
  state: string;
  account_name: string | null;
  bank_name: string | null;
  account_last_four: string;
};
type Withdrawal = {
  reference: string;
  state: string;
  bank_amount_minor: number;
  withdrawal_fee_minor: number | null;
  wallet_debit_minor: number | null;
  confirmation_required: boolean;
  quote_version: string | null;
  quote_expires_at: string;
  message: string | null;
};
type Wallet = {
  available_minor: number;
  refund_pending_minor: number;
  reconciliation_hold_minor: number;
  credited_minor: number;
  reserved_or_withdrawn_minor: number;
  bank: Bank | null;
  withdrawals: Withdrawal[];
};
type Command = { path: string; body: object };
const path = '/api/v1/buyer-wallet';
const money = (v: number) =>
  new Intl.NumberFormat('en-NG', { style: 'currency', currency: 'NGN' }).format(v / 100);

function Quote({
  row,
  remaining,
  refresh,
}: {
  row: Withdrawal;
  remaining: number;
  refresh: () => Promise<unknown>;
}) {
  const [ack, setAck] = useState(false);
  const [command, setCommand] = useState<Command | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  async function confirm() {
    const next = command ?? {
      path: `${path}/withdrawals/${row.reference}/confirm`,
      body: {
        client_id: crypto.randomUUID(),
        quote_version: row.quote_version,
        acknowledged: true,
      },
    };
    setCommand(next);
    setBusy(true);
    setMessage('');
    try {
      await api.post(next.path, next.body);
      setCommand(null);
      await refresh();
    } catch {
      setMessage(
        'Confirmation could not be established. Retry this same confirmation or refresh to check its status.'
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className={styles.notice}>
      <p>
        Bank receives <strong>{money(row.bank_amount_minor)}</strong>
      </p>
      <p>Withdrawal fee, including applicable VAT: {money(row.withdrawal_fee_minor ?? 0)}</p>
      <p>Total wallet debit: {money(row.wallet_debit_minor ?? 0)}</p>
      <p>Available after this reserved withdrawal: {money(remaining)}</p>
      <p>Quote expires {new Date(row.quote_expires_at).toLocaleString()}.</p>
      <label>
        <input
          type="checkbox"
          checked={ack}
          disabled={busy || !!command}
          onChange={(e) => setAck(e.target.checked)}
        />{' '}
        I agree to this fee and wallet debit.
      </label>
      <button className={styles.button} disabled={!ack || busy} onClick={() => void confirm()}>
        {busy ? 'Confirming…' : command ? 'Retry confirmation' : 'Confirm withdrawal'}
      </button>
      {message && <p role="status">{message}</p>}
    </div>
  );
}

export default function BuyerWallet() {
  const { user, isInitializing } = useAuth();
  const [command, setCommand] = useState<Command | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [bankCode, setBankCode] = useState('');
  const [account, setAccount] = useState('');
  const [ack, setAck] = useState(false);
  const [amount, setAmount] = useState('');
  const wallet = useQuery({
    queryKey: ['buyer-wallet', user?.id],
    enabled: !!user,
    queryFn: async () => (await api.get<Wallet>(path)).data,
    refetchInterval: (q) =>
      q.state.data?.withdrawals.some((w) =>
        [
          'quoting',
          'quote_unknown',
          'quoted',
          'confirmed',
          'submitting',
          'unknown',
          'pending',
        ].includes(w.state)
      )
        ? pollingInterval(5000)(q)
        : false,
  });
  const bankList = useQuery({
    queryKey: ['buyer-wallet-banks', user?.id],
    enabled: !!user && wallet.isSuccess,
    queryFn: async () =>
      (await api.get<{ banks: { name: string; code: string }[] }>(`${path}/banks`)).data.banks,
    staleTime: 600000,
  });
  const data = wallet.data;
  async function submit(next: Command) {
    const current = command ?? next;
    setCommand(current);
    setBusy(true);
    setMessage('');
    try {
      await api.post(current.path, current.body);
      setCommand(null);
      setAccount('');
      setAck(false);
      await wallet.refetch();
    } catch (error) {
      if (axios.isAxiosError(error) && error.response && error.response.status < 500) {
        setMessage(
          typeof error.response.data?.detail === 'string'
            ? error.response.data.detail
            : 'Check your details and try again.'
        );
        setCommand(null);
      } else
        setMessage(
          'The result is uncertain. Retry the same request or refresh to check its status.'
        );
    } finally {
      setBusy(false);
    }
  }
  function resolve(e: FormEvent) {
    e.preventDefault();
    void submit({
      path: `${path}/banks/resolve`,
      body: { client_id: crypto.randomUUID(), bank_code: bankCode, account_number: account },
    });
  }
  function withdraw(e: FormEvent) {
    e.preventDefault();
    if (!/^\d+(\.\d{1,2})?$/.test(amount)) {
      setMessage('Enter an amount with at most two decimal places.');
      return;
    }
    const [whole, fraction = ''] = amount.split('.');
    const minor = Number(whole) * 100 + Number(fraction.padEnd(2, '0'));
    if (!Number.isSafeInteger(minor) || minor < 100000) {
      setMessage('The minimum bank withdrawal is ₦1,000, plus the quoted fee.');
      return;
    }
    void submit({
      path: `${path}/withdrawals`,
      body: { client_id: crypto.randomUUID(), bank_id: data?.bank?.id, amount_minor: minor },
    });
  }
  return (
    <CheckoutShell>
      <main className={styles.main}>
        <div className={styles.top}>
          <div>
            <span className={styles.eyebrow}>Your refunds. Your choice.</span>
            <h1>Buyer wallet</h1>
          </div>
          <Link href="/orders" className={styles.link}>
            Your orders
          </Link>
        </div>
        <p className={styles.notice}>
          Approved refunds go to your MartsPlaza buyer wallet, held by Payluk. A wallet credit is
          separate from a bank payment. Bank withdrawals start at ₦1,000 and require enough
          available funds for the quoted withdrawal fee.
        </p>
        {isInitializing ? (
          <NotificationListSkeleton />
        ) : !user ? (
          <Link href="/login" className={styles.link}>
            Sign in to view your wallet
          </Link>
        ) : (
          <>
            {wallet.isPending && <NotificationListSkeleton />}
            {wallet.isError && (
              <InlineAlert as="p" role="alert">
                Your wallet is currently unavailable. No withdrawal has been submitted from this
                page.
              </InlineAlert>
            )}
            {data && (
              <div className={styles.columns}>
                <section className={styles.stack}>
                  <div className={styles.card}>
                    <h2>Refund balance</h2>
                    <p>
                      Available to withdraw: <strong>{money(data.available_minor)}</strong>
                    </p>
                    <p>Refund amount still pending: {money(data.refund_pending_minor)}</p>
                    {data.reconciliation_hold_minor > 0 && (
                      <InlineAlert variant="warning">
                        {money(data.reconciliation_hold_minor)} is held while a changed provider
                        transfer is reconciled. This amount is excluded from your available balance.
                      </InlineAlert>
                    )}
                    <p className={styles.caption}>
                      Pending refunds cannot be withdrawn. Only confirmed provider credits appear in
                      your available balance.
                    </p>
                  </div>
                  <div className={styles.card}>
                    <h2>Withdrawal history</h2>
                    {data.withdrawals.length === 0 && <p>No withdrawals yet.</p>}
                    {data.withdrawals.map((row) => (
                      <div key={row.reference} className={styles.notice}>
                        <p>
                          {money(row.bank_amount_minor)} · {row.state.replaceAll('_', ' ')}
                        </p>
                        {row.message && <p>{row.message}</p>}
                        {row.confirmation_required && (
                          <Quote
                            key={row.quote_version}
                            row={row}
                            remaining={data.available_minor}
                            refresh={() => wallet.refetch()}
                          />
                        )}
                      </div>
                    ))}
                  </div>
                </section>
                <aside className={styles.stack}>
                  <section className={styles.card}>
                    <h2>Your bank account</h2>
                    {data.bank && (
                      <p>
                        {data.bank.account_name} · {data.bank.bank_name} · ending{' '}
                        {data.bank.account_last_four}
                      </p>
                    )}
                    {data.bank?.state === 'resolved' && (
                      <>
                        <label>
                          <input
                            type="checkbox"
                            checked={ack}
                            onChange={(e) => setAck(e.target.checked)}
                            disabled={busy || !!command}
                          />{' '}
                          I confirm this account belongs to me.
                        </label>
                        <button
                          className={styles.button}
                          disabled={!ack || busy || !!command}
                          onClick={() =>
                            void submit({
                              path: `${path}/banks/${data.bank?.id}/confirm`,
                              body: { acknowledged: true },
                            })
                          }
                        >
                          Confirm bank account
                        </button>
                      </>
                    )}
                    <form className={styles.form} onSubmit={resolve}>
                      <fieldset disabled={busy || !!command}>
                        <label>
                          Bank
                          <CustomSelect
                            label="Select your bank"
                            value={bankCode}
                            required
                            options={[
                              { value: '', label: 'Select your bank' },
                              ...(bankList.data?.map((b) => ({
                                value: b.code,
                                label: b.name,
                              })) || []),
                            ]}
                            onChange={(value) => setBankCode(value)}
                          />
                        </label>
                        <label>
                          Account number
                          <input
                            inputMode="numeric"
                            pattern="[0-9]{10}"
                            maxLength={10}
                            required
                            value={account}
                            onChange={(e) => setAccount(e.target.value)}
                            autoComplete="off"
                          />
                        </label>
                        <button
                          type="submit"
                          className={styles.button}
                          disabled={!bankList.isSuccess}
                        >
                          Verify account name
                        </button>
                      </fieldset>
                    </form>
                    {bankList.isError && (
                      <button className={styles.link} onClick={() => void bankList.refetch()}>
                        Reload bank list
                      </button>
                    )}
                  </section>
                  <section className={styles.card}>
                    <h2>Withdraw to your bank</h2>
                    <p className={styles.caption}>
                      Enter what you want your bank to receive. You will review the provider fee and
                      total wallet debit before confirming.
                    </p>
                    <form className={styles.form} onSubmit={withdraw}>
                      <fieldset disabled={busy || !!command || data.bank?.state !== 'confirmed'}>
                        <label>
                          Bank amount (₦)
                          <input
                            inputMode="decimal"
                            required
                            value={amount}
                            onChange={(e) => setAmount(e.target.value)}
                          />
                        </label>
                        <button type="submit" className={styles.button}>
                          Get withdrawal quote
                        </button>
                      </fieldset>
                    </form>
                  </section>
                </aside>
              </div>
            )}
            {message && (
              <p role="status" className={styles.notice}>
                {message}
              </p>
            )}
            {command && !busy && (
              <button className={styles.button} onClick={() => void submit(command)}>
                Retry the same request
              </button>
            )}
          </>
        )}
      </main>
    </CheckoutShell>
  );
}
