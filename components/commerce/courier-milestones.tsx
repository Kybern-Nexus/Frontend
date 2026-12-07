'use client';

import { Check, ExternalLink, Mail, Phone } from 'lucide-react';

export type CourierParcelTracking = {
  id: string;
  courier_name?: string | null;
  courier_status?: string | null;
  shipment_status?: string | null;
  tracking_reference?: string | null;
  tracking_url?: string | null;
  courier_phone?: string | null;
  courier_email?: string | null;
  checked_at?: string | null;
};

export const SHIPBUBBLE_MILESTONES = [
  { key: 'pending', label: 'Pending', detail: 'Awaiting courier confirmation' },
  { key: 'confirmed', label: 'Confirmed', detail: 'Courier confirmed booking' },
  { key: 'picked_up', label: 'Picked up', detail: 'Parcel collected by courier' },
  { key: 'in_transit', label: 'In transit', detail: 'On the way to destination' },
  { key: 'delivered', label: 'Delivered', detail: 'Carrier reports delivery' },
] as const;

export function courierMilestoneIndex(status?: string | null): number {
  const normalized = status === 'completed' ? 'delivered' : status;
  return SHIPBUBBLE_MILESTONES.findIndex((m) => m.key === normalized);
}

export function CourierMilestonesCard({ parcels }: { parcels: CourierParcelTracking[] }) {
  if (!parcels.length) return null;
  return (
    <div className="mt-4 space-y-3 border-t border-[var(--line)] pt-4">
      <h4 className="text-xs font-bold uppercase tracking-wider text-[var(--muted)]">
        Live courier tracking
      </h4>
      <div className="space-y-3">
        {parcels.map((parcel, idx) => {
          const currentStep = courierMilestoneIndex(parcel.shipment_status);
          const isTerminalAlt =
            parcel.shipment_status === 'cancelled' ||
            parcel.shipment_status === 'canceled' ||
            parcel.shipment_status === 'failed' ||
            parcel.shipment_status === 'returned';
          return (
            <div
              key={parcel.id}
              className="rounded-xl border border-[var(--line)] bg-[var(--paper)] p-4 text-xs space-y-4"
            >
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div>
                  <strong className="text-sm text-[var(--ink)] block">
                    {parcel.courier_name || `Parcel ${idx + 1}`}
                  </strong>
                  {parcel.tracking_reference && (
                    <span className="text-[var(--muted)]">
                      Tracking ref:{' '}
                      <code className="text-[var(--ink)] font-semibold">
                        {parcel.tracking_reference}
                      </code>
                    </span>
                  )}
                </div>
                <span
                  className={`inline-flex items-center px-2.5 py-1 rounded-full font-semibold text-[11px] ${
                    isTerminalAlt
                      ? 'bg-rose-500/10 text-rose-600'
                      : 'bg-[var(--peach)] text-[var(--orange)]'
                  }`}
                >
                  {parcel.courier_status || 'Tracking active'}
                </span>
              </div>

              <ol className="relative space-y-0" aria-label="Courier delivery milestones">
                {SHIPBUBBLE_MILESTONES.map((step, stepIdx) => {
                  const completed = currentStep >= stepIdx;
                  const active = currentStep === stepIdx;
                  const isLast = stepIdx === SHIPBUBBLE_MILESTONES.length - 1;
                  return (
                    <li key={step.key} className="relative flex items-start gap-3 pb-4 last:pb-0">
                      {!isLast && (
                        <span
                          aria-hidden="true"
                          className={`absolute left-[9px] top-5 bottom-0 w-0.5 ${
                            currentStep > stepIdx ? 'bg-[var(--orange)]' : 'bg-[var(--line)]'
                          }`}
                        />
                      )}
                      <span
                        aria-hidden="true"
                        className={`relative z-10 mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-colors ${
                          completed
                            ? 'border-[var(--orange)] bg-[var(--orange)] text-white'
                            : 'border-[var(--line)] bg-[var(--surface)] text-transparent'
                        } ${active ? 'ring-4 ring-[var(--peach)]' : ''}`}
                      >
                        <Check className="h-3 w-3 stroke-[3]" />
                      </span>
                      <div className="min-w-0 flex-1 leading-tight">
                        <div
                          className={`font-semibold ${
                            completed ? 'text-[var(--ink)]' : 'text-[var(--muted)]'
                          }`}
                        >
                          {step.label}
                        </div>
                        <div className="text-[11px] text-[var(--muted)] mt-0.5">{step.detail}</div>
                      </div>
                    </li>
                  );
                })}
              </ol>

              {(parcel.courier_phone ||
                parcel.courier_email ||
                parcel.tracking_url ||
                parcel.checked_at) && (
                <div className="pt-3 border-t border-[var(--line)] flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    {parcel.courier_phone && (
                      <a
                        href={`tel:${parcel.courier_phone}`}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--line)] bg-[var(--surface)] px-2.5 py-1.5 text-[11px] font-semibold text-[var(--ink)] hover:border-[var(--orange)] hover:text-[var(--orange)] transition-colors"
                      >
                        <Phone className="h-3 w-3" aria-hidden="true" />
                        {parcel.courier_phone}
                      </a>
                    )}
                    {parcel.courier_email && (
                      <a
                        href={`mailto:${parcel.courier_email}`}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--line)] bg-[var(--surface)] px-2.5 py-1.5 text-[11px] font-semibold text-[var(--ink)] hover:border-[var(--orange)] hover:text-[var(--orange)] transition-colors"
                      >
                        <Mail className="h-3 w-3" aria-hidden="true" />
                        {parcel.courier_email}
                      </a>
                    )}
                    {parcel.tracking_url && (
                      <a
                        href={parcel.tracking_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--line)] bg-[var(--surface)] px-2.5 py-1.5 text-[11px] font-semibold text-[var(--orange)] hover:border-[var(--orange)] transition-colors"
                      >
                        <ExternalLink className="h-3 w-3" aria-hidden="true" />
                        Track with courier
                      </a>
                    )}
                  </div>
                  {parcel.checked_at && (
                    <span className="text-[11px] text-[var(--muted)]">
                      Updated {new Date(parcel.checked_at).toLocaleString()}
                    </span>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
