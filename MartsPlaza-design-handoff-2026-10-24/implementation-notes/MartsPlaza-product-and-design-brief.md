# MartsPlaza — product and UI/UX design brief

Draft 0.2 · 21 October 2026 · Prepared from the backend documentation and earlier product documents.

This is a design synthesis for review. Existing approved product requirements remain authoritative; the proposed navigation, visual direction, research plan and design sequence below are recommendations. This brief does not change product scope or certify implementation readiness.

## 1. Product definition

MartsPlaza is a seller-centric marketplace where merchants run their own online storefronts and customers shop and bargain naturally. Its defining promise is that a merchant's store can keep selling while the merchant is away, within that merchant's instructions.

Marts combines conversational assistance with a separate pricing and decision engine. It can explain products, negotiate within permission, and bring the merchant into decisions that need them. The merchant retains control over price boundaries, selling preferences and exceptions. Structured offers and explicit confirmations make the resulting commitments clear.

The initial merchants already sell through WhatsApp, Instagram and similar channels. Those channels bring customers to a shareable MartsPlaza store. Shopping, bargaining, orders and payment take place on MartsPlaza. MartsPlaza remains a general-purpose marketplace supporting goods/products across categories. Fashion/accessories and raw food staples are examples, not category restrictions. First-release limits concern supported capabilities; specialized workflows such as prepared-meal ordering are not established launch requirements.

## 2. What the newer baseline changes

| Earlier baseline                                  | Current design implication                                                                                                                |
| ------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| General digital marketplace with live negotiation | Lead with merchant continuity and controlled Marts selling while away.                                                                    |
| Customizable seller profiles                      | A shareable, merchant-exclusive shop with store-scoped search, filters and recommendations.                                               |
| Flexible payment and delivery                     | Per-store checkout, verified handover, partner-held proceeds, item-level protection and explicit payout eligibility.                      |
| Generic chat negotiation                          | One ongoing buyer–store relationship containing separate negotiations, authoritative offer cards, seller review and control handoffs.     |
| Broad technical options                           | Next.js/FastAPI modular monolith; PostgreSQL authority; Elasticsearch discovery; durable asynchronous work; recoverable realtime updates. |

Do not carry forward claims from the old investor document about unique competitive advantages, market statistics or settled subscriptions/fees without new evidence.

## 3. Users and jobs

These are working role descriptions derived from the documents, not validated research personas.

| Role                   | Primary job                                                                   | Design priority                                                                         |
| ---------------------- | ----------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| Merchant/owner         | Bring existing customers into a shop, keep stock accurate and sell while away | Fast setup, understandable Marts authority, urgent decisions and paid-order fulfilment. |
| Guest shopper          | Inspect a shared store or marketplace item and bargain before registering     | Low entry friction, clear store identity, preserved progress.                           |
| Registered buyer       | Complete a purchase, receive the right goods and resolve problems             | Transparent deal, fulfilment, payment and protection states.                            |
| Human support operator | Resolve escalated cases using relevant evidence                               | Scoped case access, affected-item amounts, documented decisions and review windows.     |

One owner manages one store at launch. Merchant staff and multiple stores per merchant are later scope. Platform support permissions are separate and still require detailed definition.

## 4. Experience principles

1. **A store feels like the merchant's shop.** Search and recommendations stay within it. A labelled “Explore MartsPlaza” action changes to marketplace scope.
2. **Make authority understandable.** Identify Marts as automated assistance; show seller takeover, pending review and manual control honestly.
3. **Make commitments explicit.** Messages may express intent. An authoritative summary and explicit acceptance establish an agreement; agreement, payment and stock reservation remain distinct.
4. **Explain the next useful action.** Every pending, failed or expired state should say what happened, what remains valid and what the user can do.
5. **Keep money and time precise.** Separate offer expiry, reservation expiry, collection, confirmation, review and bank-processing states.
6. **Preserve relationships and progress.** Guest registration should preserve carts, offers and conversations; a new purchase should not erase the store relationship.
7. **Protect private context.** Merchant minimums, exception gaps, banking details and other stores' private conversations never enter buyer-facing views.

## 5. Scope and information architecture

**Homepage clarification, 22 October 2026:** marketplace discovery must feel like a social-media feed on both desktop and mobile, similar to Instagram: merchant-first product posts with large photos/optional video, captions and interactions. It is not a conventional ecommerce catalog or marketing landing page. Clicking the merchant name opens that merchant’s ecommerce-style storefront for shoppers. Store owners use a separate management workspace.

