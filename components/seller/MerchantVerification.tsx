'use client';

import { InlineAlert } from '@/components/ui/inline-alert';
import React from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, ShieldCheck, CheckCircle2 } from 'lucide-react';
import api from '@/config/axiosConfig';
import { useAuth } from '@/hooks/useAuth';
import styles from './MerchantDashboard.module.css';
import MerchantBankSetup, { type BankSetupStatus } from './MerchantBankSetup';

interface EligibilityData extends BankSetupStatus {
  store_name: string;
  status: string;
  withdrawals_enabled: boolean;
  verification_available: boolean;
  message: string;
}

export default function MerchantVerification() {
  const { user, isInitializing } = useAuth();

  const eligibilityQuery = useQuery({
    queryKey: ['payout-eligibility', user?.id],
    enabled: user?.role === 'MERCHANT' && !isInitializing,
    queryFn: async () =>
      (await api.get<EligibilityData>('/api/v1/commerce/payouts/eligibility')).data,
    retry: false,
  });

  if (isInitializing) {
    return (
      <div className={styles.container}>
        <p className="text-sm text-[var(--muted)]">Checking verification status…</p>
      </div>
    );
  }

  if (!user || user.role !== 'MERCHANT') {
    return (
      <div className={styles.container}>
        <div className={styles.card}>
          <h2 className="text-xl font-bold mb-2">Merchant access required</h2>
          <p className="text-sm text-[var(--muted)] mb-4">
            Sign in with your merchant account to review store verification.
          </p>
          <Link href="/login" className={styles.primaryBtn}>
            Sign in
          </Link>
        </div>
      </div>
    );
  }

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
          <span className={styles.eyebrow}>A little trust goes a long way</span>
          <h1 className={styles.dashboardTitle}>Bank account & verification</h1>
          <p className={styles.subheading}>
            Confirm where payouts go. Business verification comes later.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-[1fr_320px] gap-6 mt-6">
        <div className="space-y-6">
          <section className={styles.card}>
            <div className="flex items-center justify-between gap-4 mb-4">
              <div>
                <span className={styles.eyebrow}>Payout readiness</span>
                <h2 className="text-lg font-bold text-[var(--ink)]">Payout verification status</h2>
              </div>
              <span className={styles.pill}>
                {eligibilityQuery.data?.withdrawals_enabled
                  ? 'Bank confirmed'
                  : eligibilityQuery.data?.status === 'review_required'
                    ? 'Review needed'
                    : eligibilityQuery.data?.bank_setup_available
                      ? 'Setup pending'
                      : 'Unavailable'}
              </span>
            </div>

            {eligibilityQuery.isPending ? (
              <p role="status">Checking payout verification…</p>
            ) : eligibilityQuery.isError ? (
              <InlineAlert as="div" role="alert">
                <p>Unable to check payout verification.</p>
                <button
                  type="button"
                  className={styles.storefrontLink}
                  onClick={() => void eligibilityQuery.refetch()}
                >
                  Try again
                </button>
              </InlineAlert>
            ) : (
              <p role="status">{eligibilityQuery.data?.message}</p>
            )}
            <p className="text-xs text-[var(--muted)] leading-relaxed mb-6">
              For launch, resolve your bank account name and confirm that you are authorised to use
              the account. Payluk does not require additional identity documents. Available funds,
              quoted fees and account security checks still apply to withdrawals.
            </p>

            <div className="space-y-4">
              {/* Task 1: Bank Account */}
              <div className="p-4 rounded-xl border border-[var(--line)] bg-[var(--surface)] flex items-start gap-4">
                <div className="w-10 h-10 rounded-xl bg-[var(--peach)] text-[var(--orange)] flex items-center justify-center flex-shrink-0">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-bold text-[var(--ink)]">Payout bank account</h3>
                    <span className={styles.pill}>
                      {eligibilityQuery.data?.bank &&
                      (!eligibilityQuery.data.bank.current || eligibilityQuery.data.bank.expired)
                        ? 'Fresh check needed'
                        : eligibilityQuery.data?.bank?.state === 'confirmed'
                          ? 'Details confirmed'
                          : eligibilityQuery.data?.bank_setup_available
                            ? 'Setup available'
                            : 'Not available'}
                    </span>
                  </div>
                  {eligibilityQuery.data &&
                  (eligibilityQuery.data.bank_setup_available ||
                    eligibilityQuery.data.profile_enrollment_available) ? (
                    <MerchantBankSetup
                      key={user.id}
                      principal={user.id}
                      data={eligibilityQuery.data}
                      refresh={() => eligibilityQuery.refetch()}
                    />
                  ) : (
                    <p className="text-xs text-[var(--muted)] mt-1">
                      Bank account setup is not available yet. No account details are collected
                      here.
                    </p>
                  )}
                </div>
              </div>

              {/* Business verification: later scope */}
              <div className="p-4 rounded-xl border border-[var(--line)] bg-[var(--surface)] flex items-start gap-4">
                <div className="w-10 h-10 rounded-xl bg-[var(--peach)] text-[var(--orange)] flex items-center justify-center flex-shrink-0">
                  <CheckCircle2 className="w-5 h-5" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-bold text-[var(--ink)]">Business verification</h3>
                    <span className={styles.pill}>Coming later</span>
                  </div>
                  <p className="text-xs text-[var(--muted)] mt-1">
                    Business/CAC verification is planned after launch and is not required for
                    initial withdrawals. Bank confirmation does not grant a verified-business badge.
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-6 pt-6 border-t border-[var(--line)] flex items-center justify-between gap-4">
              <Link href="/seller/payouts" className={styles.storefrontLink}>
                View payouts & proceeds →
              </Link>
            </div>
          </section>
        </div>

        <aside className="space-y-6">
          <section className={styles.card}>
            <h3 className="text-sm font-bold text-[var(--ink)] mb-2">Keep building your store</h3>
            <p className="text-xs text-[var(--muted)] leading-relaxed">
              You can set up your store and manage your catalog while payout verification is
              incomplete.
            </p>
            <p className="text-xs text-[var(--muted)] leading-relaxed mt-2">
              Payment, proceeds release and bank payout each have separate eligibility checks. A
              store badge does not enable withdrawals.
            </p>
            <Link
              href="/inventory"
              className="text-xs font-bold text-[var(--orange)] hover:underline mt-3 block"
            >
              Manage inventory →
            </Link>
          </section>

          <section className={styles.card}>
            <h3 className="text-sm font-bold text-[var(--ink)] mb-2">Compliance & Privacy</h3>
            <p className="text-xs text-[var(--muted)] leading-relaxed">
              Do not send identity documents or bank details through conversations. No BVN, NIN or
              identity documents are collected in this launch flow. MartsPlaza may request
              additional checks through a secure process when account concerns require review.
            </p>
          </section>
        </aside>
      </div>
    </div>
  );
}
