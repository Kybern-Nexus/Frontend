'use client';

import { useState } from 'react';
import Script from 'next/script';
import { useAuth } from '@/hooks/useAuth';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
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
  publicKey: string;
  callback: () => void;
  onClose: () => void;
}) => void;

function message(error: unknown) {
  return axios.isAxiosError(error) && typeof error.response?.data?.detail === 'string'
    ? error.response.data.detail
    : 'The payment service is unavailable. Check the order before retrying.';
}

export default function PaylukCheckout({ orderId, status }: { orderId?: string; status?: string }) {
  const cache = useQueryClient();
  const { user, isInitializing } = useAuth();
  const [consent, setConsent] = useState(false);
  const [phone, setPhone] = useState('');
  const [clientId] = useState(() => crypto.randomUUID());
  const [widgetReady, setWidgetReady] = useState(false);
  const [widgetError, setWidgetError] = useState('');
  const [showDetails, setShowDetails] = useState(false);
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
    mutationFn: async () =>
      (
        await api.post(
          '/api/v1/commerce/payluk/profile',
          {
            acknowledged: consent,
            notice_version: 'martsplaza-payluk-v1',
            ...(phone ? { phone } : {}),
          },
          { timeout: 30000 }
        )
      ).data as { state: string },
    onSuccess: () => cache.invalidateQueries({ queryKey: ['payluk-profile'] }),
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
  function refresh() {
    void cache.invalidateQueries({ queryKey: ['checkout-orders'] });
    void cache.invalidateQueries({ queryKey: ['checkout-order'] });
  }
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
    widget({
      session: data.session,
      publicKey: data.public_key,
      callback: refresh,
      onClose: refresh,
    });
  }
  if (!profile.data?.enabled) return null;
  const stopped = ['unknown', 'review', 'submitting', 'rejected'].includes(
    payment.data?.state ?? ''
  );
  return (
    <section className={styles.check} aria-label="Payluk payments">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-semibold">Pay securely with Payluk</h3>
        {profile.data.environment === 'test' && <span className={styles.pill}>Test mode</span>}
      </div>
      <label className={styles.caption}>
        <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} /> I
        agree to share my name, email and phone with Payluk.
      </label>
      {profile.data.state !== 'verified' ? (
        <>
          {profile.data.phone_required && (
            <label className={styles.caption}>
              Phone number{' '}
              <input
                type="tel"
                autoComplete="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
              />
            </label>
          )}
          <button
            type="button"
            className={styles.button}
            disabled={!consent || enroll.isPending}
            onClick={() => enroll.mutate()}
          >
            {enroll.isPending ? 'Setting up…' : 'Set up payment profile'}
          </button>
          {enroll.data && enroll.data.state !== 'verified' && (
            <p role="status">
              Profile setup needs attention. Ensure your account has a first name, last name and
              valid phone number.
            </p>
          )}
          {enroll.isError && <p role="alert">{message(enroll.error)}</p>}
        </>
      ) : (
        <>
          {orderId && ['unpaid', 'payment_pending'].includes(status ?? '') && (
            <>
              {payment.data?.state === 'ready' ? (
                <>
                  {payment.data.widget_url && (
                    <Script
                      src={payment.data.widget_url}
                      strategy="afterInteractive"
                      onReady={() => setWidgetReady(true)}
                      onError={() =>
                        setWidgetError(
                          'Payluk checkout script could not load. No payment is confirmed.'
                        )
                      }
                    />
                  )}
                  <button
                    type="button"
                    className={styles.button}
                    disabled={!consent || !widgetReady}
                    onClick={launch}
                  >
                    Open Payluk checkout
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  className={styles.button}
                  disabled={!consent || payment.isPending || stopped}
                  onClick={() => payment.mutate()}
                >
                  {payment.isPending
                    ? 'Preparing…'
                    : payment.data
                      ? 'Continue checkout'
                      : 'Prepare payment'}
                </button>
              )}
              {payment.data && <p role="status">{payment.data.message}</p>}
              {payment.isError && <p role="alert">{message(payment.error)}</p>}
              {widgetError && <p role="alert">{widgetError}</p>}
              <button type="button" className={styles.button} onClick={refresh}>
                Refresh payment status
              </button>
              <button
                type="button"
                className={styles.link}
                aria-expanded={showDetails}
                onClick={() => setShowDetails((prev) => !prev)}
              >
                {showDetails ? 'Hide payment details' : 'Payment details & instructions'}
              </button>
              {showDetails && (
                <div className="space-y-1.5 text-xs text-[var(--muted)]">
                  <p>
                    {profile.data.environment === 'test'
                      ? 'Test mode: payments are simulated. Use Payluk Test Bank.'
                      : 'Payments are held by Payluk while your order is fulfilled.'}
                  </p>
                  <p>
                    Your Payluk profile is ready. The store owner must also set up their profile.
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
    </section>
  );
}