Recommended delivery target: mobile-first responsive web, with desktop merchant and support layouts. This follows the documented Next.js web direction; a native mobile app is not an established requirement. The approved logo must be preserved. Existing frontend fonts, colors and assets are the starting point; visual refinements will be demonstrated for review. Full branding and a full design system are required deliverables.

| Surface             | Proposed areas                                                                                           | Required boundaries                                                                                           |
| ------------------- | -------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| Marketplace         | Product feed, search/filter, category/location discovery, likes, private saves, preferences              | Nationwide browsing remains available; nearby discovery is an explicit choice. Sponsored content is labelled. |
| Merchant storefront | Store home, categories/search, products, reviews, store information, conversation entry                  | No competing-store products or ads. Empty results offer a separate marketplace search action.                 |
| Buyer account       | Messages, store-grouped cart, orders, saved items, notifications, account/preferences                    | Registration required for order placement; preserve guest progress.                                           |
| Merchant workspace  | Overview, products/inventory, conversations, orders, Marts preferences, proceeds/payouts, store/settings | Owner-only. Prioritize decisions needed, paid orders, away-sales activity and stock health.                   |
| Support workspace   | Case queue, evidence, linked context, decisions, review requests, moderation                             | Detailed roles/actions are proposed and need definition before high-fidelity financial controls.              |

Proposed buyer mobile navigation: Explore, Saved, Messages, Orders; cart remains readily accessible. Merchant navigation should switch into an explicit workspace so buying and selling contexts remain clear. Validate this navigation in wireframes.

## 6. Core journeys and required screens

| Journey                   | Screen families                                                                                                      | Critical exceptions                                                                                                                                               |
| ------------------------- | -------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Merchant activation       | Account, store identity, logo/link, hours/presence, fulfilment settings, verification status                         | Pending KYC allows setup/listing; pre-KYC sales depend on financial partner support. No payout before KYC and bank verification.                                  |
| First product             | Category-aware editor, media, variants, measures, asking price, private minimum, publication checks                  | Required minimum for negotiable variants; equality with asking price means no automatic discount room; drafts and invalid publication.                            |
| Inventory upkeep          | Product/variant inventory, restock, external sale, loss/damage, correction, history                                  | Decimal measured quantities, merchant-defined conversions, stale edits and insufficient available stock. External sales do not create platform orders/commission. |
| Discover and shop         | General feed, search results, filters/location, store home, product detail                                           | Empty results, search unavailable, unpublished product, unavailable selected variant and explicit alternatives.                                                   |
| Bargain and agree         | Store conversation, selected-product context, offer card, seller review consent, deal summary                        | Clarification, expired/changed offer, seller takeover/return, withdrawn review, uncertain terms and stale acceptance.                                             |
| Register and pay          | Continuity-preserving registration, store-grouped cart, one-store checkout, fulfilment choice, payment status        | Other stores remain in cart; changed stock/price/quote, payment pending, failure and unknown outcome.                                                             |
| Receive goods             | Buyer order detail, merchant fulfilment detail, delivery/pickup timeline, secure handover code, receipt confirmation | Missed preparation/dispatch promise, uncollected pickup, invalid code, no verified handover and affected-item issues.                                             |
| Cancel or resolve         | Item/quantity selection, cancel-now/wait choice, dispute form/evidence, case detail, return, secure bank refund form | Dispatch pause, 24-hour retention window, support escalation/review, return issue and refund processing/failure.                                                  |
| Merchant proceeds         | Pending/available proceeds, allocation details, verification gate, payout form/history                               | Disputed amounts, partial eligible payout, provider limits/fees, processing, uncertain result and confirmed failure.                                              |
| Review and return         | Product/store review forms, public review thread, merchant reply and buyer follow-up                                 | Encourage contacting merchant/reporting issues without blocking honest feedback. Original review is preserved.                                                    |
| Notifications/preferences | In-app inbox, push permission entry, email/push preferences, linked workflow state                                   | Denied permissions, failed delivery, expired linked action; notification does not define transaction success.                                                     |

Each family needs mobile/desktop adaptations where useful and loading, empty, validation, failure, unauthorized and recovery states. A final frame count should follow wireframes rather than be invented upfront.

