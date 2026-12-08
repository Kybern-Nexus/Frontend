# Staff session compatibility amendment (2026-12-07)

Retain the support card/notice/form theme and assigned-case controls. The support
page signs in invited staff through dedicated admin authentication, with private
staff CSRF and server logout. Ordinary marketplace login must not gate or refresh
staff access. Keep failed logout explicit; no local success or demo authority.

# Approved MartsPlaza UI reference

## Waitlist benefit and pending rebate amendment (2026-12-07)

Expose the existing MerchantBenefits card inside merchant proceeds using the
existing card/InlineAlert foundation. Both original waitlist roles may qualify
after verified merchant email and one-time store activation. Show expiry and
pending/review rebate amounts separately; never add a pending rebate to available
proceeds or claim payment before provider credit. API amounts remain exact strings.
The old “payments unavailable” copy is obsolete; automatic company-funded rebate
execution remains incomplete pending its supported provider transfer contract.

## Merchant-confirmed shipping defaults (2026-12-06)

Retain the existing shipping-settings cards and shared CustomSelect controls.
Delivery uses explicit variant profiles or merchant-selected defaults for the same
quantity kind/base unit. The form must never promise an invented automatic box.
Expose one named default per basis, show missing delivery setup, preserve bulk
assignment, and explain mass-unit corrections before saving legacy settings.
These are functional corrections to the approved layout, not a replacement design.

## Courier delivery review amendment (2026-12-06)

Preserve the existing order timeline, receipt form, dispute controls and merchant
proceeds cards. Consume `carrier_delivery_reported` separately from
`handover_verified`: courier delivery enables explicit buyer receipt/dispute, but
never confirms receipt or starts a local release countdown. Explain the seller-
initiated Payluk notification/24-hour response process; display no deadline without
provider-confirmed notification evidence. Rider-code integration is pending
Shipbubble confirmation. The backend carrier-delivery receipt policy governs.

## Payluk owner amendment (2026-11-26)

Backend's meeting-confirmation record governs the adopted seller-requested
Payluk notification/24-hour response process and retained collected commission.
Preserve the approved order/proceeds/refund components while consuming the
revised API states. Delivery alone must not start a local release countdown.
On seller-fault refunds the buyer still sees the full approved entitlement;
retained processing/company charges are seller-funded. Original-fee and approved after-release cash refunds now extend the existing merchant proceeds cards
with exact fee review and the shared confirmation dialog; buyer wallet balances
show any reconciliation hold. A refund still being verified shows its status and
refreshes until fee review is available; it does not present a premature payment
button. The existing merchant proceeds card and shared confirmation dialog remain
the functional/visual foundation. Local waitlist waiver remains implementation work; existing accepted
credit must not be paid twice. These policy notes do not claim the UI/runtime
changes have already been implemented or that another screen design is approved.

The functional notes below are dated design/implementation history, not a second
readiness register. Backend `docs/implementation/status.md` and its current
review evidence control completion. Later owner policy and explicit amendments
supersede earlier test-only, fee, KYC or unfinished-module descriptions.

## Merchant bank-only launch policy (2026-11-24)

The owner-approved Payluk bank-only policy changes copy and truthful statuses in
`MerchantVerification`, `MerchantBankSetup` and merchant proceeds. The existing
2026-10-24 handoff's merchant-verification/payout cards and styles are preserved.
Bank confirmation is complete when current provider resolution and merchant
consent exist; it never displays identity or business approval. Business/CAC
verification is labelled as later scope and does not gate initial withdrawals.
No BVN/NIN/document input or new verification badge is introduced.

## Merchant payout fee review (2026-11-24)

The merchant proceeds screen retains the card, notice, bank-mask and explicit
review patterns inspected in the 2026-10-24 handoff's
`prototype/merchant-payouts.js`. Its functional extension displays actual API
bank amount, provider fee, total debit and expiry before acknowledgement and
confirmation. It removes the assumed-zero fee and maximum shortcut. Adjusting
the amount requires a new quote. No new standalone design approval is claimed.
TypeScript, focused lint and the Vinext production build were validated;
provider-backed browser acceptance remains separate.

## Buyer refund wallet extension (2026-11-18)

The buyer wallet reuses the existing checkout shell, financial cards, notice,
form and explicit-acknowledgement patterns described below. Checkout/order
refund screens explain wallet credit versus bank withdrawal. Only verified API
amounts populate balances; pending money is separate. Bank labels use account
names, bank names and masked digits. There is no dedicated approved wallet
prototype screen, so this is a functional extension of existing financial
patterns, not a claim of a separately approved design. TypeScript, focused lint
and production build pass; provider-backed browser acceptance remains item 5.

T-05 refund and return-policy controls reuse the inspected handover
`prototype/merchant-cases.js` and `prototype/merchant-fulfilment.js` card, notice,
named-item and explicit-acknowledgement patterns with live endpoints. Bank-name
resolution follows `implementation-notes/MERCHANT-VERIFICATION-DESIGN.md`:
resolution and explicit confirmation are separate; neither implies a bank refund
or a verified-store badge. Bank/stock controls passed final real-API browser acceptance (E-T05-004): five journeys, including private account confirmation, verified refund completion and inspected stock restoration. Live provider acceptance remains separate.

