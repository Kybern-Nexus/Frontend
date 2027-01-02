'use client';

import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { AlertCircle, Check, MapPin, Package, Phone, RefreshCw, Store, Truck } from 'lucide-react';
import {
  formatDispatchTime,
  normalizeRiderStatus,
  riderShortStatusLabel,
  sanitizeTelHref,
  type RiderDispatchView,
} from '@/lib/local-dispatch';
import styles from './dispatch.module.css';

type LoadState = 'loading' | 'ready' | 'invalid' | 'error';

async function readErrorDetail(response: Response): Promise<string | null> {
  try {
    const data = await response.json();
    if (data && typeof data.detail === 'string' && data.detail.trim()) {
      return data.detail.trim();
    }
  } catch {
    // Non-JSON upstream response
  }
  return null;
}

function StopCard({
  kind,
  name,
  address,
  phone,
  highlight = false,
}: {
  kind: 'pickup' | 'delivery';
  name?: string | null;
  address?: string | null;
  phone?: string | null;
  highlight?: boolean;
}) {
  const telHref = sanitizeTelHref(phone);
  const label = kind === 'pickup' ? 'Pickup' : 'Delivery';
  const Icon = kind === 'pickup' ? Store : MapPin;

  return (
    <section
      aria-label={`${label} details`}
      className={`${styles.card} ${highlight ? styles.cardActive : ''}`}
    >
      <div className={styles.stopHead}>
        <span
          aria-hidden="true"
          className={`${styles.stopIcon} ${kind === 'delivery' ? styles.stopIconDelivery : ''}`}
        >
          <Icon className="h-4 w-4" />
        </span>
        <p className={styles.eyebrow}>{label}</p>
      </div>
      <div>
        <h2 className={styles.stopName}>{name?.trim() || `${label} contact`}</h2>
        <address className={styles.address}>
          {address?.trim() || 'Address not available — call contact to confirm.'}
        </address>
      </div>
      {telHref ? (
        <a href={telHref} className={styles.callButton}>
          <Phone className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Call {phone?.trim()}</span>
        </a>
      ) : (
        <p className={styles.metaText}>No phone number provided.</p>
      )}
    </section>
  );
}