## 7. Marts interaction contract

Keep these dimensions separate in the interface: controller, negotiation lifecycle, seller-review status, offer validity, agreement, reservation, payment and fulfilment. A single “Deal status” badge cannot communicate all of them.

- Keep store identity and selected product/variant, unit and quantity accessible in conversation.
- Label automated versus merchant messages and show visible control changes.
- Offer cards identify issuer, exact selection, price basis/total, conditions, fulfilment costs or unresolved terms, expiry and stock policy.
- Clear acceptance intent prepares a summary; an explicit acceptance action records the agreement. An ambiguous “okay” needs clarification.
- Seller review requires consent to wait. A pending request reserves no stock and does not extend an existing offer. The buyer may withdraw or accept another still-valid authorized offer.
- Seller exceptions require explicit confirmation of the scoped amount and conditions. Free-form chat alone cannot authorize them.
- Merchant policy defaults and product overrides should be visible, with inheritance explained. Recommended controls group price boundaries, selling preferences, review permissions, stock policy and handback behavior.
- Private minimums and review gaps appear only in authorized merchant views. Public explanations cannot reveal them.
- “Marts unavailable” needs a truthful fallback for current unsupported automation or service failure. Future-design mockups must be labelled as intended behavior.

Illustrative buyer copy: “Price agreed. Stock is secured when payment is confirmed.” Under optional reservation: show a separate “Reserved until…” deadline alongside the price-validity deadline. Exact financial copy depends on the selected payment protocol.

## 8. Deadlines and financial clarity

| Event                           | Baseline                                              | Required presentation                                                                   |
| ------------------------------- | ----------------------------------------------------- | --------------------------------------------------------------------------------------- |
| Offer                           | 24 hours per offer                                    | Absolute expiry and useful remaining time; distinguish expired and superseded versions. |
| Optional reservation            | 30 minutes by default                                 | Separate stock countdown; expiry need not invalidate the agreed price.                  |
| Seller handback                 | 10 minutes of qualifying seller inactivity by default | Distinguish manual control and conditions blocking automatic return.                    |
| Buyer waits before cancellation | 24 hours                                              | Buyer can cancel sooner; seller reply alone does not reset it.                          |
| Dispatch/pickup preparation     | Disclosed promise, maximum seven days after payment   | Promised date and missed-deadline actions.                                              |
| Pickup collection               | Seven days after readiness and notice                 | Collection deadline, reminders and agreed-extension path.                               |
| Buyer confirmation              | Three days after verified handover                    | Explain confirm receipt versus report a problem; handover code is not quality approval. |
| Unresolved dispute              | Escalate after 48 hours                               | Immediate support request remains available; no automatic winner.                       |
| Support decision                | 48-hour review window                                 | Decision, evidence/review action, held affected amounts.                                |
| Return confirmation             | Three days after verified return delivery             | Seller confirm/report action; applicable silence-to-refund rule.                        |

Use local dates/times with a clear timezone when consequential. Elapsed/calendar-day and notice-trigger rules remain open for relevant workflows. Countdown expiry should recheck authoritative state before presenting a completed transition.

Show pending proceeds, available proceeds and bank payout processing separately. A paid order is not an available payout. A seller-marked delivery or expected arrival is not verified handover. A dispute holds its affected item quantities; unaffected items continue normally.

Use illustrative fees only with an explicit label in prototypes. No approved commission rate, guaranteed delivery ETA, selected financial partner or final provider tariff is established.

## 9. Architecture translated into UX requirements

| Architecture fact                               | UI/UX consequence                                                                                                                     |
| ----------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| Backend commands own commitments                | Show confirmed server terms; avoid optimistic success for acceptance, payment, refunds and payouts.                                   |
| Search/public pages are rebuildable projections | Display discovery availability appropriately; revalidate at selection/checkout and explain changes.                                   |
| Realtime can disconnect or miss updates         | Reconnect/refetch state; preserve input where safe and show sending/retry states without duplicating actions.                         |
| Durable work/provider operations can be delayed | Provide meaningful processing and unknown-result states, status refresh and operation references. Do not tell users to repay blindly. |
| Immutable offers and versioned policies         | Keep historical terms identifiable; explain stale edits/expired cards and require current confirmation.                               |
| Exact NGN/kobo and measured quantities          | Prices use naira display with exact decimal entry. Units, increments, minimum quantities and price basis remain explicit.             |
| Public media differs from private evidence      | Product galleries are public; dispute/identity/banking attachments need private upload and access experiences.                        |
| Browser session continuity is authoritative     | Handle expired/revoked sessions and resume safely; do not lose negotiation context during login.                                      |