Use the product owner's interactive design preview as the visual reference for
UI work: <https://martsplaza-design-preview.cuddlymochi19.chatgpt.site>

The integration review on 2026-10-24 used Sites version **41**, source commit
`3195cd56e4e05857af720120fc2307a3800d781d`. The owner supplied this URL after the
other chat's `/workspace/martsplaza-prototype/`, `/workspace/MartsPlaza-brand-kit/`
and `/workspace/MartsPlaza-product-and-design-brief.md` were confirmed absent
from this execution environment. The preview was read through the owner's
connected Sites account. Its audience and publication were not changed.

Preserve the supplied layout, semantic light/dark tokens, typography, logos,
responsive structure and interaction patterns for each screen implemented. The
reference files inspected include `social-feed.js`, `auth-flow.js`,
`merchant-flows.js`, `storefront.js`, `product-detail.js` and their stylesheets.
`public/assets/design-header-logo.svg` comes from its `assets/logo.svg`.

Prototype sample stores, fabricated counts, verification badges, balances,
ratings, time labels and successful demo actions are presentation data, not API
contracts. Production screens must use the existing API and display real loading,
empty, unavailable and error states. Preserve HTTP-only cookie sessions, CSRF,
private negotiation boundaries and exact server quotes. Internal identifiers
remain in transport/routes/keys, never in user labels or fallbacks.

Before future UI work, inspect the applicable approved screen and record the
reference version used. When a newly approved version or screen is supplied,
update this record. Do not copy prototype-only payment, delivery or financial
behavior into the application as if those integrations were complete.

Current scope: auth, store setup, feed, store/product navigation, and the reviewed
merchant dashboard, inventory and product editor. Canonical routes are `/`,
`/seller`, `/inventory`, `/add-product`, `/messages`, `/store/[storeId]` and
`/product/[productId]`. Legacy marketplace/store/conversation aliases redirect
to their canonical screens. Product editing reuses the live versioned catalog
controls; creation persists variants, selling units, opening stock and managed
cover media before optional publication. Inventory and merchant availability
use API state, with no local demo-record fallback. Financial dashboard reporting
remains explicitly unavailable pending its integrations.
Orders, notifications, global like counts, verified reviews, recommendation and
location ranking require their tracked APIs; do not invent responses. Likes and
saves currently stay on this device and are labelled accordingly. This review
does not claim every prototype screen has been implemented.

## Cart and checkout review (2026-10-25)

The cart and checkout review now follow the approved version 41 `checkout-ui.js`
and `checkout-ui.css`: store-grouped cards, two-column desktop layout, receiving
options, sticky clarity/order summary, semantic theme tokens and mobile layout.
Listed quantities can be updated through the versioned cart API; accepted deal
quantities stay fixed. Recipient details, fulfilment choices and availability
checks use actual APIs. These remain nonpayable checkout reviews pending the
tracked financial/provider dependencies; no sample payment success is enabled.
Private cart and review routes use no-index metadata.

## Product detail (2026-10-25)

The live product route now follows version 41 `product-detail.js/css`: responsive
photo/purchase columns, actual merchant identity, options/measures/quantity,
description and measurement sections, store-only related products and search, managed cover
enlargement and device saves. Server quotes govern cart and Marts actions;
stale/error quotes are not purchase authority. The existing cover-only media API
is respected; multi-photo galleries, verified reviews and sample badges are not
represented as completed capabilities.

## Discovery and gallery completion (2026-10-26)

Version 41 feed, search, account preferences, merchant flows and media references
now drive optional discovery interests/location, explicit nearby controls and
merchant location facts. Actual preference and discovery APIs provide consent,
reset and bounded personalization; store search remains exclusive. Likes/saves
still have device-local UI state, with separate private activity signals only
when signed-in personalization is enabled. Global counts and verified reviews
remain future work. The managed gallery now supports real photo upload, cover,
ordering, removal and enlargement; the historical cover-only limitation above
is superseded. Backend E-E01-002 records completion and verification boundaries.

## Repository handover and feed-card correction (2026-10-26)

The owner supplied `MartsPlaza-design-handoff-2026-10-24/` in frontend development
commit `3d354c9`. Its manifest identifies source
`ab5923a176a330c1ee046b9f8a39c5c6b35e8c15`; use this local handover for subsequent
screen work, with the shared preview as supporting reference. Inspect START-HERE,
the applicable prototype code/styles and brand specifications. Prototype JS stays
reference-only and is excluded from application lint; it is not copied into the
runtime bundle or used as live account/payment state.

The corrected live product panel groups outlined Talk price and primary cart
controls beside the product price/name, wrapping at mobile widths. Measured or
multi-option products route to actual product selection; simple count selections
use the real cart API. Trusted gallery photos now populate feed carousels. The
negotiation modal loads on demand and quote fetching starts near the viewport;
managed responsive image derivatives remain in use. Sample reviews, badges and
like counts are not substituted for unavailable APIs.

## Merchant promotion review settings (2026-10-26)

