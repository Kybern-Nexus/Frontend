'use client';

/** A financial review is not another bank/KYC task for the merchant. */
export default function PayoutReviewNotice({
  storeName,
  refresh,
  busy = false,
}: {
  storeName?: string;
  refresh?: () => unknown;
  busy?: boolean;
}) {
  const subject = `Payout review${storeName ? ` — ${storeName}` : ''}`;
  return (
    <div className="space-y-3 text-sm">
      <p>
        Your bank account is confirmed. A payment or account record needs a MartsPlaza review before
        payouts can continue. You do not need to complete another identity or business verification
        step here.
      </p>
      <p>
        Please contact MartsPlaza support and include your store name. Do not send bank details or
        identity documents.
      </p>
      <div className="flex flex-wrap items-center gap-4">
        <a
          className="inline-flex min-h-11 items-center font-bold text-[var(--orange)] underline"
          href={`mailto:support@martsplaza.com?subject=${encodeURIComponent(subject)}`}
        >
          Contact MartsPlaza support
        </a>
        {refresh && (
          <button
            type="button"
            className="min-h-11 font-bold underline disabled:opacity-60"
            disabled={busy}
            onClick={() => void refresh()}
          >
            {busy ? 'Checking…' : 'Check review status'}
          </button>
        )}
      </div>
    </div>
  );
}