The app should communicate outcomes and recovery actions in plain language. Database, queue and controller-version details belong in handoff notes rather than shopping flows.

## 10. Visual system and accessibility direction

Proposed direction: warm, confident and commerce-focused, with product photography, readable prices and calm transactional screens. The feed should support discovery while conversations and order pages emphasize clarity. Merchant tooling can be denser on desktop while keeping urgent actions usable on a phone.

Preserve the approved logo and inspect the frontend fonts, colors and assets before refining the visual system. The frontend contains Plus Jakarta Sans, Poppins and Inter, orange #D96C06 and a yellow-green secondary palette. Prepare a small set of visual directions using the same representative product, bargaining and merchant-overview screens. Do not assume existing frontend styling is an approved brand system.

Build reusable tokens for color roles, typography, spacing, radii, borders, elevation and responsive behavior. Build component variants for navigation, product cards, variants/quantity controls, store identity, presence, offers, timelines, money summaries, item selection, evidence uploads, notifications and action dialogs. Include keyboard/focus, disabled, pending, error and success states.

Proposed accessibility acceptance: WCAG 2.2 AA; readable contrast, visible focus, keyboard operation, meaningful labels, accessible validation and generous touch targets. Status must not rely on color alone. Countdown and chat announcements must not overwhelm screen readers. Respect reduced motion, preserve readable layouts at zoom, and use restrained video loading/playback.

## 11. Figma deliverables and sequence

Suggested file pages:

1. Brief & Decisions — sources, scope, assumptions, open questions and change log.
2. Journeys & Information Architecture — buyer, merchant and support paths with exceptions.
3. Brand & Foundations — approved-logo usage, clear space/minimum sizes, palette, typography, imagery, iconography, voice, brand applications and reusable design tokens.
4. Components — component sets, properties and interaction states.
5. Buyer Experience — marketplace, exclusive store, conversation, cart, checkout, orders and after-sales.
6. Merchant Workspace — setup, inventory, Marts control, orders and proceeds.
7. Support Workspace — proposed case and review flows with unresolved permissions marked.
8. Prototypes & Handoff — linked critical journeys, responsive behavior, content and acceptance annotations.

Start wireframes with merchant setup → first product → Marts preferences, and shared storefront → product → bargain → summary → per-store checkout. Extend through fulfilment and item dispute so downstream promises are tested before visual polish. Build the design system and componentized high-fidelity screens after the interaction direction is reviewed. Include recovery paths in prototypes, not only successful purchases.

Map annotations to source requirement IDs (MER/STO/BUY/CAT/NEG/ORD/FUL/PAY/DSP/CAN/DIS/REV/NTF and PP/MP scenarios). Acceptance evidence should include MP-01, MP-02, MP-04, MP-06, MP-11 and MP-15 plus Marts takeover, stale summary and separate reservation-expiry scenarios.

## 12. Validation and measures

Research should test whether merchants understand effective private minimums, defaults/overrides, Marts control and payout eligibility; whether buyers understand whose shop they are in, what acceptance commits, when stock is secured and how to report an item problem. Include fashion and measured-staple examples, first-time buyers, guest registration and lower-end mobile devices/constrained networks.

Proposed measures: first-product publication completion/time, merchant policy comprehension, bargain-to-summary completion, checkout completion by store, abandonment at registration, stock-change recovery, paid-order fulfilment timeliness, dispute task success and payout-state comprehension. Establish baselines before setting targets. Measure Marts-supported sales while away without treating all conversations as completed sales. Analytics must exclude raw private messages, minimums and banking details.

## 13. Current implementation context

The 21 October status dashboard reports 10 of 32 baseline tasks verified, with P-01 negotiation decision engine in progress. Foundation tasks and D-01 through D-04 identity/catalog/search/conversation tasks are recorded as verified. Structured offer acceptance, model orchestration, commerce, fulfilment/financial flows and complete marketplace/workspaces remain planned in that snapshot. These are documentation-reported statuses; no implementation tests were rerun for this brief.