The local 2026-10-24 handover (prototype source
`ab5923a176a330c1ee046b9f8a39c5c6b35e8c15`) has no dedicated promotion screen.
`/promotions` reuses the merchant dashboard layout, semantic form tokens and named
product selection. Cart opt-in and checkout discount rows reuse existing checkout
styles. This is a functional extension of the approved patterns, not a claim of
an exact standalone design match. Settings and preview amounts come from the
commerce API; unknown fees keep payment unavailable.

## Buyer unpaid orders and local checkout completion (2026-10-26)

The same local handover's `buyer-orders.js/.css` and checkout summary layouts
now underpin `/orders`, `/orders/[orderId]` and explicit unpaid submission from a
checkout review. Header, footer and feed-rail order navigation now open the real
API-backed history. Cards, search/filter controls, summary columns and mobile
wrapping follow those patterns. Paid progress, receipt codes, sample order actions,
ratings, refunds and payouts are excluded until their own real modules exist.
Supported states are unpaid, cancelled and expired; no sample data is loaded.
Product previews use a neutral package placeholder where the saved checkout
snapshot has no image; fabricated product photography is not substituted.

The new controls recheck current server authority, require explicit unpaid
acknowledgment, preserve CSRF/cookies and show failed requests honestly. The
customer-facing `MP-…` order reference is a dedicated public number; internal IDs
remain only in transport, paths and keys. Order availability checks are not stock
holds or payment authority. Exact backend limits and deferred provider acceptance
are recorded in Backend C-01 completion evidence.

## C-02 reservation and payment coordination (2026-10-26)

Accepted deal cards and real order detail reuse the same approved handover,
semantic tokens and responsive summary structure. Reservation policy consent,
actual deadlines, named items and server-backed payment/recovery states replace
blanket payment-only copy. Unknown/provider-unavailable states remain explicit;
there is no sample paid progress, wallet balance or payment-success button.
Consumed holds are labelled allocated after confirmation. Internal IDs stay in
transport only. The browser flow verifies actual stock, owned checkout,
cancellation and non-revival of an accepted deal at mobile/desktop widths.

## T-02 first buyer timeline slice (2026-10-26)

The same local handover's `buyer-orders.js`, `merchant-fulfilment.js` and semantic
card/timeline patterns guide the paid order timeline. Actual API payment,
packing and seller-recorded dispatch events are shown with dates; sample
fulfilled stages, maps, proof codes and release states are not substituted.
The original preparation/dispatch deadline remains visible; a paid order no
longer shows a fresh payment deadline. Pickup notification, verified handover
and financial-release states remain unavailable until their owning workflows
exist. Public merchant action UI/API is the next slice, not claimed here.

## T-02 merchant queue and action boundary

The local handover's `merchant-fulfilment.js`, merchant order queue and semantic
card/timeline patterns now underpin `/seller/orders` and its order detail. Selection
checks, optional carrier/tracking inputs, handover-to-carrier acknowledgment,
summary, activity and responsive columns use real owned API records. The buyer's
handover proof is not collected by this dispatch form. Public order references and
product/customer names replace prototype/raw identifiers. No sample financial
balances, tracking claims, pickup notices or verified receipt are fabricated.

## T-02 readiness, deadline decisions and handover (2026-10-27)

The same handover's `pickup-ui.js` guides collection readiness, visible deadlines
and the private handover card. Buyer and merchant orders now consume the real
lifecycle API: merchant-ready, explicit buyer notice acknowledgment/seven-day
collection clock, final-48-hour in-app reminder, proposed deadline/accept/decline,
overdue cancellation/refund-execution requests and buyer-held physical proof.
Codes appear only through an explicit private request and disappear on
backgrounding/expiry; the merchant's separate handover form verifies them at
physical receipt. Invalid proofs, stale revisions and pending execution remain
honest errors/statuses. Physical handover displays its confirmation-review window,
never quality acceptance or automatic money release. GIGL and evidenced external
notifications/refund execution remain deferred to their named owning workflows.

## Seller dashboard and merchant workspace layout alignment (2026-10-27)

The seller dashboard at `/seller` has been updated to achieve full parity with
the approved prototype handoff (`merchant-dashboard.js` and `styles.css`):

1. **Merchant workspace layout**: Embedded the persistent `205px` left sidebar
   with store identity badge, active Overview link, and full merchant navigation
   (Store setup, Products & stock, Conversations, Orders, Pickup orders, Order issues,
   Marts settings, Proceeds, Bank & verification, Notifications, Help & support, and View storefront).
2. **Store card**: Status pills (`Store active`, `You’re available/away`, `Online orders enabled/paused`)
   and a compact `Manage availability` button.
3. **Availability modal**: Replaced the previous inline form with an accessible modal dialog
   to update presence and order acceptance via API without disrupting the dashboard structure.
4. **Verification prompt**: Restored the prominent payout readiness card with shield icon,
   private payout eligibility summary (unavailable until authoritative checks exist), and `Manage verification →` link.
