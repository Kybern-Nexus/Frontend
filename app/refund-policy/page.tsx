import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = { title: 'Returns and refunds | MartsPlaza' };
export default function RefundPolicyPage() {
  return (
    <main className="mx-auto max-w-3xl space-y-6 px-5 py-10">
      <h1 className="text-3xl font-bold">Returns and refunds</h1>
      <p>
        MartsPlaza is a product of Kybern Nexus Limited. These terms apply to purchases that
        disclose this refund policy at checkout. Existing purchases keep their recorded terms.
      </p>
      <h2 className="text-xl font-semibold">Your store’s return policy</h2>
      <p>
        Each merchant decides whether to accept change-of-mind returns. Check the store’s policy
        before paying, including its return window, product conditions and return-shipping rules. A
        store that does not accept change-of-mind returns still remains responsible for faulty,
        damaged, incorrect, misdescribed or undelivered goods.
      </p>
      <h2 className="text-xl font-semibold">Voluntary cancellations and change-of-mind returns</h2>
      <p>
        The refund breakdown shows the approved amount, the non-refundable payment processing charge
        (currently 2% on its applicable payment basis), and any MartsPlaza commission already
        collected for the refunded items. Standard MartsPlaza commission is 5% of the agreed
        merchandise price before promotional discounts, excluding delivery. Waived or uncollected
        commission is not retained. Exact charges use the original sale and collection records,
        rather than a blanket percentage.
      </p>
      <p>
        For a ₦10,000 item with no promotion, tax or delivery: if payment processing retains ₦200
        and MartsPlaza has collected ₦500, the wallet refund is ₦9,300. If the commission has not
        been collected, it is ₦9,800. You must review and confirm the exact retained charges before
        a fee-bearing refund proceeds. Refusing a breakdown does not waive your right to raise a
        dispute.
      </p>
      <h2 className="text-xl font-semibold">Delivery and protected refunds</h2>
      <p>
        Pre-dispatch cancellations include the canceled items’ allocated prepaid delivery share.
        Original delivery is normally retained for change-of-mind returns. Seller-fault remedies
        remain protected; voluntary-return deductions do not automatically apply to them. Return
        shipping follows the store’s disclosed voluntary-return terms, or the responsible seller for
        faulty or incorrect goods.
      </p>
      <h2 className="text-xl font-semibold">Where refunds go</h2>
      <p>
        Confirmed refunds are credited to your protected MartsPlaza buyer wallet, separately from
        pending amounts. A bank withdrawal is a separate request. The minimum bank amount is ₦1,000
        plus the quoted withdrawal charge. The charge, bank amount and total wallet debit are shown
        before you confirm. Smaller balances remain in the wallet until withdrawal requirements are
        met.
      </p>
      <h2 className="text-xl font-semibold">Optional same-store refund credit</h2>
      <p>
        If the seller owes a protected refund top-up smaller than our payment partner’s transfer
        minimum, you can leave it pending or explicitly accept that exact amount as credit owed by
        the same seller. It is separate from buyer wallet cash and has no automatic expiry. You
        choose how much to apply at a future checkout. It is reserved when you submit the order,
        consumed only after confirmed payment, and released after a confirmed failure or
        cancellation. An uncertain payment keeps its credit reserved until resolved.
      </p>
      <p>
        The remaining cash merchandise amount must meet the provider’s minimum, currently ₦1,000. A
        ₦1,000 purchase minus ₦200 credit leaves an unsupported ₦800; a ₦1,200 purchase minus ₦200
        leaves ₦1,000. You can change your basket or leave the credit unused. A later refund returns
        the actual eligible cash amount and restores used credit separately, without counting it
        twice as wallet cash. A store’s closure or ownership change does not erase the original
        seller’s debt; redemption may require review.
      </p>
      <h2 className="text-xl font-semibold">Refund records and privacy</h2>
      <p>
        We keep the purchase terms, approved refund scope, fee breakdown, confirmation and provider
        evidence needed to process and reconcile your refund. Bank details are encrypted and masked
        in screens; merchants do not receive your full refund bank details. Bank or payment
        information is shared with the payment partner as needed for your requested financial
        service. These disclosures must also form part of the platform’s complete privacy notice
        before launch.
      </p>
      <Link className="underline" href="/">
        Return to MartsPlaza
      </Link>
    </main>
  );
}
