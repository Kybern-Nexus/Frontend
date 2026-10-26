# MartsPlaza design system — construction specification

Direction A. This specifies the next build; it is not a completed Figma component library.

## Foundation contract

Use the existing MP Primitives, MP Color and MP Spacing & Radius collections. Semantic colors alias primitives. Bind fills, strokes, spacing, padding and radii to the matching variables. Use the existing six MP typography styles in Plus Jakarta Sans. New CSS names in the token export are proposals for frontend reconciliation.

Use component text properties for labels and content, Boolean properties for optional content, and instance swaps for icons. Keep variant matrices under 30 combinations by separating families. Do not create a variant for every icon or every product. Reusable product cards, offers, timelines and money summaries should appear as instances in screens.

## Component inventory

| Family                    | Properties and variants                                                                        | Required behavior                                                                                           |
| ------------------------- | ---------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| Button                    | Primary, secondary, ghost, destructive; medium/large; default, hover, focus, disabled, pending | 44 px minimum target; pending label describes action; prevent duplicate activation; visible focus ring.     |
| Icon button               | Icon instance swap; label; default/hover/focus/disabled                                        | Accessible name; tooltip where useful; no icon-only financial commitment.                                   |
| Text field                | Label, value, help, error; default/focus/filled/error/disabled/read-only                       | Persistent label; error adjacent and announced; keyboard/input mode appropriate to content.                 |
| Search field              | Marketplace/store scope; query; idle/loading/error                                             | Scope is explicit. Store search never widens automatically. Clear and submit are separate actions.          |
| Select / combobox         | Label, selected value, options, help, error                                                    | Keyboard navigation, empty search state and chosen value preserved.                                         |
| Checkbox / radio / switch | Label, description; on/off/mixed; focus/error/disabled                                         | Radio chooses one option; switch applies a reversible setting; explain settings with consequences.          |
| Quantity control          | Unit, value, minimum, increment; valid/error/unavailable                                       | Decimal measured goods; whole counted items; explicit price basis and conversion facts.                     |
| Variant picker            | Size/color/attribute; selected/unavailable/focus                                               | Sold-out variant cannot be bought. Alternative requires selection. Never substitute silently.               |
| Chip / filter pill        | Label, count; selected/unselected/removable                                                    | Label selection and removable state; minimum target size includes surrounding hit area.                     |
| Badge                     | Neutral, success, warning, danger, info; label/icon                                            | Exact meaning: identity verification does not imply verified goods, location or business.                   |
| Presence                  | Merchant availability, Marts availability, physical hours                                      | Three separate facts; closed physical shop need not mean online selling unavailable.                        |
| Avatar / store identity   | Image/fallback; store name; optional identity badge                                            | Store link opens exclusive storefront; preserve safe fallback.                                              |
| Marketplace navigation    | Active area, search, cart count, account entry                                                 | Desktop/mobile variants; clear return/back behavior and guest entry.                                        |
| Store navigation          | Store identity, local search/categories, marketplace exit                                      | Merchant-exclusive content; labelled “Explore MartsPlaza” exit.                                             |
| Merchant navigation       | Active area, urgent count, workspace label                                                     | Owner-only workspace; urgent decisions and paid orders have priority.                                       |
| Product card              | Image, name, asking price/basis, store, negotiability, likes/save                              | Likes public, saves private. Neither secures stock nor fixes a price. Sponsored label when applicable.      |
| Product gallery           | Cover, thumbnails, optional video; loading/error                                               | Correct aspect ratio, alt text, restrained loading and useful full-detail view.                             |
| Review thread             | Rating, original text, verified purchase, photo, merchant reply, follow-up                     | Product/store reviews distinct. Preserve original review and do not block honest feedback.                  |
| Conversation message      | Buyer/merchant/Marts; text/time; sending/sent/failed                                           | Explicit automated attribution; stable retry identity and store relationship context.                       |
| Control banner            | Marts, seller takeover, manual lock, return, unavailable                                       | Show controller honestly. Inactivity does not authorize an exception.                                       |
| Offer card                | Product, variant, quantity/unit, amount, issuer, terms, expiry                                 | Active/expired/superseded/invalidated. Historical cards cannot accept stale terms.                          |
| Deal summary              | Authoritative terms, unresolved delivery, price validity, stock policy                         | Explicit acceptance; agreement is separate from payment. Handle stale/failed submission.                    |
| Seller review             | Request, consent, scope, status, response                                                      | Obtain consent to wait; allow withdrawal; last valid offer remains separate; no implied stock reservation.  |
| Seller exception          | Buyer/selection, amount, conditions, approval expiry                                           | Confirm exact scope explicitly; chat wording alone does not grant authority.                                |
| Cart store group          | Merchant, lines, agreement links, totals, checkout                                             | Per-store checkout/payment; other store groups remain.                                                      |
| Money summary             | Goods, delivery, fees, discounts, totals                                                       | Exact NGN/kobo; distinguish illustrative fees and unresolved provider terms.                                |
| Fulfilment option         | Delivery/pickup, cost, timeframe, serviceability                                               | Pickup needs store location, no delivery address. Do not invent quote or ETA.                               |
| Payment state             | Initiating/pending/confirmed/failed/unknown                                                    | Browser return is not proof of success. Unknown state offers check status, not blind repay.                 |
| Order item                | Snapshot, quantity, fulfilment, dispute/cancel eligibility                                     | Select affected quantities independently; unaffected items can progress.                                    |
| Timeline / deadline       | Event, timestamp, status, next action                                                          | Offer, reservation, pickup, confirmation and review clocks stay distinct. Local exact date/time.            |
| Handover code             | Masked/revealed/verified/invalid/expired                                                       | Share at physical handover. Verification is not quality approval or immediate automatic release.            |
| Proceeds card             | Pending/available/disputed/payout processing                                                   | Only eligible available proceeds enter payout; show KYC/bank verification gates.                            |
| Dispute card              | Item quantities, reason, hold, evidence, escalation/review                                     | Formal action establishes case/hold. Casual chat cannot move funds or close case.                           |
| Evidence upload           | Selected/uploading/uploaded/failed; file metadata                                              | Private access, retry, removal before submission, clear format/size constraints once decided.               |
| Secure bank form          | Bank/account, resolved name, confirmation                                                      | Separate from chat; name resolution must succeed before explicit confirmation.                              |
| Notifications             | Read/unread, category, deep link, action validity                                              | Channels: in-app/push/email. Notification delivery never determines financial success or extends deadlines. |
| Dialog / drawer           | Title/body/actions; destructive/standard; submitting/error                                     | Focus trap/return, escape behavior, clear consequential action and recovery.                                |
| Feedback                  | Inline alert, toast, empty state, skeleton, offline/reconnect                                  | Toast does not replace persistent critical status. Recovery preserves safe user input.                      |
| Pagination / load more    | Current range, next/previous; loading/error                                                    | Bounded feed/history, keyboard access and navigation-state preservation.                                    |
| Table / list row          | Selection, sort, value/status/actions                                                          | Responsive card equivalent for merchant mobile tasks; scoped financial controls.                            |