5. **Reporting notice & money cards grid**: Restored the approved reporting disclaimer and
   four-card grid (featuring the dark olive `Available to withdraw` card with lime arrow,
   alongside `Pending proceeds`, `Payouts processing`, and `Disputed / held`).
6. **Sales performance & order queues**: Restored the SVG performance trend chart with a clearly bounded recent-order reporting window,
   along with order queues (Awaiting fulfilment, In progress, Disputed) and catalog health summaries.
7. **Workspace sidebar persistence across all seller views**: Lifted the persistent sidebar into
   `MerchantWorkspaceShell` inside `app/(seller)/layout.tsx` so all seller routes (`/seller`, `/inventory`,
   `/seller/orders`, `/create-store`, `/add-product`, `/selling-preferences`, `/seller/payouts`, `/seller/verification`)
   maintain the persistent sidebar, route-aware active state highlighting, and approved design styling.

## T-03 item receipt confirmation boundary (2026-10-27)

The approved buyer-order receipt prompt and pickup handover separation guide an
item-level confirmation card on the real order detail. Named lines show ordered,
already confirmed and remaining quantities from the API. Buyers explicitly select
received lines and acknowledge satisfactory physical receipt before submitting
those exact remaining quantities. Verified handover stays separate from receipt
confirmation. Uncertain submissions keep a stable command identity for retry and
refresh current order data; successful confirmation never fabricates a payout,
refund, dispute resolution or money release. Known dispute/custody integration
blockers are rendered in plain language. The existing card palette, responsive
spacing, field labels and pending/error states are preserved.

Recorded release quantities now come from immutable release facts in the API.
The same card distinguishes a full recorded release, a partial recorded release
and pending release. These messages refer to eligible partner proceeds; bank
payout remains separate and is never inferred from receipt or handover. Backend
source and adapter gates stay disabled until the required integrations exist.

## T-03 proceeds, payout history and partial receipt (2026-10-28)

The handoff's `app.js` proceeds screen and `merchant-payouts.js` cards/history
inform canonical `/seller/payouts` (with `/seller/proceeds` redirecting there) and the dashboard's real proceeds overview. Named
balances, verification unavailability, provider-quoted amounts, public payout
references, pagination and review flags use owned API records. Prototype sample
balances, fabricated verification, local payout creation and fake bank outcomes
are excluded. Withdrawal controls remain disabled until accepted financial
integrations exist. Read failures hide stale balances/history instead of showing
cached financial success. Cards use the approved palette, typography and
responsive layout.

The receipt card now accepts an exact checked quantity up to the remaining
amount. Decimal arithmetic stays exact; acknowledgment resets when a selection
or quantity changes. The server also enforces physical whole-item constraints.

## Development integration review (2026-10-28)

The approved development workspace remains the visual source. Private proceeds
use exact string-kobo amounts and authoritative payout eligibility; store badges
do not confer financial approval. Dashboard reporting names its latest-20-order
window, retains individual product quantities and hides unavailable totals.
Pickup queues filter on the server before pagination. Support and unread badges
do not invent capabilities absent from the API.

Stock movement uncertainty preserves the complete command and idempotency key;
retry cannot duplicate a completed movement. Conversation controls reflect the
selected negotiation, retain selling priorities and exact large-order thresholds,
and link to structured offers. The deal modal displays a server-bound summary
before acknowledgment, distinguishes payment-only stock security, and retries
cart addition without repeating acceptance after a confirmed deal.

Feed action wording is behavioral: **Choose options** opens the product selector
for measured/multiple-option items; **Add to cart** submits the actual cart write
for a complete selection. Navigation must never masquerade as adding an item.

Review rule: when a label, action or state clearly contradicts its intended
behavior, correct the implementation and retain behavioral test assertions.
Ask the product owner when intent is ambiguous; do not merely adapt tests to
make an obvious mismatch pass.

The negotiation assistant is **Marts**, part of MartsPlaza. PricePal is its former name; all visible assistant attribution, controls and metadata use Marts.

Closing or accepting a product negotiation does not close the buyer–store
conversation. Both composers send new messages outside the closed negotiation,
explain the context, retain its history and disable its control actions. A new
negotiation requires explicit product selection; follow-up chat never reopens
the old deal or creates new price authority.

## T-04 first cancellation slice (2026-10-28)

The approved handoff's buyer cancellation choices guide the order-detail action
card: select named paid items and exact quantities, give a reason, acknowledge
that this does not send a refund, then choose **Cancel selected items now** or
**Let the seller respond**. The original 24-hour deadline and early-cancel control
are explicit. An uncertain response retains the same command and disabled fields
for safe retry. Owned merchant details show the request and pause fulfilment.

At this initial slice the whole-store-order shipment paused as a unit. The final
remaining-packing section below supersedes that limitation. The UI does not
simulate a refund, stock restoration, notification delivery or support decision.
This section records the initial cancellation slice; the follow-up below adds revised deals and private case discussion.
Payment and physical handover alone do not render an order as completed.

## T-04 revised prices and private item cases (2026-10-28)

Reuse approved order-detail cards, theme tokens and dispute-form hierarchy.
Seller revised-price inputs name the original paid items and full line quantities;
buyer controls show old/new prices, the difference due and an explicit acceptance.
The button accepts that price change; it never claims a refund was sent. Unknown
partner charges and pending settlement remain visible. Goods and delivery do not change.

