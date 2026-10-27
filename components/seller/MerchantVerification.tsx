'use client';

import React from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, ShieldCheck, CheckCircle2, Clock, AlertCircle } from 'lucide-react';
import api from '@/config/axiosConfig';
import { useAuth } from '@/hooks/useAuth';
import styles from './MerchantDashboard.module.css';

interface StoreData {
  id: string;
  store_name: string;
  verification_state: 'unverified' | 'pending' | 'verified';
  location: string;
}

export default function MerchantVerification() {
  const { user, isInitializing } = useAuth();

  const storeQuery = useQuery({
    queryKey: ['store', user?.id],
    enabled: Boolean(user) && !isInitializing,
    queryFn: async () => (await api.get<StoreData>('/api/v1/store/store')).data,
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

  const store = storeQuery.data;
  const status = store?.verification_state || 'unverified';
  const isVerified = status === 'verified';
  const isPending = status === 'pending';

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
            Set up where your payouts go and verify who is behind your store.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-[1fr_320px] gap-6 mt-6">
        <div className="space-y-6">
          <section className={styles.card}>
            <div className="flex items-center justify-between gap-4 mb-4">
              <div>
                <span className={styles.eyebrow}>Payout readiness</span>
                <h2 className="text-lg font-bold text-[var(--ink)]">
                  {isVerified
                    ? 'Your store is verified for payouts'
                    : isPending
                      ? 'Your verification is under review'
                      : 'Let’s get your store payout-ready'}
                </h2>
              </div>
              <span
                className={`${styles.pill} ${
                  isVerified ? styles.pillGreen : isPending ? styles.pillOrange : ''
                }`}
              >
                {isVerified ? 'Verified' : isPending ? 'Pending review' : 'Unverified'}
              </span>
            </div>

            <p className="text-xs text-[var(--muted)] leading-relaxed mb-6">
              Bank account validation and identity checks protect your earnings and maintain trust
              across the MartsPlaza marketplace. Both checks must be completed before funds can be
              transferred to your Nigerian bank account.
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
                    <span
                      className={`${styles.pill} ${
                        isVerified ? styles.pillGreen : isPending ? styles.pillOrange : ''
                      }`}
                    >
                      {isVerified ? 'Verified' : isPending ? 'In review' : 'Pending'}
                    </span>
                  </div>
                  <p className="text-xs text-[var(--muted)] mt-1">
                    {isVerified
                      ? 'Your settlement bank account is active and verified for automated payouts.'
                      : isPending
                        ? 'Your bank account details are currently undergoing verification.'
                        : 'Connect your corporate or merchant business account to receive proceeds.'}
                  </p>
                </div>
              </div>

              {/* Task 2: KYC & Business Identity */}
              <div className="p-4 rounded-xl border border-[var(--line)] bg-[var(--surface)] flex items-start gap-4">
                <div className="w-10 h-10 rounded-xl bg-[var(--peach)] text-[var(--orange)] flex items-center justify-center flex-shrink-0">
                  <CheckCircle2 className="w-5 h-5" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-bold text-[var(--ink)]">Identity & business</h3>
                    <span
                      className={`${styles.pill} ${
                        isVerified ? styles.pillGreen : isPending ? styles.pillOrange : ''
                      }`}
                    >
                      {isVerified ? 'Approved' : isPending ? 'In review' : 'Pending'}
                    </span>
                  </div>
                  <p className="text-xs text-[var(--muted)] mt-1">
                    {isVerified
                      ? 'Merchant legal identity and representative verification is complete.'
                      : isPending
                        ? 'Merchant legal registration and identification documents are being checked.'
                        : 'Submit your business registration (CAC) or government identity documents.'}
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-6 pt-6 border-t border-[var(--line)] flex items-center justify-between gap-4">
              <Link href="/seller/payouts" className={styles.storefrontLink}>
                View payouts & proceeds →
              </Link>
              {isVerified && (
                <Link href="/seller/payouts" className={styles.primaryBtn}>
                  Request a payout
                </Link>
              )}
            </div>
          </section>
        </div>

        <aside className="space-y-6">
          <section className={styles.card}>
            <h3 className="text-sm font-bold text-[var(--ink)] mb-2">Selling while pending</h3>
            <p className="text-xs text-[var(--muted)] leading-relaxed">
              Store setup, product catalog listing, and order preparations can continue normally
              while verification checks are underway.
            </p>
            <p className="text-xs text-[var(--muted)] leading-relaxed mt-2">
              Proceeds will safely accumulate in your double-entry ledger until verification is
              fully finalized.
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
              All identity information is processed according to NDPR regulations and strict
              financial data compliance guidelines.
            </p>
          </section>
        </aside>
      </div>
    </div>
  );
}
