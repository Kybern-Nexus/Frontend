'use client';

import { useState } from 'react';
import { Check, Copy, ExternalLink, MessageCircle, Phone, Truck } from 'lucide-react';
import { notify } from '@/lib/feedback';
import {
  copyToClipboard,
  formatDispatchTime,
  merchantRiderStatusLabel,
  normalizeRiderStatus,
  safeRiderLink,
  safeWhatsAppUrl,
  sanitizeTelHref,
  type LocalDispatchMerchantInfo,
} from '@/lib/local-dispatch';

const MILESTONES = [
  { key: 'awaiting_pickup', label: 'Awaiting pickup' },
  { key: 'picked_up', label: 'Picked up' },
  { key: 'delivered', label: 'Delivered — awaiting buyer confirmation' },
] as const;

export default function LocalDispatchMerchantCard({
  dispatch,
}: {
  dispatch: LocalDispatchMerchantInfo;
}) {
  const [copiedBrief, setCopiedBrief] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  const partnerName = dispatch.partner_name?.trim() || 'Local partner';
  const status = normalizeRiderStatus(dispatch.rider_status);
  const stepIndex = MILESTONES.findIndex((m) => m.key === status);
  const whatsappUrl = safeWhatsAppUrl(dispatch.whatsapp_url);
  const whatsappText = dispatch.whatsapp_text?.trim() || '';
  const riderLink = safeRiderLink(dispatch.rider_link);
  const pickedUpTime = formatDispatchTime(dispatch.picked_up_at);
  const deliveredTime = formatDispatchTime(dispatch.delivered_at);

  async function handleCopyBrief() {
    if (!whatsappText) return;
    const ok = await copyToClipboard(whatsappText);
    if (ok) {
      setCopiedBrief(true);
      notify.success('Dispatch brief copied.');
      window.setTimeout(() => setCopiedBrief(false), 2500);
    } else {
      notify.error('Could not copy dispatch brief. Select and copy the text manually.');
    }
  }

  async function handleCopyLink() {
    if (!riderLink) return;
    const absolute =
      riderLink.startsWith('/') && typeof window !== 'undefined'
        ? `${window.location.origin}${riderLink}`
        : riderLink;
    const ok = await copyToClipboard(absolute);
    if (ok) {
      setCopiedLink(true);
      notify.success('Rider link copied.');
      window.setTimeout(() => setCopiedLink(false), 2500);
    } else {
      notify.error('Could not copy rider link.');
    }
  }

  return (
    <section
      aria-label={`Local dispatch · ${partnerName}`}
      className="rounded-[18px] border border-[var(--line)] bg-[var(--surface)] p-5 sm:p-6 space-y-4 min-w-0"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-2.5 min-w-0">
          <span
            aria-hidden="true"
            className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--peach)] text-[var(--orange)]"
          >
            <Truck className="h-4 w-4" />
          </span>
          <div className="min-w-0">
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--orange)]">
              Local partner dispatch
            </p>
            <h2 className="mt-0.5 text-lg font-extrabold leading-snug text-[var(--ink)] break-words">
              Local dispatch · {partnerName}
            </h2>
          </div>
        </div>
        <span
          className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold ${
            status === 'delivered'
              ? 'bg-[var(--green-soft)] text-[var(--green)]'
              : 'bg-[var(--peach)] text-[var(--orange)]'
          }`}
        >
          {merchantRiderStatusLabel(status)}
        </span>
      </div>

      <div className="flex flex-col sm:flex-row sm:flex-wrap gap-2.5">
        {whatsappUrl ? (
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            referrerPolicy="no-referrer"
            className="inline-flex min-h-[46px] flex-1 sm:flex-initial items-center justify-center gap-2 rounded-xl bg-[var(--action-bg)] px-4 py-3 text-sm font-bold text-[var(--action-text)] hover:brightness-110 transition-all"
          >
            <MessageCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Send dispatch on WhatsApp</span>
            <ExternalLink className="h-3.5 w-3.5 shrink-0 opacity-80" aria-hidden="true" />
          </a>
        ) : (
          <button
            type="button"
            disabled
            aria-disabled="true"
            className="inline-flex min-h-[46px] flex-1 sm:flex-initial items-center justify-center gap-2 rounded-xl border border-[var(--line)] bg-[var(--paper)] px-4 py-3 text-sm font-bold text-[var(--muted)] cursor-not-allowed"
          >
            <MessageCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Send dispatch on WhatsApp</span>
          </button>
        )}

        <button
          type="button"
          disabled={!whatsappText}
          onClick={() => void handleCopyBrief()}
          className="inline-flex min-h-[46px] flex-1 sm:flex-initial items-center justify-center gap-2 rounded-xl border border-[var(--line-strong)] bg-[var(--surface)] px-4 py-3 text-sm font-semibold text-[var(--ink)] hover:border-[var(--orange)] hover:text-[var(--orange)] disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer"
        >
          {copiedBrief ? (
            <Check className="h-4 w-4 shrink-0 text-[var(--green)]" aria-hidden="true" />
          ) : (
            <Copy className="h-4 w-4 shrink-0" aria-hidden="true" />
          )}
          <span>{copiedBrief ? 'Copied brief' : 'Copy dispatch brief'}</span>
        </button>
      </div>

      {!whatsappUrl && (
        <p className="text-xs leading-relaxed text-[var(--muted)]">
          WhatsApp dispatch number is not configured yet for {partnerName}. Copy the dispatch brief
          to share manually.
        </p>
      )}

      {dispatch.support_phone && sanitizeTelHref(dispatch.support_phone) && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--line)] bg-[var(--paper)] px-3.5 py-2.5 text-xs">
          <span className="text-[var(--muted)]">
            Need pickup help? Contact <strong className="text-[var(--ink)]">{partnerName}</strong>
          </span>
          <a
            href={sanitizeTelHref(dispatch.support_phone) ?? undefined}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--line)] bg-[var(--surface)] px-2.5 py-1.5 text-[11px] font-semibold text-[var(--ink)] hover:border-[var(--orange)] hover:text-[var(--orange)] transition-colors"
          >
            <Phone className="h-3 w-3" aria-hidden="true" />
            {dispatch.support_phone}
          </a>
        </div>
      )}

      {riderLink && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--line)] bg-[var(--paper)] px-3.5 py-2.5 text-xs">
          <span className="font-semibold text-[var(--ink)]">Rider dispatch link ready</span>
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => void handleCopyLink()}
              className="font-semibold text-[var(--orange)] underline underline-offset-4 cursor-pointer"
            >
              {copiedLink ? 'Link copied' : 'Copy rider link'}
            </button>
            <a
              href={riderLink}
              target="_blank"
              rel="noopener noreferrer"
              referrerPolicy="no-referrer"
              className="inline-flex items-center gap-1 font-semibold text-[var(--ink)] underline underline-offset-4 hover:text-[var(--orange)]"
            >
              Preview link
              <ExternalLink className="h-3 w-3" aria-hidden="true" />
            </a>
          </div>
        </div>
      )}

      <div className="border-t border-[var(--line)] pt-4">
        <p className="mb-3 text-xs font-bold uppercase tracking-wider text-[var(--muted)]">
          Rider status milestones
        </p>
        <ol className="relative space-y-0" aria-label="Local dispatch milestones">
          {MILESTONES.map((step, idx) => {
            const completed = stepIndex >= idx;
            const isLast = idx === MILESTONES.length - 1;
            const timestamp =
              step.key === 'picked_up'
                ? pickedUpTime
                : step.key === 'delivered'
                  ? deliveredTime
                  : null;
            let detail = '';
            if (step.key === 'awaiting_pickup') {
              detail =
                status === 'awaiting_pickup'
                  ? 'Share the brief and rider link to confirm pickup.'
                  : 'Dispatch handed off to rider.';
            } else if (step.key === 'picked_up') {
              detail = pickedUpTime
                ? `Confirmed ${pickedUpTime}`
                : status === 'awaiting_pickup'
                  ? 'Waiting for rider to confirm pickup.'
                  : 'Pickup recorded by rider.';
            } else {
              if (status === 'delivered') {
                const codeNote =
                  dispatch.handover_code_verified === true
                    ? 'Buyer delivery code verified.'
                    : dispatch.handover_code_verified === false
                      ? 'Delivered with rider note. Buyer confirmation still required.'
                      : 'Waiting for buyer to tap Confirm Receipt.';
                detail = deliveredTime ? `Recorded ${deliveredTime} · ${codeNote}` : codeNote;
              } else {
                detail = 'Buyer confirms receipt to complete the order.';
              }
            }

            return (
              <li key={step.key} className="relative flex items-start gap-3 pb-4 last:pb-0">
                {!isLast && (
                  <span
                    aria-hidden="true"
                    className={`absolute left-[9px] top-5 bottom-0 w-0.5 ${
                      stepIndex > idx ? 'bg-[var(--orange)]' : 'bg-[var(--line)]'
                    }`}
                  />
                )}
                <span
                  aria-hidden="true"
                  className={`relative z-10 mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-colors ${
                    completed
                      ? 'border-[var(--orange)] bg-[var(--orange)] text-white'
                      : 'border-[var(--line)] bg-[var(--surface)] text-transparent'
                  }`}
                >
                  <Check className="h-3 w-3 stroke-[3]" />
                </span>
                <div className="min-w-0 flex-1 leading-tight">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <span
                      className={`text-sm font-semibold ${
                        completed ? 'text-[var(--ink)]' : 'text-[var(--muted)]'
                      }`}
                    >
                      {step.label}
                    </span>
                    {timestamp && (
                      <time
                        dateTime={
                          (step.key === 'picked_up'
                            ? dispatch.picked_up_at
                            : dispatch.delivered_at) ?? undefined
                        }
                        className="text-[11px] font-medium text-[var(--muted)]"
                      >
                        {timestamp}
                      </time>
                    )}
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-[var(--muted)]">{detail}</p>
                </div>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}