Formal complaints select exact named quantities and a reason, with explicit
acknowledgement. Buyer and merchant discuss a focused private case; support
requests preserve the original 48-hour escalation deadline and choose no winner.
Store conversations show public case-reference links without private statements.
A case link opens that case, and drafts remain scoped to it. Case histories are
paginated. At this slice human decisions were unavailable; the private-photo follow-up below
adds evidence without using public catalog images or fabricating staff outcomes.

## T-04 private evidence photos (2026-10-29)

The focused discussion includes an **Add photo evidence** card using existing
order-card styles, with a labeled picker, explicit format/size/count limits and
an **Upload evidence photo** action. On uncertain responses it locks case switching
and offers **Retry same evidence photo**, retaining the same file and command.
Successful uploads appear in their audit entry as **Download evidence photo**.
Downloads use private authenticated API paths; there is no public-image preview.
The card makes clear that photos do not authorize a refund, release or deadline
reset. Documents/videos remain unsupported; human decisions are added below. No raw identifiers
or original filenames become case labels.

## T-04 explicit case resolutions (2026-10-29)

A focused discussion includes **Agree on a resolution**, using the existing case
card styles. Both parties can propose a case-wide outcome; only the counterparty
gets a strict acknowledgement and **Accept case resolution**. The card names the
outcome, applicable return conditions, unavailable final refund calculation and
pending financial execution. New case activity disables stale acceptance and
requires a fresh proposal. Exact-command retry retains the reviewed terms and
locks competing case actions after an uncertain response. Accepted states say
**Resolution agreed · processing pending**, never refunded or released.
Production build and real-API browser validation pass (E-T04-005), including stale
proposals, counterpart acceptance, lost-response replay and unchanged funds.
E-T04-004 records the earlier blocked validation attempt.

## T-04 human review and remaining packing (2026-10-29)

The case discussion shows a named human decision per affected item, encrypted
rationale, the original 48-hour review deadline, and pending/accepted/rejected
review status with the human assessment reason. The buyer/merchant can explicitly
submit new context for review, with exact-command retry and no claim that money
moved. A human decision disables new party resolutions; prior agreements remain
history. Staff actions remain default-denied until E-04 supplies authorization.

Merchant packing cards show the exact named remaining quantities. Scope changes
reset packing acknowledgement and require a new immutable check. A pending
seller-response wait permits packing but blocks dispatch/pickup until resolved.
Handover covers the final uncanceled quantities in one shipment; financial
disputes do not silently remove physical goods. Multiple shipments and post-
dispatch cancellation policy remain open. Customer-facing labels never expose
opaque scope versions, audit IDs or role/permission controls.

## T-05 return/refund readiness (2026-10-29)

Reuse the approved after-sales case card for **Return and refund progress**.
Consume the authenticated case-detail readiness projection; show named exact item
quantities, outcome review prerequisites and truthful pending stages. Keep bank
collection and shipping actions absent until their real contracts are implemented.
A review deadline is distinct from verified return delivery and the seller's
three-day confirmation window. Pending cases never imply returned goods or money.

## T-05 agreed returns and seller check (2026-10-29)

The approved after-sales case hierarchy now includes **Return arrangements**.
The merchant proposes encrypted private instructions for exact named quantities
and acknowledges seller-paid return delivery; the buyer reviews and explicitly
accepts them. The frozen reviewed card and identical command survive an uncertain
response, locking competing case actions until recovery. No internal IDs appear.

Original verified receipt/deadline dates are distinct from a user message/photo.
The owner can record a genuine receipt or a bounded private return problem. The
card says **Return condition satisfied · refund processing pending**, never paid.
Receipt remains visible while a later outcome review still blocks progress. Old
prototype simulation buttons never become real delivery-verification controls.

## E-02 engagement integration in progress (2026-10-30)

The existing approved feed heart, bookmark and count layout now consumes public
like totals and cookie-authenticated account state. Signed-in saves use paginated
private API collections; guest device saves remain separate. This supersedes
the earlier device-only/global-count limitations for these controls. Verified
reviews are still pending. TypeScript/ESLint passed; browser acceptance of this
new slice remains pending, so E-02 is not complete.

## E-02 verified review threads (2026-10-30)

Inspected the handover's `purchase-reviews.js` and `reviews-ui.js`. Received orders
link to separate product/store feedback forms using the shared card, rating and
confirmation structure. Product pages show actual public product reviews; the
existing Customer Reviews store tab now shows that store's actual feedback.
Negative-rating prompts encourage optional resolution without blocking honest
publication. Original text stays visible with participant follow-ups; reports
only record an abuse request. No prototype ratings, buyer identities, sample
reviews or staff authority are used as production facts.

Product-page saves now use the same account-backed contract as feed controls;
guest device saves remain separate. Optional review photos and real privileged
moderation activation are still unfinished; E-02 remains in progress.

## E-02 photo follow-ups and publishing states (2026-10-30)

