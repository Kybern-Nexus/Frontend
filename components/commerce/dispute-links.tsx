import Link from 'next/link';

export type DisputeLink = {
  id: string;
  reference: string;
  order_id: string;
  order_reference: string;
  state: string;
};
export default function DisputeLinks({
  items,
  merchant,
}: {
  items?: DisputeLink[];
  merchant: boolean;
}) {
  if (!items?.length) return null;
  return (
    <aside
      aria-label="Linked item disputes"
      className="m-4 space-y-2 rounded-xl border border-[var(--line)] bg-[var(--surface)] p-4 text-sm"
    >
      <h2 className="font-bold">Item problems and support</h2>
      <p>
        Formal case actions and protected quantities are recorded on the order. Messages in this
        store conversation do not resolve a case.
      </p>
      {items.map((item) => (
        <p key={item.id}>
          <Link
            className="underline"
            href={`${merchant ? '/seller' : ''}/orders/${item.order_id}#dispute-${item.id}`}
          >
            {item.reference} · Order {item.order_reference}
          </Link>
          {' · '}
          {['review_window', 'review_requested', 'under_review', 'decision_ready'].includes(
            item.state
          )
            ? 'Human decision and review'
            : item.state === 'resolution_agreed'
              ? 'Resolution agreed · processing pending'
              : item.state === 'awaiting_support'
                ? 'Awaiting support'
                : 'Open discussion'}
        </p>
      ))}
    </aside>
  );
}
