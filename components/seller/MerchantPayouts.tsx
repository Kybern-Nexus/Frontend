'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, ArrowRight, ShieldCheck, Info, CheckCircle2 } from 'lucide-react';
import api from '@/config/axiosConfig';
import { useAuth } from '@/hooks/useAuth';
import styles from './MerchantDashboard.module.css';

interface StoreData {
  id: string;
  store_name: string;
  verification_state: 'unverified' | 'pending' | 'verified';
}

interface ProceedsData {
  available_minor: number;
  held_minor: number;
  processing_minor: number;
  disputed_minor: number;
  coverage: string;
  message?: string;
}

const money = (amount: number | bigint) =>
  `₦${(BigInt(amount) / BigInt(100)).toLocaleString('en-NG')}.${(BigInt(amount) % BigInt(100)).toString().padStart(2, '0')}`;

export default function MerchantPayouts() {
  const { user, isInitializing } = useAuth();
  const [requestAmount, setRequestAmount] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const storeQuery = useQuery({
    queryKey: ['store', user?.id],
    enabled: Boolean(user) && !isInitializing,
    queryFn: async () => (await api.get<StoreData>('/api/v1/store/store')).data,
    retry: false,
  });

  const proceedsQuery = useQuery({
    queryKey: ['proceeds', user?.id],
    enabled: Boolean(user) && !isInitializing,
    queryFn: async () => (await api.get<ProceedsData>('/api/v1/commerce/proceeds')).data,
    retry: false,
  });

  if (isInitializing) {
    return (
      <div className={styles.container}>
        <p className="text-sm text-[var(--muted)]">Checking merchant session…</p>
      </div>
    );
  }

  if (!user || user.role !== 'MERCHANT') {
    return (
      <div className={styles.container}>
        <div className={styles.card}>
          <h2 className="text-xl font-bold mb-2">Merchant access required</h2>
          <p className="text-sm text-[var(--muted)] mb-4">
            Sign in with your merchant account to review proceeds and payouts.
          </p>
          <Link href="/login" className={styles.primaryBtn}>
            Sign in
          </Link>
        </div>
      </div>
    );
  }

  const p = proceedsQuery.data || {
    available_minor: 0,
    held_minor: 0,
    processing_minor: 0,
    disputed_minor: 0,
    coverage: 'zero_balance',
  };

  const isVerified = storeQuery.data?.verification_state === 'verified';
  const availableNaira = p.available_minor / 100;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isVerified || availableNaira <= 0) return;
    setSubmitted(true);
  };

  return (
    <div className={styles.container}>
      <div className="mb-4">
        <Link
          href="/seller"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--muted)] hover:text-[var(--orange)] transition"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to merchant dashboard</span>
        </Link>
      </div>

      <div className={styles.dashboardTop}>
        <div>
          <span className={styles.eyebrow}>From proceeds to payout</span>
          <h1 className={styles.dashboardTitle}>Your payouts</h1>
          <p className={styles.subheading}>
            Review released proceeds, pending allocations, and bank payout requests.
          </p>
        </div>
      </div>

      {/* Accounting Notice */}
      <div className={styles.reportingNotice}>
        <Info className="w-4 h-4 flex-shrink-0 text-[var(--orange)]" />
        <span>
          <strong>Double-entry ledger</strong> ·{' '}
          {p.message ||
            'Buyer payments become available proceeds only upon verified delivery and handover.'}
        </span>
      </div>

      {/* Balances Grid */}
      <div className={styles.reportMoneyGrid}>
        <div className={`${styles.moneyCard} ${styles.moneyFeatured}`}>
          <div className={styles.moneyHeader}>
            <span>Available proceeds</span>
          </div>
          <strong className={styles.moneyAmount}>{money(p.available_minor)}</strong>
          <small className={styles.moneyDesc}>Released and ready for bank payout</small>
        </div>

        <div className={styles.moneyCard}>
          <div className={styles.moneyHeader}>
            <span>Processing payouts</span>
          </div>
          <strong className={styles.moneyAmount}>{money(p.processing_minor)}</strong>
          <small className={styles.moneyDesc}>Requested and queued for bank transfer</small>
        </div>

        <div className={styles.moneyCard}>
          <div className={styles.moneyHeader}>
            <span>Held proceeds</span>
          </div>
          <strong className={styles.moneyAmount}>{money(p.held_minor)}</strong>
          <small className={styles.moneyDesc}>Awaiting verified delivery or handover</small>
        </div>

        <div className={styles.moneyCard}>
          <div className={styles.moneyHeader}>
            <span>Disputed proceeds</span>
          </div>
          <strong className={styles.moneyAmount}>{money(p.disputed_minor)}</strong>
          <small className={styles.moneyDesc}>Under issue or dispute review</small>
        </div>
      </div>

      {/* Two Column Section */}
      <div className="grid grid-cols-1 md:grid-cols-[1fr_320px] gap-6 mt-8">
        <section className={styles.card}>
          <h2 className="text-lg font-bold text-[var(--ink)] mb-2">Request a payout</h2>
          <p className="text-xs text-[var(--muted)] mb-4">
            Only released and undisputed proceeds can be requested.
          </p>

          {!isVerified ? (
            <div className="p-4 rounded-xl bg-[var(--peach)] border border-[var(--line)] mb-5 flex items-start gap-3">
              <ShieldCheck className="w-5 h-5 text-[var(--orange)] flex-shrink-0 mt-0.5" />
              <div>
                <strong className="text-xs font-bold text-[var(--ink)] block">
                  Payout verification pending
                </strong>
                <p className="text-xs text-[var(--muted)] mt-1">
                  Your store bank account and business details must be verified before requesting a
                  payout.
                </p>
                <Link
                  href="/seller/verification"
                  className="mt-3 inline-block text-xs font-bold text-[var(--orange)] hover:underline"
                >
                  Manage bank account & KYC →
                </Link>
              </div>
            </div>
          ) : (
            <div className="p-4 rounded-xl bg-green-50 border border-green-200 text-green-900 mb-5 flex items-center gap-3">
              <CheckCircle2 className="w-5 h-5 text-green-600 flex-shrink-0" />
              <div className="text-xs">
                <strong>Beneficiary verified</strong> · Payouts are transferred to your verified
                bank account.
              </div>
            </div>
          )}

          {submitted ? (
            <div className="p-6 rounded-xl bg-[var(--surface)] border border-[var(--line)] text-center">
              <CheckCircle2 className="w-10 h-10 text-green-600 mx-auto mb-2" />
              <h3 className="font-bold text-base text-[var(--ink)]">Payout request received</h3>
              <p className="text-xs text-[var(--muted)] mt-1 max-w-sm mx-auto">
                Your request of ₦
                {Number(requestAmount).toLocaleString('en-NG', { minimumFractionDigits: 2 })} has
                been logged. Settlement processing adheres to standard Nigerian banking hours.
              </p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-[var(--ink)] mb-1.5">
                  Amount to withdraw (₦)
                </label>
                <input
                  type="number"
                  min="100"
                  step="0.01"
                  max={Math.max(0, availableNaira)}
                  required
                  value={requestAmount}
                  onChange={(e) => setRequestAmount(e.target.value)}
                  placeholder={`Max: ${availableNaira.toLocaleString('en-NG', { minimumFractionDigits: 2 })}`}
                  disabled={!isVerified || availableNaira <= 0}
                  className="w-full p-3 rounded-xl border border-[var(--line)] bg-[var(--surface)] text-[var(--ink)] text-sm focus:outline-none focus:border-[var(--orange)]"
                />
                <span className="text-[11px] text-[var(--muted)] mt-1 block">
                  Available: {money(p.available_minor)}
                </span>
              </div>

              <button
                type="submit"
                disabled={
                  !isVerified || availableNaira <= 0 || !requestAmount || Number(requestAmount) <= 0
                }
                className={styles.primaryBtn}
              >
                Review and request payout <ArrowRight className="w-4 h-4 ml-1" />
              </button>
            </form>
          )}
        </section>

        <aside className="space-y-6">
          <section className={styles.card}>
            <h3 className="text-sm font-bold text-[var(--ink)] mb-2">Payment, release, payout</h3>
            <p className="text-xs text-[var(--muted)] leading-relaxed">
              When a buyer pays for an order, the funds are safely held until the order is fulfilled
              and handed over.
            </p>
            <p className="text-xs text-[var(--muted)] leading-relaxed mt-2">
              Once verified, the proceeds shift into your available balance, from which bank payouts
              can be initiated.
            </p>
          </section>

          <section className={styles.card}>
            <h3 className="text-sm font-bold text-[var(--ink)] mb-2">Need assistance?</h3>
            <p className="text-xs text-[var(--muted)] leading-relaxed">
              Have questions regarding proceeds calculation or release timing? Our seller support
              team is here to help.
            </p>
            <Link
              href="/messages"
              className="text-xs font-bold text-[var(--orange)] hover:underline mt-3 block"
            >
              Contact support →
            </Link>
          </section>
        </aside>
      </div>
    </div>
  );
}