Buyer photo follow-ups extend the inspected review thread/card pattern with a
caption, explicit public acknowledgment and immutable photo comments; this is an
API-backed extension, not a claim of a dedicated native photo-upload mock.
Bounded, metadata-stripped WebP derivatives use the configured storage driver
and same-origin visibility checks. Ordinary users cannot supply staff outcomes.
Review submission shows Publishing until the committed original is read back.
The earlier unfinished-photo note is superseded by this implementation; final
photo browser evidence passed in Backend E-E02-002 (five journeys in 4.2m).

## E-03 whole-store catalog reporting (2026-10-30)

The approved merchant dashboard layout remains unchanged. Catalog health now
uses the owned workspace aggregate API rather than counting the first 100
inventory results. Current-catalog totals exclude archived products; low-stock
reporting includes active variants in unarchived products, matching the handover.
Four named shelf previews retain exact available quantities and base units.
Loading/read errors display truthful unavailable states rather than zeroes or
empty-stock success. TypeScript/ESLint and focused API tests passed; full E-03
production/browser acceptance is still pending.

## E-03 operational workspace completion (2026-11-04)

The existing approved merchant-dashboard card/grid, presence dialog, money cards,
stock attention and navigation are retained. Whole-store operations replace the
former 20-order browser calculation. Deadline and Marts panels extend the same
card/task pattern with canonical data, named review requests and actual order
links. Calendar reports explicitly describe gross paid goods before refunds and
charges; agreements are separate from paid orders. Payout readiness and amounts
come from the accounting API, with unavailable states rather than prototype
verification or invented balances. Browser acceptance is recorded in Backend's
E-03 completion evidence.

## E-04 initial staff entry and assigned cases (2026-11-04)

The staff screen extends the inspected `prototype/merchant-cases.js` card,
notice, named-item and explicit-access patterns with the existing checkout form,
focus and responsive theme styles. There is no dedicated approved staff mock in
the supplied handover. `/support` consumes real invitation/MFA/assignment APIs;
prototype account roles and sample case outcomes grant no access. It supports MFA, assigned case/discussion/evidence browsing, decision and
review-assessment controls, moderation and financial reconciliation review. No sample authority, balances or successful money movement are shown.

## E-04 decision and review controls (2026-11-05)

Staff action forms extend the same inspected merchant-case cards and explicit
acknowledgement pattern. Outcomes use named affected products/quantities; rationale
fields have explicit accessible labels and semantic theme/focus styles. Confirmation
pins the evidence version and clears when activity changes. Uncertain submissions
retain a frozen retry action even if refreshing the case fails. Permission and
assignment authority remain entirely server-owned. These controls record human
outcomes; they do not show an invented refund or transfer success. Fresh return-driven
revisions, assigned moderation and financial review extend these same patterns.

## E-04 completion extension (2026-11-05)

The support work queue reuses the existing semantic cards, named choices, explicit
confirmation, notices and responsive forms. There is no dedicated approved staff
mock, so this is a documented extension of the inspected case patterns. Moderation
shows immutable originals, paginated follow-ups and protected photos; financial
review shows existing operation evidence and clearly states that no money moves.
Internal IDs remain transport-only. Reports and negative reviews do not become
moderation outcomes automatically. Pending writes retain their exact retry payload
across read failures, while changed evidence requires renewed confirmation.

## E-06 web quality completion (2026-11-07)

The approved feed/store/product/conversation/checkout hierarchy and typography
families are preserved. Five retained feed pages and backwards loading extend the
prototype's static feed using existing semantic button styles. The loading feed
reserves space; public galleries retain aspect ratios/responsive derivatives,
with only the first card image eager. Variable fonts reduce preloads without
changing the family choices. Accessibility corrections use full-contrast semantic
muted tokens and visible-content names instead of conflicting ARIA overrides.
Store feed content uses the surrounding page landmark and a subordinate heading.
The production build and real-API web quality/SEO harness provide acceptance;
Backend's E-06 evidence records measured values and production-only limits.

## R-01 conversation loading stability (2026-11-08)

Reviewed the supplied `MartsPlaza-design-handoff-2026-10-24/prototype/conversation-ui.js`
and `.css` alongside the existing conversation workspace. Its structured thread
layout reserves at least 650px. The authenticated messages Suspense fallback now
uses the same heading, container and layout classes as the real workspace so the
footer does not jump into/out of view during hydration, including at 320px. The
loaded layout, semantic theme tokens and conversation actions are unchanged. The
release browser quality checks now include 320px, 390px and 1440px; manual
screen-reader/theme/device acceptance remains separate from automated results.

## R-01 guest continuity (2026-11-08)

Inspected the supplied conversation-ui.js/.css handoff and retained its workspace,
semantic tokens and deal-card hierarchy. Anonymous shoppers now use that same
workspace, with explicit sign-in/registration notices and sign-in-before-acceptance
actions. Product offers use actual guest APIs, not prototype success state.
The offer dialog has a named close button, dialog semantics and Escape dismissal;
event listeners are removed on unmount. Account navigation uses validated internal
conversation hints only. Real-API browser coverage includes shared cart/chat
identity, existing-account carry-over and fresh registration/email verification.
Manual screen-reader, focus-trap and physical-device review remain separate.

