'use client';

import { useState } from 'react';
import Link from 'next/link';
import styles from './checkout.module.css';

export type PurchaseReturnPolicy = {
  revision: number;
  refund_fees?: {
    policy: string;
    provider_rate_basis_points: number;
    standard_commission_basis_points: number;
  };
  terms: {
    change_of_mind_enabled: boolean;
    window_days: number;
    require_unused: boolean;
    require_unopened: boolean;
    buyer_pays_return: boolean;
    instructions: string;
  };
};

export default function ReturnPolicySummary({ policy }: { policy?: PurchaseReturnPolicy }) {
  const [expanded, setExpanded] = useState(false);

  const summary = !policy
    ? 'A change-of-mind return policy was not recorded for this purchase.'
    : policy.terms.change_of_mind_enabled
      ? `Change-of-mind returns: within ${policy.terms.window_days} days after receipt (${
          policy.terms.buyer_pays_return
            ? 'buyer pays return shipping'
            : 'store pays return shipping'
        }).`
      : 'This store does not offer change-of-mind returns.';

  return (
    <section className={styles.notice} aria-label="Return policy for this purchase">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-bold">Return policy for this purchase</h3>
        <button
          type="button"
          className={styles.link}
          aria-expanded={expanded}
          onClick={() => setExpanded((prev) => !prev)}
        >
          {expanded ? 'Show less' : 'Read more'}
        </button>
      </div>
      <p>{summary} Faulty, incorrect, damaged or misdescribed goods remain protected.</p>
      {expanded && (
        <div className="mt-2 space-y-2 border-t border-[var(--line)] pt-2">
          {policy?.terms.change_of_mind_enabled && (
            <>
              <p>The original delivery charge is retained.</p>
              {(policy.terms.require_unused || policy.terms.require_unopened) && (
                <p>
                  Goods must be{' '}
                  {[
                    policy.terms.require_unused && 'unused',
                    policy.terms.require_unopened && 'unopened',
                  ]
                    .filter(Boolean)
                    .join(' and ')}
                  .
                </p>
              )}
              <p>Opened food and perishable food are excluded from change-of-mind returns.</p>
              {policy.terms.instructions && (
                <p className="whitespace-pre-wrap">{policy.terms.instructions}</p>
              )}
            </>
          )}
          {policy?.refund_fees && (
            <p>
              For voluntary cancellations or approved change-of-mind returns, non-refundable payment
              processing charges (currently 2%) and any MartsPlaza commission already collected are
              retained. Standard commission is 5% of the agreed item price before promotional
              discounts; waived or uncollected commission is not deducted. You will see and confirm
              the exact breakdown before a fee-bearing refund proceeds. Refunds go to your protected
              MartsPlaza buyer wallet; bank withdrawals are separate, with a ₦1,000 minimum bank
              amount plus a disclosed withdrawal fee.{' '}
              <Link href="/refund-policy" className={styles.link}>
                Read the refund policy
              </Link>
              .
            </p>
          )}
          <p>Later store-policy changes do not alter this purchase’s agreed terms.</p>
        </div>
      )}
    </section>
  );
}
