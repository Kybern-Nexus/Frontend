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
  return (
    <section className={styles.notice} aria-label="Return policy for this purchase">
      <h3 className="font-bold">Return policy for this purchase</h3>
      {!policy ? (
        <p>A change-of-mind return policy was not recorded for this purchase.</p>
      ) : policy.terms.change_of_mind_enabled ? (
        <>
          <p>
            Change-of-mind returns may be requested within {policy.terms.window_days} days after
            verified receipt.{' '}
            {policy.terms.buyer_pays_return
              ? 'The buyer pays return shipping.'
              : 'The store pays return shipping.'}{' '}
            The original delivery charge is retained.
          </p>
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
      ) : (
        <p>This store does not offer change-of-mind returns under this purchase’s policy.</p>
      )}
      {policy?.refund_fees && (
        <p>
          For voluntary cancellations or approved change-of-mind returns, non-refundable Payluk
          processing charges (currently 2%) and any MartsPlaza commission already collected are
          retained. Standard commission is 5% of the agreed item price before promotional discounts;
          waived or uncollected commission is not deducted. You will see and confirm the exact
          breakdown before a fee-bearing refund proceeds. Refunds go to your Payluk-held buyer
          wallet; bank withdrawals are separate, with a ₦1,000 minimum bank amount plus a disclosed
          withdrawal fee.{' '}
          <Link href="/refund-policy" className={styles.link}>
            Read the refund policy
          </Link>
          .
        </p>
      )}
      <p>
        Faulty, incorrect, damaged or misdescribed goods remain protected. Later store-policy
        changes do not alter this purchase’s agreed terms.
      </p>
    </section>
  );
}
