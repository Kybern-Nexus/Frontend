'use client';

import { InlineAlert } from '@/components/ui/inline-alert';
import { useQuery } from '@tanstack/react-query';
import api from '@/config/axiosConfig';
import { formatProceedsMoney } from '@/lib/proceeds';
import { useAuth } from '@/hooks/useAuth';

type Benefit = {
  status:
    | 'eligible_awaiting_activation'
    | 'not_on_verified_waitlist'
    | 'activation_history_requires_review'
    | 'eligibility_requires_review'
    | 'not_eligible'
    | 'waiver_active'
    | 'waiver_expired';
  waiver_ends_at: string | null;
  rebates?: {
    pending_minor: string | null;
    review_minor: string | null;
    automatic_payment_enabled: boolean;
    status?: string;
  };
};
const descriptions: Record<Benefit['status'], string> = {
  eligible_awaiting_activation:
    'Your waitlist benefit is recorded. Your 30 commission-free days start when your store first opens for orders with a published product.',
  not_on_verified_waitlist: 'No matching verified waitlist benefit is recorded for this account.',
  activation_history_requires_review:
    'Your earlier store activation needs review before a commission waiver can be confirmed.',
  eligibility_requires_review:
    'Your waitlist record needs review against your store activation before a waiver can be confirmed.',
  not_eligible: 'No launch commission waiver is recorded for this store activation.',
  waiver_active:
    'Your 30-day MartsPlaza commission waiver is active. Provider charges are separate.',
  waiver_expired: 'Your 30-day launch commission waiver has ended.',
};
export default function MerchantBenefits() {
  const { user, isInitializing } = useAuth();
  const benefit = useQuery({
    queryKey: ['merchant-launch-benefit', user?.id],
    enabled: Boolean(user) && !isInitializing,
    retry: false,
    queryFn: async () => (await api.get<Benefit>('/api/v1/commerce/merchant-benefits')).data,
  });
  return (
    <section
      className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-6 my-6 space-y-3"
      aria-label="Launch commission benefit"
    >
      <h2 className="font-bold">Your launch commission benefit</h2>
      {benefit.isError ? (
        <InlineAlert as="p" role="alert">
          Your commission benefit could not be confirmed. Please reload and try again.
        </InlineAlert>
      ) : benefit.isPending ? (
        <p role="status">Checking your launch benefit…</p>
      ) : (
        <>
          <p>{descriptions[benefit.data.status] ?? 'Your commission benefit needs review.'}</p>
          {benefit.data.rebates?.status === 'provider_unavailable' && (
            <p>
              Rebate balances are temporarily unavailable. Your eligibility and waiver expiry are
              shown separately.
            </p>
          )}
          {/[1-9]/.test(benefit.data.rebates?.pending_minor ?? '0') && (
            <p role="status">
              Commission rebate awaiting provider credit:{' '}
              {formatProceedsMoney(benefit.data.rebates!.pending_minor)}. This is not additional
              available proceeds or a confirmed payment.
            </p>
          )}
          {/[1-9]/.test(benefit.data.rebates?.review_minor ?? '0') && (
            <InlineAlert as="p" role="status">
              Commission rebate under review:{' '}
              {formatProceedsMoney(benefit.data.rebates!.review_minor)}. We must reconcile the
              provider record before confirming payment.
            </InlineAlert>
          )}
          {benefit.data.waiver_ends_at && (
            <p>
              Waiver ends:{' '}
              {new Intl.DateTimeFormat('en-NG', {
                dateStyle: 'medium',
                timeStyle: 'short',
                timeZone: 'Africa/Lagos',
              }).format(new Date(benefit.data.waiver_ends_at))}{' '}
              (Nigeria time).
            </p>
          )}
        </>
      )}
      <p className="text-sm text-[var(--muted)]">
        Standard MartsPlaza commission is 5% of the agreed item price before promotional discounts,
        excluding delivery. Eligible waitlist merchants pay no MartsPlaza commission for 30 days
        from first store activation. Payment-provider and delivery charges remain separate. Rebates
        are confirmed only after verified provider credit.
      </p>
    </section>
  );
}