export default function DispatchRiderClient({ token }: { token: string }) {
  const [loadState, setLoadState] = useState<LoadState>('loading');
  const [loadError, setLoadError] = useState('');
  const [dispatch, setDispatch] = useState<RiderDispatchView | null>(null);

  const [riderName, setRiderName] = useState('');
  const [riderPhone, setRiderPhone] = useState('');
  const [deliveryCode, setDeliveryCode] = useState('');
  const [note, setNote] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [actionError, setActionError] = useState('');
  const [codeVerifiedLocally, setCodeVerifiedLocally] = useState<boolean | null>(null);

  const loadDispatch = useCallback(async () => {
    const cleanToken = token.trim();
    if (!cleanToken) {
      setLoadState('invalid');
      return;
    }
    setLoadState('loading');
    setLoadError('');
    setActionError('');
    try {
      const response = await fetch(`/api/v1/shipping/rider/${encodeURIComponent(cleanToken)}`, {
        method: 'GET',
        credentials: 'omit',
        cache: 'no-store',
        headers: { Accept: 'application/json' },
      });
      if (response.status === 404) {
        setDispatch(null);
        setLoadState('invalid');
        return;
      }
      if (response.status === 429) {
        setLoadError('Too many requests. Please wait a moment and try again.');
        setLoadState('error');
        return;
      }
      if (!response.ok) {
        const detail = await readErrorDetail(response);
        setLoadError(
          detail || "We couldn't load this dispatch right now. Check your connection and try again."
        );
        setLoadState('error');
        return;
      }
      const data = (await response.json()) as RiderDispatchView;
      setDispatch(data);
      setLoadState('ready');
    } catch {
      setLoadError("We couldn't reach MartsPlaza. Check your internet connection and try again.");
      setLoadState('error');
    }
  }, [token]);

  useEffect(() => {
    const cleanToken = token.trim();
    if (!cleanToken) {
      const id = window.setTimeout(() => setLoadState('invalid'), 0);
      return () => window.clearTimeout(id);
    }
    let cancelled = false;
    const controller = new AbortController();
    fetch(`/api/v1/shipping/rider/${encodeURIComponent(cleanToken)}`, {
      method: 'GET',
      credentials: 'omit',
      cache: 'no-store',
      headers: { Accept: 'application/json' },
      signal: controller.signal,
    })
      .then(async (response) => {
        if (cancelled) return;
        if (response.status === 404) {
          setDispatch(null);
          setLoadState('invalid');
          return;
        }
        if (response.status === 429) {
          setLoadError('Too many requests. Please wait a moment and try again.');
          setLoadState('error');
          return;
        }
        if (!response.ok) {
          const detail = await readErrorDetail(response);
          if (cancelled) return;
          setLoadError(
            detail ||
              "We couldn't load this dispatch right now. Check your connection and try again."
          );
          setLoadState('error');
          return;
        }
        const data = (await response.json()) as RiderDispatchView;
        if (cancelled) return;
        setDispatch(data);
        setLoadState('ready');
      })
      .catch((err: unknown) => {
        if (cancelled || (err instanceof DOMException && err.name === 'AbortError')) return;
        setLoadError("We couldn't reach MartsPlaza. Check your internet connection and try again.");
        setLoadState('error');
      });
    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [token]);

  async function handlePickup(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting || !dispatch) return;
    setSubmitting(true);
    setActionError('');
    try {
      const body: { rider_name?: string; rider_phone?: string } = {};
      if (riderName.trim()) body.rider_name = riderName.trim();
      if (riderPhone.trim()) body.rider_phone = riderPhone.trim();

      const response = await fetch(
        `/api/v1/shipping/rider/${encodeURIComponent(token.trim())}/pickup`,
        {
          method: 'POST',
          credentials: 'omit',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json',
          },
          body: JSON.stringify(body),
        }
      );

      if (response.status === 404) {
        setDispatch(null);
        setLoadState('invalid');
        return;
      }
      if (response.status === 429) {
        setActionError('Too many attempts. Wait a moment and try again.');
        return;
      }
      if (!response.ok) {
        const detail = await readErrorDetail(response);
        setActionError(detail || 'Could not confirm pickup. Please try again.');
        return;
      }
      const updated = (await response
        .json()
        .catch(() => null)) as Partial<RiderDispatchView> | null;
      setDispatch((prev) =>
        prev
          ? {
              ...prev,
              ...(updated && typeof updated === 'object' ? updated : {}),
              status: updated?.status || 'picked_up',
            }
          : prev
      );
    } catch {
      setActionError('Network error while confirming pickup. Check your connection and try again.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDeliver(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting || !dispatch) return;

    const cleanCode = deliveryCode.replace(/\D/g, '');
    const cleanNote = note.trim();

    if (cleanCode.length > 0 && cleanCode.length !== 6) {
      setActionError(
        "Enter all 6 digits of the buyer's delivery code, or leave it blank and add a note."
      );
      return;
    }
    if (cleanCode.length === 0 && cleanNote.length === 0) {
      setActionError(
        'Add a delivery note explaining who received the parcel when no 6-digit code is entered.'
      );
      return;
    }

    setSubmitting(true);
    setActionError('');
    try {
      const body: { handover_code?: string; note?: string } = {};
      if (cleanCode.length === 6) body.handover_code = cleanCode;
      if (cleanNote.length > 0) body.note = cleanNote;

      const response = await fetch(
        `/api/v1/shipping/rider/${encodeURIComponent(token.trim())}/deliver`,
        {
          method: 'POST',
          credentials: 'omit',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json',
          },
          body: JSON.stringify(body),
        }
      );

      if (response.status === 404) {
        setDispatch(null);
        setLoadState('invalid');
        return;
      }
      if (response.status === 429) {
        setActionError('Too many attempts. Wait a moment and try again.');
        return;
      }
      if (response.status === 422) {
        const detail = await readErrorDetail(response);
        setActionError(
          detail || "Check the buyer's 6-digit delivery code or add a delivery note and try again."
        );
        return;
      }
      if (!response.ok) {
        const detail = await readErrorDetail(response);
        setActionError(detail || 'Could not record delivery. Please try again.');
        return;
      }
      const updated = (await response
        .json()
        .catch(() => null)) as Partial<RiderDispatchView> | null;
      const verified =
        typeof updated?.handover_code_verified === 'boolean'
          ? updated.handover_code_verified
          : cleanCode.length === 6;
      setCodeVerifiedLocally(verified);
      setDispatch((prev) =>
        prev
          ? {
              ...prev,
              ...(updated && typeof updated === 'object' ? updated : {}),
              status: updated?.status || 'delivered',
              handover_code_verified: verified,
            }
          : prev
      );
    } catch {
      setActionError(
        'Network error while recording delivery. Check your connection and try again.'
      );
    } finally {
      setSubmitting(false);
    }
  }

  const status = normalizeRiderStatus(dispatch?.status);
  const expiresLabel = formatDispatchTime(dispatch?.expires_at);
  const hasCode = deliveryCode.replace(/\D/g, '').length > 0;
  const codeVerified = dispatch?.handover_code_verified ?? codeVerifiedLocally;

  return (
    <div className={styles.page}>
      <div className={styles.shell}>
        <header className={styles.header}>
          {/* Official MartsPlaza wordmark (220:60 exact ratio) */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/assets/approved-logo.svg"
            alt="MartsPlaza"
            width={146}
            height={40}
            className={styles.logo}
          />
          {dispatch?.partner_name && (
            <span className={styles.partnerTag}>{dispatch.partner_name}</span>
          )}
        </header>

        <main aria-label="Local partner dispatch">
          <div className={styles.shell}>
            {loadState === 'loading' && (
              <section className={styles.card} role="status" aria-live="polite">
                <p className={styles.eyebrow}>Loading dispatch</p>
                <div className={styles.skeletonBar} style={{ width: '55%', height: 26 }} />
                <div className={styles.skeletonBar} style={{ width: '100%', height: 84 }} />
                <div className={styles.skeletonBar} style={{ width: '100%', height: 84 }} />
                <span className="sr-only">Loading dispatch details…</span>
              </section>
            )}

            {loadState === 'invalid' && (
              <section className={styles.stateCard} role="alert">
                <span className={styles.stateIcon} aria-hidden="true">
                  <AlertCircle className="h-6 w-6" />
                </span>
                <h1 className={styles.sectionTitle}>This dispatch link is invalid or expired</h1>
                <p className={styles.metaText}>
                  Dispatch links expire after 7 days or when a new link is issued. Ask the store or
                  your dispatch coordinator for an updated link.
                </p>
              </section>
            )}

            {loadState === 'error' && (
              <section className={styles.stateCard} role="alert">
                <span className={styles.stateIcon} aria-hidden="true">
                  <AlertCircle className="h-6 w-6" />
                </span>
                <h1 className={styles.sectionTitle}>Unable to load dispatch</h1>
                <p className={styles.metaText}>{loadError}</p>
                <button
                  type="button"
                  className={styles.retryButton}
                  onClick={() => void loadDispatch()}
                >
                  <RefreshCw className="h-4 w-4" aria-hidden="true" />
                  <span>Retry</span>
                </button>
              </section>
            )}

            {loadState === 'ready' && dispatch && (
              <>
                <section className={styles.heroCard}>
                  <div className={styles.heroTop}>
                    <div>
                      <p className={styles.eyebrow}>Order dispatch</p>
                      <h1 className={styles.orderRef}>{dispatch.order_reference}</h1>
                    </div>
                    <span
                      className={`${styles.pill} ${
                        status === 'delivered'
                          ? styles.pillDone
                          : status === 'picked_up'
                            ? styles.pillTransit
                            : styles.pillPending
                      }`}
                    >
                      {status === 'delivered' ? (
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      ) : (
                        <Truck className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                      {riderShortStatusLabel(status)}
                    </span>
                  </div>
                  {expiresLabel && (
                    <p className={styles.metaText}>
                      Link valid until{' '}
                      <time dateTime={dispatch.expires_at ?? undefined}>{expiresLabel}</time>
                    </p>
                  )}
                </section>

                {status === 'delivered' && (
                  <section className={styles.successCard} role="status" aria-live="polite">
                    <span className={styles.successIcon} aria-hidden="true">
                      <Check className="h-6 w-6 stroke-[3]" />
                    </span>
                    <h2 className={styles.successTitle}>
                      {codeVerified === true ? 'Handover verified!' : 'Delivery recorded'}
                    </h2>
                    <p className={styles.successBody}>
                      {codeVerified === true
                        ? 'Code matched! Now ask the buyer to tap Confirm Receipt on their screen.'
                        : 'Ask the buyer to tap Confirm Receipt in MartsPlaza.'}
                    </p>
                    <p className={styles.metaText}>
                      {codeVerified === true
                        ? 'Buyer 6-digit delivery code verified.'
                        : codeVerified === false
                          ? 'Recorded with your delivery note. Buyer confirmation is still required.'
                          : 'Tracking is updated. The buyer confirms receipt inside MartsPlaza.'}
                    </p>
                  </section>
                )}

                {status === 'awaiting_pickup' && (
                  <section className={`${styles.card} ${styles.cardActive}`}>
                    <h2 className={styles.sectionTitle}>Confirm pickup</h2>
                    <p className={styles.metaText}>
                      Collect the parcel from the pickup address below, then confirm pickup.
                    </p>
                    <form onSubmit={(e) => void handlePickup(e)} className={styles.form} noValidate>
                      <div className={styles.field}>
                        <label htmlFor="rider-name" className={styles.label}>
                          Your name <span className={styles.optional}>(optional)</span>
                        </label>
                        <input
                          id="rider-name"
                          name="rider_name"
                          type="text"
                          autoComplete="name"
                          maxLength={120}
                          disabled={submitting}
                          value={riderName}
                          onChange={(e) => setRiderName(e.target.value)}
                          placeholder="e.g. Tunde Adebayo"
                          className={styles.input}
                        />
                      </div>
                      <div className={styles.field}>
                        <label htmlFor="rider-phone" className={styles.label}>
                          Your phone <span className={styles.optional}>(optional)</span>
                        </label>
                        <input
                          id="rider-phone"
                          name="rider_phone"
                          type="tel"
                          inputMode="tel"
                          autoComplete="tel"
                          maxLength={32}
                          disabled={submitting}
                          value={riderPhone}
                          onChange={(e) => setRiderPhone(e.target.value)}
                          placeholder="e.g. 0801 234 5678"
                          className={styles.input}
                        />
                      </div>
                      {actionError && (
                        <p className={styles.alert} role="alert">
                          {actionError}
                        </p>
                      )}
                      <button type="submit" disabled={submitting} className={styles.primaryButton}>
                        {submitting ? 'Confirming pickup…' : 'Confirm pickup'}
                      </button>
                    </form>
                  </section>
                )}

                {status === 'picked_up' && (
                  <section className={`${styles.card} ${styles.cardActive}`}>
                    <h2 className={styles.sectionTitle}>Verify handover &amp; mark delivered</h2>
                    <p className={styles.infoBanner}>
                      <strong>Step 1:</strong> Ask the buyer for their 6-digit handover code and
                      enter it below. <strong>Step 2:</strong> Once verified, ask them to tap{' '}
                      <strong>Confirm Receipt</strong> on their screen.
                    </p>
                    <form
                      onSubmit={(e) => void handleDeliver(e)}
                      className={styles.form}
                      noValidate
                    >
                      <div className={styles.field}>
                        <label htmlFor="delivery-code" className={styles.label}>
                          Buyer 6-digit handover code
                        </label>
                        <input
                          id="delivery-code"
                          name="handover_code"
                          type="text"
                          inputMode="numeric"
                          autoComplete="one-time-code"
                          pattern="[0-9]{6}"
                          maxLength={6}
                          disabled={submitting}
                          value={deliveryCode}
                          onChange={(e) => {
                            setDeliveryCode(e.target.value.replace(/\D/g, '').slice(0, 6));
                            if (actionError) setActionError('');
                          }}
                          placeholder="000000"
                          className={`${styles.input} ${styles.codeInput}`}
                        />
                        <p className={styles.hint}>
                          The buyer has this 6-digit code in their MartsPlaza order screen.
                        </p>
                      </div>
                      <div className={styles.field}>
                        <label htmlFor="delivery-note" className={styles.label}>
                          Delivery note{' '}
                          <span className={styles.optional}>
                            {hasCode ? '(optional)' : '(only if buyer has no code)'}
                          </span>
                        </label>
                        <textarea
                          id="delivery-note"
                          name="note"
                          maxLength={500}
                          disabled={submitting}
                          value={note}
                          onChange={(e) => {
                            setNote(e.target.value);
                            if (actionError) setActionError('');
                          }}
                          placeholder="Only needed if buyer cannot share code (e.g. left with receptionist)"
                          className={styles.textarea}
                        />
                      </div>
                      {actionError && (
                        <p className={styles.alert} role="alert">
                          {actionError}
                        </p>
                      )}
                      <button type="submit" disabled={submitting} className={styles.primaryButton}>
                        {submitting
                          ? 'Verifying…'
                          : hasCode
                            ? 'Verify code & mark delivered'
                            : 'Mark delivered with note'}
                      </button>
                    </form>
                  </section>
                )}

                <StopCard
                  kind="pickup"
                  name={dispatch.pickup?.name}
                  address={dispatch.pickup?.address}
                  phone={dispatch.pickup?.phone}
                  highlight={status === 'awaiting_pickup'}
                />

                <StopCard
                  kind="delivery"
                  name={dispatch.delivery?.name}
                  address={dispatch.delivery?.address}
                  phone={dispatch.delivery?.phone}
                  highlight={status === 'picked_up'}
                />

                <section className={styles.card} aria-label="Parcel summary">
                  <div className={styles.stopHead}>
                    <span className={styles.stopIcon} aria-hidden="true">
                      <Package className="h-4 w-4" />
                    </span>
                    <p className={styles.eyebrow}>Parcel summary</p>
                  </div>
                  <p className={styles.parcelText}>
                    {dispatch.parcel_summary?.trim() || 'Parcel summary unavailable.'}
                  </p>
                </section>
              </>
            )}
          </div>
        </main>

        <p className={styles.footerNote}>
          MartsPlaza local partner dispatch. No account required for this link.
        </p>
      </div>
    </div>
  );
}
