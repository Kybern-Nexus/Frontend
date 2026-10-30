import styles from './checkout.module.css';

export type ReturnReadinessData = {
  source: 'human_decision' | 'mutual_agreement' | null;
  outcome_ready: boolean;
  blockers: string[];
  items: {
    item_id: string;
    product_name: string;
    variant_name: string;
    quantity: string;
    unit_name: string;
    stage:
      | 'awaiting_outcome'
      | 'outcome_review_pending'
      | 'return_arrangements_pending'
      | 'refund_processing_pending'
      | 'refund_completed'
      | 'no_refund_agreed'
      | 'review_terms'
      | 'awaiting_return'
      | 'awaiting_seller_confirmation'
      | 'problem_reported';
    return_required: boolean | null;
  }[];
};
const stages = {
  awaiting_outcome: 'Waiting for an agreed outcome',
  outcome_review_pending: 'Outcome awaiting review',
  return_arrangements_pending: 'Return arrangements pending',
  refund_processing_pending: 'Return waived · refund processing pending',
  refund_completed: 'Refund completed',
  no_refund_agreed: 'Keep items · no refund agreed',
  review_terms: 'Review return instructions',
  awaiting_return: 'Return instructions agreed · awaiting returned goods',
  awaiting_seller_confirmation: 'Return delivery verified · seller check pending',
  problem_reported: 'Return problem reported · affected funds remain held',
};
const blockers: Record<string, string> = {
  review_window: 'The human decision’s 48-hour review window is still open.',
  review_requested: 'Support needs to assess the review request.',
  under_review: 'Support is reviewing new evidence or context.',
  awaiting_support: 'Support has been requested after the agreement.',
  financial_review_required: 'The affected proceeds need financial review.',
  outcome_scope_review: 'The affected items need an outcome check.',
  outcome_required: 'An agreed outcome is needed first.',
};
export default function ReturnReadiness({ data }: { data: ReturnReadinessData }) {
  if (!data.source) return null;
  return (
    <section aria-label="Return and refund progress" className={styles.notice}>
      <h3 className="font-bold">Return and refund progress</h3>
      {data.blockers.map((blocker) => (
        <p key={blocker}>{blockers[blocker] ?? 'The outcome needs review before proceeding.'}</p>
      ))}
      <ul>
        {data.items.map((item) => (
          <li key={item.item_id}>
            {item.product_name} · {item.variant_name} · {item.quantity} {item.unit_name}:{' '}
            <strong>{stages[item.stage]}</strong>
          </li>
        ))}
      </ul>
      {!data.outcome_ready ? (
        <p>Wait for the outcome review before arranging a return.</p>
      ) : data.items.some((item) => item.return_required) ? (
        <>
          <p>
            Return instructions are not agreed yet. Keep the affected items until the return
            arrangements are confirmed.
          </p>
          <p>
            The seller’s three-day confirmation window starts after verified return delivery, not
            after a message or photo.
          </p>
        </>
      ) : null}
      <p>
        No refund, release of funds or stock restoration is confirmed here. Keep bank details out of
        case messages.
      </p>
    </section>
  );
}