## R-01 physical availability distinction (2026-11-09)

Reviewed the supplied `prototype/storefront.js` hours summary, availability
pills and About/policies section. The existing hero pill now reports listed
physical open/closed status in the store timezone. Presence and online-order
acceptance remain independent pills. Missing/invalid hours stay unknown with
a check-before-visiting message. This is informational listed-hours guidance,
refreshed every 30 seconds and when the page becomes visible; it does not
create a pickup appointment or sales authority. The weekly About & Hours
schedule and approved responsive/theme structure are preserved.

## Strict pickup hours (owner decision, 2026-11-09)

The owner subsequently required pickup only during listed opening hours. The
merchant fulfilment form reuses its semantic fieldsets, labels and explicit-save
pattern for a weekly hours editor; this is a documented extension rather than a
new dedicated mock. Inspected `prototype/merchant-fulfilment.js` card/action and
merchant-flows.js physical-pickup patterns. Buyers see the schedule in pickup
selection, checkout review and paid-order actions. The server decides whether
codes/collection are allowed, and expires codes at closing. The storefront pill
remains informational; it never grants an after-hours exception.

## R-01 keyboard dialog correction (2026-11-11)

Reviewed the supplied conversation-ui.js reviewDeal modal and merchant-flows.js
patterns alongside the existing offer, stock and availability cards. A shared
native dialog supplies actual background inertness, explicit Tab/Shift+Tab
containment, Escape/backdrop dismissal through each feature's existing guard,
and connected-opener focus restoration. Existing card/theme/consent classes
remain in use. Inventory cards scroll within the viewport. The actual rendered
320px offer was inspected: content fits and the close control has a visible focus
ring. Browser acceptance includes 320px/390px/1440px, explicit deal non-acceptance
and uncertain stock-response retry protection. Physical-device/screen-reader
acceptance remains separate; native modality alone is not a complete audit.

## Payluk settlement review extension (2026-11-17)

The existing E-04 work panel now shows an assigned settlement case using its
public order reference, original checkout total and canonical evidence choices.
This preserves the documented E-04 card/notice/confirmation extension above.
The notice distinguishes a local review hold from a provider freeze and explicitly
labels bank refund amount/completion as unverified. No refund execution or new
layout is introduced.

## Merchant bank setup extension (2026-11-18)

Reviewed the approved merchant-verification implementation notes and prototype.
The existing bank card now consumes merchant profile enrollment, bank directory,
account-name resolution and explicit ownership confirmation APIs. It preserves
existing theme/card/form structure, masks account digits, and requires fresh
sign-in for changes. Resolved or user-confirmed details remain pending provider
approval; no sample KYC status, document collection or payout activation is used.
TypeScript, focused ESLint and the production build passed. Actual provider-backed
browser lifecycle acceptance remains pending; compilation does not establish it.

## Refund-fee disclosure amendment (2026-11-18)

The T-05 refund card and checkout/order return-policy notice retain their approved
merchant-cases.js card/notice/acknowledgement patterns. They now consume exact API
gross, retained provider charge, collected commission, effective percentage and
wallet net, with explicit confirmation of the current quote version. Merchant
benefits/settings disclose the 5% launch rate and fault-protection exception.
The public refund-policy page uses a simple readable text layout; no separate
approved policy-page prototype is claimed. Provider-backed browser lifecycle
acceptance remains separate from build/type/lint validation.

## Same-store credit remediation (2026-11-18)

The refund acceptance notice, cart credit picker and checkout/order split reuse
T-05 merchant-cases.js acknowledgement and existing checkout notice/card/summary
patterns. No separate approved credit screen is claimed. Credit is opt-in,
labelled as debt owed by this seller, and shown separately from Payluk wallet cash.
The API supplies real available amounts and the supported cash minimum. Checkout
shows goods value, credit and cash independently; below-minimum review requests
explain the issue. Orders preserve the selected credit and cancellation flow.
The isolated Playwright journey uses actual cookie/CSRF/API/SQL at 390px/1440px;
its screenshots were inspected for the existing theme and responsive structure.
It does not establish real provider custody or bank settlement acceptance.

## Seller refund obligations (2026-11-18)

The inspected handoff `prototype/merchant-payouts.js` and existing merchant
proceeds financial cards/notices provide the visual pattern. The private API now
supplies outstanding wallet-refund money, same-store credit still owed and its
reserved subset. This additive notice preserves the responsive layout and makes
no claim of new approved standalone artwork or provider payout acceptance.

## Payluk sandbox checkout extension (2026-11-18)

The shared profile/checkout panel (with a conditional test-mode notice) reuses the inspected handoff
`prototype/buyer-orders.js` and `prototype/checkout-ui.js` financial notice,
card, button and acknowledgement patterns. It is a functional extension, not a
separately approved prototype. The provider widget uses its official SDK widget
contract with a backend-issued session; callbacks only refresh server state.
The setup route is `/payments/test`, and the panel appears on buyer order detail
only when the backend enables sandbox checkout. No sample success is authority.

