# Merchant reporting: backend requirements

Approved design expansion, 23 October 2026. Reviewed backend development aa95171c4a7ef58c5783774df19a71dbeaf4ad4c. This is a proposed contract, not implemented endpoints.

| Area                 | Required authoritative data / behavior                                                                                                                                                                                                    |
| -------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Proceeds             | Currency and integer minor-unit totals: available, pending release, disputed/held and payout processing. Item/quantity-level allocations, adjustments/refunds/fees and reconciliation. No double-counting requested payouts in available. |
| Payouts              | Verified merchant identity and bank beneficiary, allowable limits/fees, idempotent payout command, partner reference and status. Server revalidates balance/eligibility; UI must not trust displayed totals.                              |
| Sales                | Merchant-owned paid goods value, paid order count, average order value, daily buckets and explicit timezone/range. Define gross/net and refund accounting. Current design shows paid goods value, not net revenue or funds available.     |
| Order queues         | Owner-scoped paid orders filtered by fulfilment/dispatch/receipt/dispute state, pagination, accurate counts, item-level pending/held allocation and buyer-safe details.                                                                   |
| Products             | Merchant-scoped ranked goods value/quantity in the selected range, catalog identifiers, historical product names and archived/deleted-product handling.                                                                                   |
| Export               | Export same filtered figures and definitions; explicit fields/currency/timezone; protect CSV text cells and authorize merchant ownership.                                                                                                 |
| Conversation reviews | Owner-scoped pending decisions and conversation links, paginated counts and state. No fabricated unread counts. Existing per-conversation detail is insufficient to imply an aggregate review dashboard exists.                           |

Current useful contracts: StoreUpdateRequest fields for availability; catalog merchant listings, variants and movements; conversation list/detail/policies. Existing order routes and wallet credit manager are not a complete merchant analytics/partner-payout API. Admin overview routes must not be repurposed as merchant reporting without a new authorized contract.

The browser prototype uses one labelled six-order sample dataset across overview, chart, balances, queues and details. Sample payouts only update reporting-demo browser state. It does not contact financial partners, export real customer records or change operational order states. Historical reports must use server records and not current catalog prices. Request schema review remains mandatory before implementing the proposed production APIs.