## Interaction acceptance

Every interactive family includes keyboard/focus, disabled, pending, validation and recovery behavior where applicable. Focus treatment must remain visible against warm paper, white and dark surfaces. Error states include a textual message. Prevent repeated financial commands without trapping a user in an unresolvable spinner.

Component definitions must expose editable content, retain native layout and bind tokens. Do not flatten complete UI into images. Record component IDs and property keys in the state ledger after creation. Perform a visual check of each coherent component board before composing dependent screens.

## Critical states to prototype

1. Guest storefront negotiation → lightweight registration → preserved deal/cart.
2. Store search empty → explicit marketplace search.
3. Seller takeover while Marts work is pending → no competing offer.
4. Expired offer vs separate reservation expiry → distinct copy/actions.
5. Cart with two stores → pay one store, retain the other.
6. Payment result unknown → recover verified status without a duplicate payment.
7. One item disputed → affected proceeds held, other items continue normally.
8. Pending KYC → setup permitted, payout eligibility explained accurately.
9. Cancellation before dispatch → pause affected items; buyer can cancel without seller veto.
10. Support review → affected funds held until applicable decision/return conditions permit movement.

## Remaining product decisions

Financial partner/stock-payment protocol, fees and partial allocations; delivery serviceability and code fallback; deadline notice semantics; food return policies; review eligibility; guest/social registration methods; support roles/appeals; production notification providers. Wireframe their branches without inventing settled financial promises.