## Shipping preparation extension (2026-11-19)

The merchant-only `/fulfilment/shipping-test` screen reuses the inspected
`prototype/merchant-fulfilment.js` and existing checkout notice/button/form
patterns. This is a functional sandbox extension, not a separately approved
prototype screen. Carrier/category names, address labels, exact prices and
status come from the owned API; provider references remain internal. Consent
precedes address validation; returned quotes do not enable booking or charge
checkout. The real UI/API browser journey uses synthetic provider responses,
separate from actual Shipbubble sandbox contract evidence.

## Shipping collection and packing extension (2026-11-25)

The merchant fulfilment page extends the existing handoff's card, fieldset,
labelled-input and named-item patterns with courier collection contacts, reusable
measured pack profiles and named variant assignments. No internal identifier is
shown as a label. The checkout keeps automatic backend selection and separate
merchandise/delivery totals, with provider estimates and a fixed-after-payment fee
notice. Merchant orders list each booked parcel's actual courier tracking code.
Standalone shipping preparations cannot replace a paid order's frozen plan.

There is no separate approved packing-profile screen; this is a functional
extension of the inspected merchant fulfilment patterns. The real-API browser
check saves/reloads a profile and assignment in the 390 px layout, inspects the 1440 px layout and proceeds from real cart/address data to a quoted unpaid buyer order, alongside the existing desktop/mobile shipping checks. Provider I/O is synthetic; actual courier
acceptance is tracked separately in T-02.

## Explicit Google connection (2026-11-25)

The owner selected independent password confirmation rather than automatic
email-based account attachment, with the confirmation offered directly after
Continue with Google. The existing AuthShell/PasswordField layout is reused.
The server's browser-bound pending state supplies the account email; the user
chooses “Sign in and connect Google” or cancels back to normal login. New Google
users and already connected accounts keep the normal flow. The confirmation,
fixed password error and cancellation paths pass Chromium UI checks; server
ownership, CSRF and cookie-session checks are recorded in backend verification.
This is an owner-requested functional extension, not a claim of a separately
approved static design screen or real Google-provider acceptance.

## Pending refund financing (2026-11-28)

The existing buyer refund card also exposes fee acknowledgment for an approved
no-return refund awaiting merchant funding after original proceeds were withdrawn.
It uses the same deduction labels, checkbox, inline feedback and private API
transport. Acknowledgment never claims money was credited; unapproved cases show
no consent action. Merchant funding cards suppress payment confirmation when the
server reports changed financial conditions. This extends the existing inspected
refund layout; no separately approved screen is claimed. Desktop/mobile real
component fixtures pass; actual provider acceptance is tracked in backend E-C02-042.

## Courier booking and collection boundary (2026-12-02)

The inspected handoff `prototype/merchant-fulfilment.js` card, labeled form,
acknowledgment and timeline patterns are reused. Merchant orders now distinguish
Book MartsPlaza courier from Confirm courier collection. Collection requires the
physical-handover checkbox and complete current server parcel bindings. Courier
names and tracking codes are shown from actual API data; free-text carrier inputs
are removed. Booking never fabricates dispatch, buyer receipt or payment release.

Shared lifecycle cards expose per-parcel courier progress separately from seller
collection. Buyer delivery-code and merchant delivery-code forms are hidden for
courier delivery; store-pickup controls remain. There is no invented rider page or
provider OTP integration. This is an owner-approved functional correction using
existing screen patterns, not a claim of a newly approved static design screen.

## Canonical collection and parcel documents (2026-12-02)

The same inspected merchant fulfilment cards and timeline patterns now distinguish
courier-reported collection from a seller's physical-handover acknowledgment.
Per-parcel contents show saved package names/counts/weights. Merchants can open an
available waybill through a private owned API route; raw provider URLs and internal
IDs are not displayed. Buyer views do not offer merchant documents. The existing
refund panel explains courier-cancellation checks and withholds premature consent
controls. No new rider page or purported recipient OTP/POD authority is introduced.

## Confirmed courier cancellation (2026-12-02)

The existing merchant-fulfilment card and buyer lifecycle layout now distinguish
canonical canceled bookings from unresolved review. A confirmed full cancellation
retains the original parcel history and says “Courier booking canceled”; collection,
booking, waybill and delivery-code actions remain unavailable. Refund progress is
separate. This corrects a state discovered with actual Shipbubble sandbox responses;
it adds no design pattern, recipient proof or financial authority. Desktop/mobile
checks use explicit fixtures matching that contract; physical carrier acceptance
remains separate.

Seller listing usability amendment (2026-12-07): see
[seller listing evidence](seller-listing-usability/README.md). This preserves the
approved workspace styling while progressively disclosing product variations,
product codes and advanced selling-unit settings.

## Payout financial review recovery (2026-12-08)

Retain the merchant bank/proceeds/dashboard layout. A confirmed payout bank with
an independent financial hold must stay shown as confirmed; label the remaining
step Financial review, provide support contact and a status refresh, and do not
imply another KYC/CAC task. `PayoutReviewNotice` shares that guidance between
verification and proceeds views. No review notice enables withdrawal locally.
