'use client';

import { Select } from '@/components/ui/select';

import { FormEvent, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import axios from 'axios';
import api from '@/config/axiosConfig';
import styles from './MerchantDashboard.module.css';

export type BankSetupStatus = {
  profile_ready?: boolean;
  profile_phone_required?: boolean;
  profile_enrollment_available?: boolean;
  bank_setup_available?: boolean;
  bank?: {
    id: string;
    state: string;
    current: boolean;
    expired: boolean;
    owner_type: string;
    account_name: string | null;
    account_last_four: string;
    bank_name: string;
  } | null;
};
type Command = { path: string; body: object };
const root = '/api/v1/commerce/payouts/setup';
const inputClass =
  'mt-1 block w-full rounded-xl border border-[var(--line)] bg-[var(--surface)] px-3 py-2 text-sm text-[var(--ink)]';

export default function MerchantBankSetup({
  data,
  refresh,
  principal,
}: {
  data: BankSetupStatus;
  refresh: () => Promise<unknown>;
  principal: string;
}) {
  const [profileConsent, setProfileConsent] = useState(false);
  const [profilePhone, setProfilePhone] = useState('');
  const [sharingConsent, setSharingConsent] = useState(false);
  const [ownership, setOwnership] = useState(false);
  const [code, setCode] = useState('');
  const [number, setNumber] = useState('');
  const [ownerType, setOwnerType] = useState('individual');
  const [command, setCommand] = useState<Command | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [showChangeForm, setShowChangeForm] = useState(false);
  const banks = useQuery({
    queryKey: ['seller-bank-directory', principal],
    enabled: !!data.bank_setup_available,
    retry: (failureCount, error) =>
      axios.isAxiosError(error) && error.response?.status === 429 && failureCount < 2,
    retryDelay: 6500,
    staleTime: 600000,
    queryFn: async () =>
      (await api.get<{ banks: { code: string; name: string }[] }>(`${root}/banks`)).data.banks,
  });

  async function submit(next: Command) {
    const current = command ?? next;
    setCommand(current);
    setBusy(true);
    setMessage('');
    try {
      const response = await api.post(current.path, current.body);
      setCommand(null);
      setNumber('');
      setSharingConsent(false);
      setOwnership(false);
      setShowChangeForm(false);
      if (current.path.endsWith('/profile') && response.data.state !== 'verified') {
        setMessage(
          response.data.state === 'profile_required'
            ? 'Your payment profile needs your name, verified email and a valid Nigerian phone number.'
            : 'Your payment profile needs another check. Bank setup is not ready yet.'
        );
      }
      await refresh();
    } catch (error) {
      if (
        axios.isAxiosError(error) &&
        error.response &&
        error.response.status < 500 &&
        error.response.status !== 429
      ) {
        setCommand(null);
        setMessage(
          typeof error.response.data?.detail === 'string'
            ? error.response.data.detail
            : 'Review your details and try again.'
        );
      } else
        setMessage(
          'The check could not be confirmed. Retry the same request or reload its status.'
        );
    } finally {
      setBusy(false);
    }
  }
  function resolve(e: FormEvent) {
    e.preventDefault();
    void submit({
      path: `${root}/resolve`,
      body: {
        client_id: crypto.randomUUID(),
        bank_code: code,
        account_number: number,
        owner_type: ownerType,
        sharing_acknowledged: sharingConsent,
        notice_version: 'martsplaza-seller-payluk-bank-v1',
      },
    });
  }
  const bank = data.bank;
  return (
    <div className="space-y-4 mt-4">
      {!data.profile_ready ? (
        <>
          <p className="text-xs text-[var(--muted)]">
            Your payment profile must be ready before you add payout bank details.
          </p>
          {data.profile_enrollment_available && (
            <>
              <p className="text-xs text-[var(--muted)]">
                With your permission, MartsPlaza sends your name, email and phone number to Payluk
                to set up your payment profile. Profile and consent history are retained for payment
                support and account security. This does not verify your identity or business.
                Resolve and confirm your payout bank account next.
              </p>
              <label className="flex items-start gap-2 text-xs">
                <input
                  type="checkbox"
                  checked={profileConsent}
                  disabled={busy || !!command}
                  onChange={(e) => setProfileConsent(e.target.checked)}
                />
                <span>I agree to this payment-profile sharing.</span>
              </label>
              {data.profile_phone_required && (
                <label className="block text-xs">
                  Your Nigerian phone number
                  <input
                    className={inputClass}
                    inputMode="tel"
                    autoComplete="tel"
                    value={profilePhone}
                    disabled={busy || !!command}
                    onChange={(e) => setProfilePhone(e.target.value)}
                  />
                </label>
              )}
              <button
                className={`${styles.primaryBtn} disabled:opacity-50`}
                disabled={
                  !profileConsent ||
                  busy ||
                  !!command ||
                  (data.profile_phone_required && !/^\+?[0-9]{10,14}$/.test(profilePhone.trim()))
                }
                onClick={() =>
                  void submit({
                    path: `${root}/profile`,
                    body: {
                      client_id: crypto.randomUUID(),
                      acknowledged: true,
                      notice_version: 'martsplaza-seller-payluk-profile-v1',
                      ...(profilePhone.trim() ? { phone: profilePhone.trim() } : {}),
                    },
                  })
                }
              >
                Set up payment profile
              </button>
            </>
          )}
        </>
      ) : (
        <>
          {bank && (
            <div className="rounded-xl border border-[var(--line)] p-3 space-y-2 text-sm">
              <p className="font-bold">
                {bank.bank_name} · ending {bank.account_last_four}
              </p>
              {bank.account_name && <p>{bank.account_name}</p>}
              <p className="text-xs text-[var(--muted)]">
                {!bank.current || bank.expired
                  ? 'A fresh account check is needed.'
                  : bank.state === 'confirmed'
                    ? 'Bank account resolved and confirmed. Withdrawal fees, available proceeds and account review checks still apply.'
                    : bank.state === 'resolved'
                      ? 'Account name resolved. Review these details before confirming.'
                      : bank.state === 'review'
                        ? 'These details need another check. Start a fresh account check below.'
                        : 'The account-name check has not completed.'}
              </p>
              {bank.state === 'resolved' && bank.current && !bank.expired && (
                <>
                  <label className="flex items-start gap-2 text-xs">
                    <input
                      type="checkbox"
                      checked={ownership}
                      disabled={busy || !!command}
                      onChange={(e) => setOwnership(e.target.checked)}
                    />
                    <span>
                      I confirm these payout details and that I am authorised to use this individual
                      or business account. If the resolved name is not yours or your business’s, do
                      not confirm; check the details or contact support.
                    </span>
                  </label>
                  <button
                    className={`${styles.primaryBtn} disabled:opacity-50`}
                    disabled={!ownership || busy || !!command}
                    onClick={() =>
                      void submit({
                        path: `${root}/${bank.id}/confirm`,
                        body: { acknowledged: true },
                      })
                    }
                  >
                    Confirm account details
                  </button>
                </>
              )}
            </div>
          )}
          {bank?.state === 'confirmed' && bank.current && !bank.expired && !showChangeForm ? (
            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <p className="text-xs text-[var(--muted)]">
                No further bank action is required right now.
              </p>
              <button
                type="button"
                className={styles.btnSecondarySmall}
                onClick={() => setShowChangeForm(true)}
              >
                Change payout bank account
              </button>
            </div>
          ) : (
            <form onSubmit={resolve} className="space-y-3">
              {bank?.state === 'confirmed' && bank.current && !bank.expired && (
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[var(--muted)]">
                    Replacing your confirmed payout bank account
                  </span>
                  <button
                    type="button"
                    className="text-xs font-semibold text-[var(--orange)] hover:underline"
                    onClick={() => setShowChangeForm(false)}
                  >
                    Cancel
                  </button>
                </div>
              )}
              <fieldset
                disabled={busy || !!command || !data.bank_setup_available}
                className="space-y-3"
              >
                <legend className="text-xs font-bold">
                  {bank ? 'Check a new payout account' : 'Resolve your account name'}
                </legend>
                <label className="block text-xs">
                  Account type
                  <Select
                    className={inputClass}
                    value={ownerType}
                    onChange={(e) => setOwnerType(e.target.value)}
                  >
                    <option value="individual">Individual</option>
                    <option value="business">Registered business</option>
                  </Select>
                </label>
                <label className="block text-xs">
                  Bank
                  <Select
                    className={inputClass}
                    value={code}
                    required
                    onChange={(e) => setCode(e.target.value)}
                  >
                    <option value="">Choose your bank</option>
                    {banks.data?.map((b) => (
                      <option key={b.code} value={b.code}>
                        {b.name}
                      </option>
                    ))}
                  </Select>
                </label>
                <label className="block text-xs">
                  Account number
                  <input
                    className={inputClass}
                    inputMode="numeric"
                    autoComplete="off"
                    pattern="[0-9]{10}"
                    maxLength={10}
                    value={number}
                    required
                    onChange={(e) => setNumber(e.target.value)}
                  />
                </label>
                <p className="text-xs text-[var(--muted)]">
                  We send this bank code and account number to Payluk to resolve the account name.
                  Details are encrypted in storage; summaries show only the last four digits. Setup
                  history is retained for account security and payment support.
                </p>
                <label className="flex items-start gap-2 text-xs">
                  <input
                    type="checkbox"
                    checked={sharingConsent}
                    required
                    onChange={(e) => setSharingConsent(e.target.checked)}
                  />
                  <span>I agree to this bank-details check.</span>
                </label>
                <button
                  className={`${styles.primaryBtn} disabled:opacity-50`}
                  type="submit"
                  disabled={!banks.isSuccess || !sharingConsent}
                >
                  {busy ? 'Checking…' : 'Resolve account name'}
                </button>
              </fieldset>
            </form>
          )}
          {banks.isError && (
            <button
              className={styles.storefrontLink}
              disabled={busy}
              onClick={() => void banks.refetch()}
            >
              Reload bank list
            </button>
          )}
          <p className="text-xs text-[var(--muted)]">
            Changing bank details requires a recent sign-in, a new account-name check and fresh
            confirmation. It does not change an existing payout’s destination.
          </p>
        </>
      )}
      {message && (
        <p className="text-xs text-[var(--muted)]" role="status">
          {message}
        </p>
      )}
      {command && !busy && (
        <div className="flex flex-wrap gap-3">
          <button className={styles.primaryBtn} onClick={() => void submit(command)}>
            Retry the same request
          </button>
          <button
            className={styles.storefrontLink}
            onClick={() => {
              setCommand(null);
              setNumber('');
              setOwnership(false);
              setSharingConsent(false);
            }}
          >
            Start again
          </button>
        </div>
      )}
      <p className="text-xs text-[var(--muted)]">
        Identity documents and CAC verification are not required for launch withdrawals. Bank
        confirmation does not verify your identity or business. Account and financial review holds
        can still pause withdrawals.
      </p>
    </div>
  );
}