The newer status/companion implementation contracts resolve some points still described as open or pending in the architecture document: launch NGN/exact catalog precision, browser session cutover, and scoped seller-control/confirmation details. Numerical Marts tuning is reported resolved in DEC-13 while P-01 remains in progress. Read these together rather than using older architecture gap tables as a current code audit.

Full launch scope should guide the design, with planned capabilities labelled in engineering handoff. A prototype is not evidence that those capabilities work in production.

## 14. Decisions to resolve during design

| Decision                                                             | Why it matters                                                          | Can proceed meanwhile                                            |
| -------------------------------------------------------------------- | ----------------------------------------------------------------------- | ---------------------------------------------------------------- |
| Brand assets, typography and visual direction                        | Sets final UI identity                                                  | Journeys, IA, component inventory and wireframes.                |
| Financial partner, payment/stock race protocol, fee/allocation rules | Determines payment, unavailable-stock recovery, refunds and payout copy | Provider-neutral state models with explicit unresolved branches. |
| Delivery coverage/quotes, handover and return proof                  | Determines serviceability, code fallbacks and tracking                  | Delivery/pickup structure and timeline layouts.                  |
| Deadline notices, food returns and review eligibility                | Determines exact deadlines, policies and eligible actions               | Separate clock model and item-level case structure.              |
| Social/lightweight registration and guest linking details            | Determines entry forms and recovery                                     | Continuity requirements and registration checkpoints.            |
| Support roles, decision/review permissions and appeal policy         | Determines operator controls and financial authority                    | Proposed read-only case layout and role matrix.                  |
| Notification providers/consent and reminder semantics                | Determines permission timing and fallbacks                              | In-app inbox and channel preference patterns.                    |

Do not defer the whole design for these decisions. Resolve each before finalizing its dependent screens; record assumptions explicitly.

## 15. Sources and precedence

Repository reviewed: **Kybern-Nexus/Backend**, default branch **development**, pinned snapshot `b8e6fb9f61a4a57d06568dd89f582ee9d90895f8`.

- [Docs index and precedence](https://github.com/Kybern-Nexus/Backend/blob/b8e6fb9f61a4a57d06568dd89f582ee9d90895f8/docs/README.md).
- [Product specification v0.5.0](https://github.com/Kybern-Nexus/Backend/blob/b8e6fb9f61a4a57d06568dd89f582ee9d90895f8/docs/product/specification-v0.5.0.md).
- [Architecture v0.5.0](https://github.com/Kybern-Nexus/Backend/blob/b8e6fb9f61a4a57d06568dd89f582ee9d90895f8/docs/architecture/design-v0.5.0.md).
- [Marts specification](https://github.com/Kybern-Nexus/Backend/blob/b8e6fb9f61a4a57d06568dd89f582ee9d90895f8/docs/pricepal/specification-v0.1.0.md).
- [Implementation status and decision register](https://github.com/Kybern-Nexus/Backend/blob/b8e6fb9f61a4a57d06568dd89f582ee9d90895f8/docs/implementation/status.md).
- [Conversation context/control contract](https://github.com/Kybern-Nexus/Backend/blob/b8e6fb9f61a4a57d06568dd89f582ee9d90895f8/docs/conversations/store-context-and-control-v0.1.0.md).
- [Catalog precision/inventory contract](https://github.com/Kybern-Nexus/Backend/blob/b8e6fb9f61a4a57d06568dd89f582ee9d90895f8/docs/catalog/precision-and-inventory-v0.1.0.md).
- [Frontend performance/SEO contract](https://github.com/Kybern-Nexus/Backend/blob/b8e6fb9f61a4a57d06568dd89f582ee9d90895f8/docs/frontend/performance-seo-v0.1.0.md).
- Earlier context: [MartsPlaza Overview](https://docs.google.com/document/d/18sxYTd5FEuH7pW9NYfB1PnvaI4tsD69pPPetys1IKlI/edit) and [Project Document](https://docs.google.com/document/d/1NckqIGS1owe2DhrkM95iWvDA_6GrrlJzxHlhtCmcHrs/edit), updated January 2025.

Current approved product decisions govern intended behavior. Latest implementation contracts/status refine current engineering choices and reported progress. Older versioned files and early Google documents provide historical context. Proposed design decisions in this brief remain distinguishable from approved requirements.
