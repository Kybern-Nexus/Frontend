'use client';

import Modal from '@/components/modal/modal';
import { InlineAlert } from '@/components/ui/inline-alert';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import Script from 'next/script';
import { Loader2 } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { useIsFetching, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import axios from 'axios';
import api from '@/config/axiosConfig';
import styles from './checkout.module.css';

type Checkout = {
  state: string;
  message: string;
  session?: string;
  public_key?: string;
  widget_url?: string;
};
type Widget = (options: {
  session: string;
  brand: string;
  publicKey: string;
  callback: () => void;
  onClose: () => void;
}) => void;

function message(error: unknown) {
  return axios.isAxiosError(error) && typeof error.response?.data?.detail === 'string'
    ? error.response.data.detail
    : 'The payment service is unavailable. Check the order before retrying.';
}

export default function PaylukCheckout({
  orderId,
  status,
  expiresAt,
  defaultPhone,
}: {
  orderId?: string;
  status?: string;
  expiresAt?: string;
  defaultPhone?: string;
}) {
  const cache = useQueryClient();
  const { user, isInitializing } = useAuth();
  const [clock, setClock] = useState(() => Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setClock(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);
  const [consent] = useState(true);
  const [phone, setPhone] = useState(defaultPhone ?? '');
  const [showPhoneModal, setShowPhoneModal] = useState(false);
  const [modalPhone, setModalPhone] = useState(defaultPhone ?? '');
  const [modalError, setModalError] = useState('');
  const [savingPhone, setSavingPhone] = useState(false);
  const [pendingAction, setPendingAction] = useState<'enroll' | 'pay' | null>(null);
  const [clientId] = useState(() => crypto.randomUUID());
  const [widgetReady, setWidgetReady] = useState(false);
  const [widgetError, setWidgetError] = useState('');
  const [showDetails, setShowDetails] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [preparing, setPreparing] = useState(false);
  const autoLaunchedRef = useRef(false);
  const cancelledRef = useRef(false);
  const isFetchingOrder = useIsFetching({ queryKey: ['checkout-order'] }) > 0;
  useEffect(() => {
    cancelledRef.current = false;
    return () => {
      cancelledRef.current = true;
    };
  }, []);
  const userProfile = useQuery({
    queryKey: ['user-profile', user?.id],
    retry: false,
    enabled: Boolean(user) && !isInitializing,
    queryFn: async () => (await api.get<{ phone?: string | null }>('/api/v1/user/me')).data,
  });
  const profile = useQuery({
    queryKey: ['payluk-profile', user?.id],
    retry: false,
    enabled: Boolean(user) && !isInitializing,
    queryFn: async () =>
      (
        await api.get<{
          enabled: boolean;
          state?: string;
          phone_required?: boolean;
          environment?: 'test' | 'live';
        }>('/api/v1/commerce/payluk/profile')
      ).data,
  });
  const enroll = useMutation({
    mutationFn: async (overridePhone?: string) =>
      (
        await api.post(
          '/api/v1/commerce/payluk/profile',
          {
            acknowledged: consent,
            notice_version: 'martsplaza-payluk-v1',
            ...((overridePhone ?? phone) ? { phone: (overridePhone ?? phone).trim() } : {}),
          },
          { timeout: 30000 }
        )
      ).data as { state: string },
    onSuccess: async (res) => {
      await cache.invalidateQueries({ queryKey: ['payluk-profile'] });
      if (
        res.state === 'verified' &&
        orderId &&
        ['unpaid', 'payment_pending'].includes(status ?? '')
      ) {
        void startCheckout(true);
      }
    },
    onError: (err) => {
      if (/phone/i.test(message(err))) {
        setPendingAction('enroll');
        setShowPhoneModal(true);
      }
    },
  });
  const payment = useMutation({
    mutationFn: async () =>
      (
        await api.post<Checkout>(
          `/api/v1/commerce/payluk/orders/${orderId}/continue`,
          {
            client_id: clientId,
            acknowledged: consent,
          },
          { timeout: 30000 }
        )
      ).data,
  });
  const refreshInFlight = useRef<Promise<void> | null>(null);
  const refresh = useCallback(async () => {
    if (refreshInFlight.current) return refreshInFlight.current;
    const pending = (async () => {
      setRefreshing(true);
      try {
        if (orderId) {
          try {
            await api.post(`/api/v1/commerce/payluk/orders/${orderId}/sync`, {});
          } catch {
            // Read the local order even when provider synchronization is unavailable.
          }
        }
        await Promise.all([
          cache.refetchQueries({ queryKey: ['checkout-order', user?.id, orderId], exact: true }),
          cache.invalidateQueries({ queryKey: ['checkout-orders'] }),
        ]);
      } finally {
        setRefreshing(false);
      }
    })();
    refreshInFlight.current = pending;
    try {
      await pending;
    } finally {
      refreshInFlight.current = null;
    }
  }, [cache, orderId, user?.id]);

  useEffect(() => {
    if (!confirming || status === 'paid') return;
    let attempts = 0;
    const maxAttempts = 6;
    let stopped = false;
    let timer: ReturnType<typeof setTimeout>;
    const tick = async () => {
      if (stopped) return;
      if (document.visibilityState === 'visible' && navigator.onLine) {
        attempts += 1;
        try {
          await refresh();
        } catch {
          // Retain the order and allow the next bounded status check/manual retry.
        }
      }
      if (stopped) return;
      if (attempts >= maxAttempts) setConfirming(false);
      else timer = setTimeout(tick, 4000);
    };
    timer = setTimeout(tick, 4000);
    return () => {
      stopped = true;
      clearTimeout(timer);
    };
  }, [confirming, status, refresh]);
  function launch() {
    setWidgetError('');
    const widget = (window as Window & { EscrowCheckout?: Widget }).EscrowCheckout;
    const data = payment.data;
    if (
      !widget ||
      !data?.session ||
      !data.public_key?.startsWith(profile.data?.environment === 'live' ? 'pk_live_' : 'pk_test_')
    ) {
      setWidgetError('Checkout could not load. No payment is confirmed.');
      return;
    }
    try {
      widget({
        session: data.session,
        brand: 'MartsPlaza',
        publicKey: data.public_key,
        callback: () => {
          setConfirming(true);
          refresh();
        },
        onClose: refresh,
      });
    } catch (err) {
      setWidgetError(
        err instanceof Error ? err.message : 'Checkout could not open. No payment is confirmed.'
      );
    }
  }
  function hasPhone() {
    return Boolean(userProfile.data?.phone?.trim() || phone.trim());
  }
  function handleEnrollClick() {
    if (!hasPhone()) {
      setPendingAction('enroll');
      setModalError('');
      setModalPhone((prev) => prev || defaultPhone || '');
      setShowPhoneModal(true);
      return;
    }
    enroll.mutate(undefined);
  }
  async function savePhoneAndContinue(e: React.FormEvent) {
    e.preventDefault();
    const cleaned = modalPhone.trim();
    if (cleaned.length < 7) {
      setModalError('Enter a valid phone number.');
      return;
    }
    setSavingPhone(true);
    setModalError('');
    try {
      await api.patch('/api/v1/user/update', { phone: cleaned });
      setPhone(cleaned);
      await cache.invalidateQueries({ queryKey: ['user-profile'] });
      setShowPhoneModal(false);
      if (pendingAction === 'enroll') {
        enroll.mutate(cleaned);
      } else if (pendingAction === 'pay') {
        void startCheckout(true);
      }
      setPendingAction(null);
    } catch (err) {
      setModalError(message(err));
    } finally {
      setSavingPhone(false);
    }
  }
  async function startCheckout(skipPhoneCheck = false) {
    if (preparing) return;
    if (!skipPhoneCheck && !hasPhone()) {
      setPendingAction('pay');
      setModalError('');
      setShowPhoneModal(true);
      return;
    }
    setPreparing(true);
    setWidgetError('');
    autoLaunchedRef.current = false;
    try {
      for (let step = 0; step < 6; step += 1) {
        const res = await payment.mutateAsync();
        if (cancelledRef.current || res.state !== 'preparing') break;
        if (/busy with another/i.test(res.message)) break;
        const waitMs = /paced|shortly/i.test(res.message) ? 6200 : 400;
        await new Promise((resolve) => setTimeout(resolve, waitMs));
        if (cancelledRef.current) break;
      }
    } catch (err) {
      if (/phone/i.test(message(err))) {
        setPendingAction('pay');
        setShowPhoneModal(true);
      }
    } finally {
      if (!cancelledRef.current) setPreparing(false);
    }
  }
  const hasGlobalWidget =
    typeof window !== 'undefined' &&
    Boolean((window as Window & { EscrowCheckout?: Widget }).EscrowCheckout);
  useEffect(() => {
    if (
      payment.data?.state === 'ready' &&
      (widgetReady || hasGlobalWidget) &&
      !autoLaunchedRef.current &&
      consent
    ) {
      autoLaunchedRef.current = true;
      launch();
    }
  });
  if (!profile.data?.enabled) return null;
  if (orderId && !['unpaid', 'payment_pending'].includes(status ?? '')) return null;
  const expired = Boolean(expiresAt && new Date(expiresAt).getTime() <= clock);
  const stopped = ['unknown', 'review', 'submitting', 'rejected'].includes(
    payment.data?.state ?? ''
  );
  return (
    <section className={styles.check} aria-label="Payment">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-semibold">Complete payment</h3>
        {profile.data.environment === 'test' && <span className={styles.pill}>Test mode</span>}
      </div>
      {profile.data.state !== 'verified' ? (
        <>
          {profile.data.phone_required && (
            <div className="space-y-1.5">
              <p className="text-xs text-[var(--muted)]">
                A phone number is needed to complete payment. Confirm yours below or when prompted.
              </p>
              <label className={styles.caption}>
                Phone number{' '}
                <input
                  type="tel"
                  autoComplete="tel"
                  placeholder="e.g. 08030000000"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                />
              </label>
            </div>
          )}
          <button
            type="button"
            className={styles.button}
            disabled={!consent || enroll.isPending || preparing}
            onClick={handleEnrollClick}
          >
            {enroll.isPending || preparing
              ? 'Preparing payment…'
              : orderId
                ? 'Pay now'
                : 'Set up payment profile'}
          </button>
          {enroll.data && enroll.data.state !== 'verified' && (
            <p role="status">
              {enroll.data.state === 'reconciliation_required'
                ? 'We could not verify your payment profile right now. Please try again in a moment.'
                : enroll.data.state === 'review_required'
                  ? 'Your payment profile is pending review (this can happen if your name or phone changed after an earlier payment profile setup). Please contact support or try again shortly.'
                  : 'Profile setup needs attention. Ensure your account has a first name, last name and valid phone number.'}
            </p>
          )}
          {enroll.isError && (
            <InlineAlert as="p" role="alert">
              {message(enroll.error)}
            </InlineAlert>
          )}
        </>
      ) : (
        <>
          {orderId && ['unpaid', 'payment_pending'].includes(status ?? '') && (
            <>
              {confirming ? (
                <div
                  role="status"
                  aria-live="polite"
                  className="rounded-xl border border-[var(--line)] bg-[var(--surface)] p-4 text-xs leading-relaxed text-[var(--ink)]"
                >
                  <div className="flex items-center gap-2 font-semibold">
                    <Loader2
                      className="h-4 w-4 shrink-0 animate-spin text-[var(--accent)]"
                      aria-hidden="true"
                    />
                    <span>Confirming your payment…</span>
                  </div>
                  <p className="mt-1.5 text-[var(--muted)]">
                    Checking automatically every few seconds. Do not pay again.
                  </p>
                </div>
              ) : expired ? (
                <p role="status" className={styles.caption}>
                  This order&apos;s 15-minute payment window has expired. Add the items back to your
                  cart to start a fresh checkout, or refresh status if you already paid.
                </p>
              ) : status === 'payment_pending' ? (
                <>
                  <button
                    type="button"
                    className={`${styles.button} inline-flex w-full items-center justify-center gap-2`}
                    disabled={refreshing || isFetchingOrder}
                    onClick={() => void refresh()}
                  >
                    {(refreshing || isFetchingOrder) && (
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    )}
                    <span>
                      {refreshing || isFetchingOrder
                        ? 'Checking payment status…'
                        : 'Refresh payment status'}
                    </span>
                  </button>

                  {payment.data?.state === 'ready' ? (
                    <>
                      {payment.data.widget_url && (
                        <Script
                          src={payment.data.widget_url}
                          strategy="afterInteractive"
                          onLoad={() => setWidgetReady(true)}
                          onReady={() => setWidgetReady(true)}
                          onError={() =>
                            setWidgetError(
                              'Payment checkout could not load. No payment is confirmed.'
                            )
                          }
                        />
                      )}
                      <button
                        type="button"
                        className={`${styles.button} ${styles.secondary}`}
                        disabled={
                          !consent ||
                          (!widgetReady &&
                            (typeof window === 'undefined' ||
                              !(window as Window & { EscrowCheckout?: Widget }).EscrowCheckout))
                        }
                        onClick={launch}
                      >
                        Re-open payment checkout
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      className={`${styles.button} ${styles.secondary} inline-flex w-full items-center justify-center gap-2`}
                      disabled={!consent || preparing || payment.isPending || stopped}
                      onClick={() => void startCheckout()}
                    >
                      {(preparing || payment.isPending) && (
                        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                      )}
                      <span>
                        {preparing || payment.isPending
                          ? 'Preparing secure checkout…'
                          : 'Resume payment checkout'}
                      </span>
                    </button>
                  )}
                </>
              ) : payment.data?.state === 'ready' ? (
                <>
                  {payment.data.widget_url && (
                    <Script
                      src={payment.data.widget_url}
                      strategy="afterInteractive"
                      onLoad={() => setWidgetReady(true)}
                      onReady={() => setWidgetReady(true)}
                      onError={() =>
                        setWidgetError('Payment checkout could not load. No payment is confirmed.')
                      }
                    />
                  )}
                  <button
                    type="button"
                    className={styles.button}
                    disabled={
                      !consent ||
                      (!widgetReady &&
                        (typeof window === 'undefined' ||
                          !(window as Window & { EscrowCheckout?: Widget }).EscrowCheckout))
                    }
                    onClick={launch}
                  >
                    Open payment checkout
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  className={`${styles.button} inline-flex w-full items-center justify-center gap-2`}
                  disabled={!consent || preparing || payment.isPending || stopped}
                  onClick={() => void startCheckout()}
                >
                  {(preparing || payment.isPending) && (
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  )}
                  <span>
                    {preparing || payment.isPending
                      ? /verify/i.test(payment.data?.message ?? '')
                        ? 'Confirming payment details…'
                        : /open/i.test(payment.data?.message ?? '')
                          ? 'Opening payment window…'
                          : 'Setting up payment…'
                      : payment.data
                        ? 'Continue to payment'
                        : 'Pay now'}
                  </span>
                </button>
              )}
              {payment.data && !preparing && payment.data.state !== 'ready' && (
                <p role="status" className="text-xs text-[var(--muted)]">
                  {/busy with another|unavailable|review|confirmation/i.test(payment.data.message)
                    ? "We couldn't connect to the payment service right now. Please wait a moment and try again."
                    : /paced|shortly/i.test(payment.data.message)
                      ? 'Payment setup is taking a little longer than usual. Click Continue to payment to finish.'
                      : payment.data.message}
                </p>
              )}
              {payment.isError && (
                <InlineAlert as="p" role="alert" className="text-xs text-rose-700">
                  {/too many|busy|unavailable/i.test(message(payment.error))
                    ? "We couldn't start your payment right now. Please wait a moment and try again."
                    : message(payment.error)}
                </InlineAlert>
              )}
              {widgetError && (
                <InlineAlert as="p" role="alert">
                  {widgetError}
                </InlineAlert>
              )}
              <button
                type="button"
                className={`${styles.link} text-left`}
                aria-expanded={showDetails}
                onClick={() => setShowDetails((prev) => !prev)}
              >
                {showDetails ? 'Hide payment details' : 'Payment details & instructions'}
              </button>
              {showDetails && (
                <div className="space-y-1.5 text-xs text-[var(--muted)]">
                  <p>
                    {profile.data.environment === 'test'
                      ? 'Test mode: payments are simulated using the test bank option.'
                      : 'Payments are held securely while your order is fulfilled.'}
                  </p>
                  <p>
                    Your payment profile is ready. The store owner must also set up their profile.
                  </p>
                  <p>
                    Use one order line with no delivery charge or store credit and a total of at
                    least ₦1,000. Preparation takes several checks. Continue after a few seconds
                    when prompted; this reuses the existing checkout.
                  </p>
                  <p>
                    Only server verification marks your order paid. A checkout callback is not
                    payment proof. Do not create another order to retry an uncertain payment.
                  </p>
                </div>
              )}
            </>
          )}
        </>
      )}
      {showPhoneModal && (
        <Modal
          labelledBy="payluk-phone-modal-title"
          onDismiss={() => {
            if (!savingPhone) setShowPhoneModal(false);
          }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
        >
          <div className="w-full max-w-md rounded-2xl border border-[var(--line)] bg-[var(--paper,#fff)] p-6 shadow-xl space-y-4">
            <h4 id="payluk-phone-modal-title" className="text-base font-bold text-[var(--ink)]">
              Phone number required for payment
            </h4>
            <p className="text-xs leading-relaxed text-[var(--muted)]">
              Add a valid phone number to your account before continuing to payment.
            </p>
            <form onSubmit={(e) => void savePhoneAndContinue(e)} className="space-y-3">
              <label className="block text-xs font-semibold text-[var(--ink)]">
                Phone number
                <input
                  type="tel"
                  required
                  autoComplete="tel"
                  placeholder="e.g. 08030000000"
                  value={modalPhone}
                  onChange={(e) => setModalPhone(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-[var(--line)] bg-[var(--surface)] px-3 py-2 text-sm text-[var(--ink)]"
                />
              </label>
              {modalError && (
                <InlineAlert as="p" role="alert" className="text-xs text-red-600">
                  {modalError}
                </InlineAlert>
              )}
              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <div className="flex items-center gap-2">
                  <button
                    type="submit"
                    disabled={savingPhone}
                    className="rounded-lg bg-[var(--action-bg)] px-4 py-2 text-xs font-semibold text-[var(--action-text)] transition hover:bg-[var(--orange-hover)] disabled:opacity-50 cursor-pointer"
                  >
                    {savingPhone ? 'Saving…' : 'Save phone & continue'}
                  </button>
                  <button
                    type="button"
                    disabled={savingPhone}
                    onClick={() => setShowPhoneModal(false)}
                    className="rounded-lg border border-[var(--line)] px-3 py-2 text-xs font-semibold text-[var(--ink)] hover:bg-[var(--surface)] cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
                <Link href="/account/profile" className={styles.link}>
                  Open My Profile →
                </Link>
              </div>
            </form>
          </div>
        </Modal>
      )}
    </section>
  );
}
