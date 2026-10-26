# MartsPlaza interactive design prototype

Buildless HTML, CSS and JavaScript prototype of the approved Direction A. Uses the original logo and product photos from Kybern-Nexus/Frontend, Plus Jakarta Sans, orange and yellow-green accents, and warm neutral surfaces.

## Open

Open `index.html` in a browser, or run `python -m http.server 4173` in this directory and visit `http://localhost:4173`.

No package installation or build is required. Font files and all product images are bundled locally. Sample state is stored in this browser's localStorage; Reset demo clears it. If browser-local storage is unavailable, interactions continue for the open tab.

## Walkthrough

1. Scroll the social-style product feed; click any merchant name to enter their ecommerce storefront; search/filter/sort, like or privately save an item.
2. Open Everyday Living. Search stays within that shop; an empty result offers explicit marketplace search.
3. Open the standing fan and choose Talk price with PricePal. Type a bid, review the offer and explicitly accept its summary.
4. Add an item from Pocket Tech. The cart groups by store; checkout pays one shop and preserves the other bag.
5. Choose delivery or physical-store pickup. Try confirmed, failed and pending payment outcomes.
6. On an order, use Preview controls to simulate verified handover. Confirm receipt or report a specific item/quantity problem.
7. Switch to Merchant for inventory changes, variant and measured-product editing, PricePal settings, seller takeover/review and proceeds.
8. Open Support preview in the footer to propose a case decision with a review window. Design kit shows the prototype's component patterns.

## Scope

This is a visual/interaction prototype, not production marketplace code. PricePal replies are deterministic examples, not AI. No authentication service, financial partner, delivery provider, email or push service is connected. Payment, KYC, payouts, stock, handover and dispute state transitions are simulated. Evidence files are not uploaded; only their filenames are retained locally. Never enter real identity, banking or customer data.

The existing frontend/backend repositories are unchanged. This prototype does not create native Figma layers or replace the outstanding full component library and complete design coverage. Remaining work includes production financial allocations, real session/guest linking, complete notification timing and comprehensive access controls. Measured-product PricePal negotiation is intentionally unavailable in this preview; customers can ask the store questions.

All stores, reviews and transactions here are illustrative. Sample commercial amounts and delivery timing do not establish approved tariffs or actual provider coverage.

## Validation

`qa.py` uses an installed Playwright Python package and Chromium to check store-scoped search, saved items, explicit summary acceptance, per-store checkout, pending-payment state, pickup address handling, item disputes, support review, inventory changes and responsive routes. See `qa/results.json` for the latest result. This is prototype QA, not backend, accessibility or financial compliance certification.

## New merchant and after-sales journeys

- `#store-setup`: three-step store identity, presence, fulfilment preferences and activation preview.
- `#product-editor/new`: local photo preview, drafts, published listings, counted or measured goods, variant prices and stock, private minimum price, and custom measures with exact base-unit conversion.
- Orders → report item issue → Support preview → resolution → return/refund journey: separate review, return and beneficiary gates; only affected goods remain held while undisputed receipt can be confirmed.

`qa_expansion.py` checks merchant setup, draft/public boundaries, measured conversions and stock deduction, partial disputes and refund gates, and mobile layouts. Both browser suites use illustrative data only.

Google Fonts Plus Jakarta Sans is licensed under the SIL Open Font License; see `assets/OFL.txt`. Logo/product imagery is reused from the user's existing project for design review.

## Feed / storefront boundary

The homepage is a social-style, vertically scrolling feed on desktop and mobile. Each product post leads with merchant identity, media, caption and social interactions. It is not a catalog-grid landing page. Clicking the store name opens a merchant-exclusive ecommerce storefront. Owners manage their store in the separate merchant workspace and can preview the customer-facing storefront. Product posts are distinct from later-scope standalone promotional posts.

## Sequential design review

Stage 1: Homepage, awaiting user review. Social product posts on desktop/mobile; For you and Latest feeds; interest filters and search; likes, private saves, product sharing, product-context messages, and merchant storefront entry. Store following is excluded from launch scope. Authentication is the next stage after homepage approval.

Homepage review update: preview perspective switcher removed; account menu distinguishes sample guest, buyer and merchant states; seller acquisition CTA is prominent; optional merchant logo is reused in feed, storefront and store previews, with initials fallback. Full login/settings screens await the authentication review stage.

Product image galleries support multiple image sources, native touch scrolling, desktop arrows, keyboard navigation, image counters and dots. No autoplay; reduced motion uses instant navigation. The fan demo uses a labelled detail crop of its original sample image. Merchant multi-photo selection now supports up to six images, cover selection and removal; preview storage limits are explicitly disclosed.

## Stage 2: Authentication review

Homepage Account → Log in/Create account connects to #login/#signup. Open a store connects registration and email verification to a separate role-selection screen, then routes the chosen role. Guest checkout gates login and returns to its original checkout. Guest carts, saved items, messages and offers are preserved. Buyers and merchants share login; all new email and Google registrations select a role after verification, which is saved before continuing; a buyer can add a store, and completed setup enables merchant menu entries.

Screens: login (invalid/service-unavailable/unverified examples), signup with password confirmation and consent; post-verification role selection, email-link verification with expired/resend examples, password recovery with neutral account-existence response, reset (mismatch/expired states), success and return navigation. Email-link verification and Google sign-in match the backend flow. Google OAuth remains a simulated UI handoff here.

This is a browser-local UI walkthrough, not authentication: no real accounts, sessions, credential checking, messages or recovery links. Password inputs are never persisted or transmitted. Demo accounts: buyer@example.com / merchant@example.com; sample password DemoPass123!x; use the sample email-link button. Stored session is only a sample persona; production must follow documented HTTP-only cookie, CSRF and server-authorization requirements. Legal links disclose placeholder text pending approved terms.

Review correction: verification links replace codes for all email/password signups, including buyers. Google entry is visible on login/signup and simulates the provider handoff. Store-logo picker hides native filenames and displays the selected image. Product images persist in display order and feed both product detail and homepage carousels.

Role selection review: signup collects required details and password confirmation only. Successful email verification or new Google sign-in leads to #choose-role with no preselected role. Choosing buyer returns to shopping/original checkout; merchant continues to store setup. The browser-local persona stores the chosen role; production persistence belongs to backend onboarding.

## Stage 3: Merchant store setup review

Four steps: store identity and optional logo; public contact/location, physical vs online-only presence and fulfilment; editable review summary; completion with storefront sharing and add-product entry. Saved step progress resumes after refresh. Future steps remain locked until details are saved. Finish setup is explicit and separate from KYC/bank verification. Pickup requires a physical shop/address; online-only stores use delivery. Public contact fields are optional and labelled public. Fulfilment preferences disable unavailable checkout choices. Backend uniqueness, actual store creation and real verification remain simulated.

## Schema alignment (supersedes earlier walkthrough descriptions)

Reviewed backend aa95171c4a7ef58c5783774df19a71dbeaf4ad4c. Signup uses first/last names, email, optional phone and matching confirmation. Password rules match 8–128 and required character classes. Email verification returns to login before initial role selection. New Google users select roles; existing users keep theirs. Buyer upgrade is explicit before store creation.

Store setup uses supported fields only: store name, optional description, location, status, accepting orders, presence and structured weekday hours. Public link is generated; logo selection follows creation for active stores. Unsupported public contacts/custom slugs/separate addresses/fulfilment toggles/store-type fields are removed. Multi-image products remain an explicit backend extension gap. See AGENTS.md for mandatory schema-first checks.

## Stage 4: Products and inventory review

Schema checked against development aa95171c4a7ef58c5783774df19a71dbeaf4ad4c: api/modules/catalog/{schemas,http,service,precision}.py. Fixed pricing is the default, and private minimum controls are hidden/disabled until negotiation is enabled. Variant rows include immutable SKUs and readonly on-hand quantities. Stock changes go through a separate variant-specific movement form: restock, external sale, damage or signed correction, with reason, decimal/count checks and reserved-stock protection. Inventory has local search/status filters, expandable variant balances, movement history and archive/republish via editing. Five-unit low-stock threshold is a frontend indicator, not a backend preference.

Create/save orchestration: create draft product → add variants with selling units → upload cover through media → update publication state with expected_version. Opening stock is a separate movement after creation. Helpers catalogCreatePayload and catalogVariantPayload map prices to integer kobo and quantities to decimal strings, keeping stock and image data out of ProductCreate. Existing product stock kind/base unit/price basis and unit conversions are locked; unsupported edits require a new product. Version-conflict feedback is included. Form covers a supported subset: per-variant minimum overrides and the full selling-unit management UI remain later refinements.

Multiple photos remain an approved UI preview requiring a backend gallery extension; this is stated beside the picker. The current cover media endpoint must not be represented as persisting a full gallery. No backend writes are made. qa_catalog.py checks fixed-price visibility, measured draft/publication, stock movements, insufficient stock, archive and narrow mobile layouts.

## Stage 5: Merchant dashboard review

Reviewed Backend development aa95171c4a7ef58c5783774df19a71dbeaf4ad4c. Sources: store create/update and public identity DTOs; catalog merchant listing and variant stock fields; conversation listing/detail and policy endpoints; mounted order routes. Store status/presence/accepting-orders are independent. Dashboard availability edits map only to merchant_presence and accepting_orders on StoreUpdateRequest.

Published/draft/low-stock/active-variant counts are frontend derivations from the complete merchant catalog, not a new analytics API. Production must load all catalog pages before claiming full-store counts. Draft and low-stock cards link to the matching inventory filter. Low stock uses the existing frontend threshold of fewer than 5 available base units, and excludes inactive variants/archived products. Conversation/PricePal entries navigate into existing workflows; no invented unread/review counts. Empty catalog and no-action states are included.

No mounted merchant sales analytics summary was found. Fixed revenue, fake outstanding-order counts and fabricated sales charts were removed from the overview. Orders/proceeds entry points remain clearly labelled sample workflow previews; backend financial/order reporting gaps must be resolved before live dashboard metrics. No backend or financial commands are called. qa_dashboard.py verifies availability changes, dynamic tasks/counts, filter navigation, empty catalog and responsive layouts.

## Expanded merchant reporting design

User-approved reporting expansion adds available/pending/processing/held balances, sales chart with Today/7-day/30-day controls, paid-order totals and average, filtered order queues/details, top-product revenue/quantities, CSV export and connected tools. Financial/analytics sections explicitly display Sample business activity. All reporting pages share the same six-order scenario and reconcile: paid goods 303500; released 114000, pending 171000, held 18500; initial payout processing 24000, leaving 90000 available. Simulated payout requests reduce available and increase processing by the same amount, gated by demo verification. No real funds move. These scenarios are separate from buyer checkout walkthrough orders; they are not merged into production or operational state.

Merchant sidebar Orders/Proceeds link to report queues/money, keeping dashboard values consistent with drill-downs. Product/inventory actions use existing prototype flows. Period analytics filter the same paid-order dataset and do not pretend to have prior-period comparisons. Catalog health remains based on current browser catalog data.

Backend review: development aa95171c4a7ef58c5783774df19a71dbeaf4ad4c, mounted router, order_resource.py, wallet_manager.py, admin analytics router. No mounted merchant-reporting/withdrawal contract provides these summaries. A backend reporting and payout extension is required; admin analytics is not a merchant API and is not used. See /workspace/MartsPlaza-merchant-reporting-contract.md. qa_reports.py verifies balanced money, period totals, filtered detail links, payout simulation, external-sale connection, export and mobile routes.

## Stage 6: Customer storefront review

Pinned Backend development aa95171c4a7ef58c5783774df19a71dbeaf4ad4c: store public identity projection, catalog public DTOs and /api/v1/search/products. The storefront is an ecommerce catalog distinct from the social homepage. Its hero, categories, products, media and About information belong only to the selected store. No follow-store capability is included. Search empty states offer a separate marketplace action and never mix in another store's products automatically.

Supported public store identity: name/logo/location/description, verification_state, merchant_presence, accepting_orders, business_hours and hours_timezone. Verification badges use the dedicated verification_state, not the email/KYC demo persona. PricePal availability is not inferred from merchant presence or shown as a store-public field. Availability labels avoid exposing exact merchant stock. Paused stores stay browsable; inactive/suspended products are withheld. No unsupported public contacts/custom slug/separate address/fulfilment promises appear.

Search maps q, store_id and category to the active scoped search endpoint. Minimum/maximum price, negotiation-only filtering and price sorting are browser-local design interactions; full-catalog server filtering/sorting/facets need backend search extensions. Newest follows backend catalog order in production; sample IDs approximate this ordering in the prototype. Categories derive from the complete store catalog (pagination must be exhausted before claiming full categories). Search-503 preview supports retry or browsing catalog. Reviews are explicitly sample content; store ratings/review aggregates and custom category policies remain design/backend gaps. All data and uploads remain local samples.

qa_storefront.py verifies store isolation, search/filter/clear, About, unavailable search, sharing, paused/empty/inactive states and 320/390px layouts.

## Shared light/dark appearance

A global Appearance control in the header and account menu offers Light, Dark and System. The choice is stored locally under martsplaza-appearance, separately from sample business state. This is a frontend preference, not an unsupported account-schema field. The theme bootstrap runs before styles to avoid a light flash; System mode responds to OS preference changes. All screen styles share dark tokens and explicit surface/text pairs, including auth, customer/merchant views, reports, forms/dialogs, messages and storefront. Images and approved logos retain their actual colors. Native inputs use color-scheme. qa_theme.py checks 24 routes, persistence, system changes and 320/390px layouts; dashboard/storefront screenshots are visually reviewed.

Overview dark contrast correction: scoped to body[data-view=merchant], with explicit charcoal surfaces, brighter secondary text, stronger interactive boundaries, readable status badges, a distinct green available-balance card, brighter chart/grid and high-contrast peach primary actions. Text checks use actual computed colors and composited ancestor backgrounds (4.5:1 normal / 3:1 large), including the availability dialog and 320/390px layouts. Screenshots are visually reviewed; this focused check does not certify the entire application for WCAG conformance.

Theme consistency correction supersedes the Overview-only contrast palette: all page-level palette overrides were removed. design-tokens.json is the authoritative light/dark role source; generated theme-tokens.css/theme-tokens.js feed all screens and the #system design-kit documentation. The shared dark background/surface are #141916/#1D2420 with original green/olive accents and brown/orange primary actions. Stronger shared borders and readable chart tokens retain contrast without introducing a blue/grey page theme. qa_theme_consistency.py verifies token parity between Overview, store setup and inventory, matching primary actions, both token tables and mobile widths.

## Stage 7: Product details review

Pinned active backend aa95171c4a7ef58c5783774df19a71dbeaf4ad4c: catalog product/variant/unit projections and GET /catalog/products/{id}/quote. Counted goods show option-specific price, whole quantity, listed selection total and availability only (no exact merchant stock/private minimum). Fixed-price items have one add-to-bag action plus product questions. Negotiable items have distinct PricePal and listed-price choices. Options, stock/reservation availability and paused-store guards are rechecked in the sample interactions. Measured selections retain merchant-defined units, exact conversion/quantity rules and a base-unit line selection. Invalid quantities clear totals and disable the buy action. Production must request authoritative quotes using product/variant/unit identifiers and decimal strings; no local number is a commitment or stock reservation.

Images have thumbnail navigation, carousel controls and an enlarge modal. Gallery remains approved design scope with the previously recorded backend extension. Description/attribute details and pre-purchase guidance are expandable. Related products are merchant-exclusive. Public badges do not claim verification, ratings or fulfilment promises absent from the corresponding public contract. Stock-unavailable, paused-store and draft/inactive product states are covered. Cart badge counts product lines, avoiding fractional summed quantities across measured/count units.

qa_product_details.py checks fixed/negotiable routes, variant price/quantity, stock rejection, enlarged gallery, 14 cups → 3.5 kg → ₦11200 sample conversion, cart selection preservation and both themes at 320/390/1440 widths. Measured-goods PricePal negotiation remains a separate design step; no live quote/payment/backend requests are made.

## Stage 8: PricePal conversations review

Reviewed active Backend development aa95171c4a7ef58c5783774df19a71dbeaf4ad4c: conversation schemas/http and offer schemas/http. Buyer-store history remains shared; product negotiation context, offer/accepted states and seller control are distinct. Buyer and merchant views use separate message forms; merchant replies require takeover and are stored as seller messages. Merchant UI cannot open another store's thread. Control/review sample state is scoped by store/product, approximating negotiation state (production uses negotiation IDs and expected epochs).

Fixed-price questions never create discounts; ordinary product questions do not silently issue offers. PricePal remains scripted, not AI. A structured offer is reviewed separately from messages. Summary includes selected variant, quantity, goods amount, conditions, expiry and reservation policy; delivery acknowledgement must be checked before explicit acceptance. Accepted offers show a separate accepted/cart state. Product version, store acceptance and available stock are rechecked in the mock acceptance flow. Production must request a fresh server summary_token and send confirmed=true and delivery_terms_acknowledged=true; cached UI prices never establish authority.

Merchant request flow has explicit buyer consent/withdrawal and seller exact-total/conditions confirmation. A direct scoped seller offer maps to Issue.seller_total_minor with conditions_confirmed; a formal below-minimum ReviewRequest/ReviewDecision additionally needs an eligible pricing decision and expected_epoch from the backend. The generic awaiting-merchant-reply marker is UI-only pending a dedicated notification/status contract; it must not be implemented as an arbitrary below-minimum escalation. Full parallel negotiation IDs/epochs, eligible review decisions, async retries/delivery, reconnect and automatic handback timers remain backend integration work. Guest negotiation preservation is approved product scope but current cookie-auth route requirements need an explicit guest-to-relationship contract. No real messages/offers/financial commands are sent.

qa_conversations.py verifies question/offer separation, fixed price, explicit acceptance acknowledgement, scoped seller approval/reply/control, cross-store ownership boundary and 320/390/1440px themes. Measured-goods negotiation remains separately marked as incomplete; measured listed-price purchase remains available.

### Cart and checkout review — 23 October 2026

Backend development pinned to `ef74ca49b4e082fc09b4ef78d31995b72f30a7ad`. Reviewed mounted routers, cart_resource, cart/checkout request and response schemas, cart_manager, checkout_manager and OrderCreate. This is source inspection, not runtime integration.

- Active cart uses cookie/auth identity and PostgreSQL, merges product_id + store_id, accepts integer quantities and float prices. It has no variant, measured-unit or accepted-agreement association. Approved UI selections require contract extensions; do not flatten them into the current payload.
- Mounted POST /api/v1/cart/checkout accepts email, delivery_address, total_amount and items. Returns order_id, amount, payment_url and reference. The duplicate checkout_resource is not separately mounted. CheckoutManager creates a pending order before initializing Paystack. A failed or uncertain provider initialization must reconcile that pending order; it does not prove that no order exists.
- Email and delivery address map to API fields. Name, phone, pickup choice and delivery quote are design requirements without typed checkout support. Checkbox acknowledgement, preview contact state and payment controls are frontend-only. No real API/provider calls occur.
- The current client-supplied float total and generic item dictionaries do not establish authoritative pricing. Production needs server quotes, minor-unit money, variant/unit and agreement references, expiry/version/stock validation, fulfilment availability and fees, idempotent payment initiation, signed provider verification and payment-status reconciliation. Never trust this preview's calculated totals for charging.
- Bag groups stores, blocks invalid quantities and expired offers, and keeps accepted selections fixed until renegotiated. Checkout requires email and explicit review. Local payment attempts preserve a reference through pending reload; failure preserves items; confirmation consumes stock once and removes only that store's bag. The prototype creates its paid-order view only at confirmation; backend pending-order creation is an earlier, distinct transition.
- Illustrative delivery/pickup amounts and timelines remain labelled sample data. No serviceability/provider coverage is implied.
- Validation: qa_checkout.py passed shared light/dark themes at 320/390/1440 widths, pending refresh, failure preservation, one confirmation, other-store retention and expired-offer blocking.

Homepage CTA update: every product post now has Add to cart at listed price, including negotiable items. Talk price remains a separate action. Single-option counted items add one directly; multiple options prompt selection; measured goods open the existing measurement selection screen. Reuses the audited cart contract and its documented variant/measurement gaps above; no new API fields.

### Buyer orders review — 23 October 2026

Rechecked development SHA ef74ca49b4e082fc09b4ef78d31995b72f30a7ad: mounted order_resource, OrderManager ownership/transaction validators, request schema, enums, PaymentManager.release_payment. GET /orders/all and /orders/{id} support buyer-owned reads. Order statuses pending/processing/shipped/delivered/cancelled differ from the richer intended UI states; Preparing maps to processing and Dispatched to shipped. Completed, verified handover, pickup readiness and disputes must not be passed as enum values. Filters/search are browser-only over loaded sample records; real list pagination/search needs separate design/API work.

PUT /orders/{id}/cancel takes {reason, other_reason?}, exactly the six CancellationReasonEnum values. Other requires nonempty other_reason; omit it for other reasons. Updated sample form follows that schema. Current service does not enforce dispatch cancellation eligibility or initiate refunds/restock, so the UI's conservative pre-dispatch restriction and local stock/refund simulation require service policy extensions. No automatic refund promise is made.

POST /orders/{id}/release checks ownership, verified successful payment, unreleased confirmed transaction, noncancelled order and seller; credits wallet and sets delivered/released. It does not implement handover-code proof, three-day automatic release, item-level dispute holds or partial release. Those approved intended interactions remain explicitly marked preview simulations; production must add those safeguards before wiring them. No provider integration has been tested here.

Buyer orders now includes status counts, client search/no-results reset, compact linked item summaries, pending checkout recovery and payment reference on details. qa_buyer_orders.py passed search/reset, both themes at 320/390/1440 and Other-reason cancellation validation.

### Buyer cases and refund entry — 23 October 2026

Pinned backend ef74ca49b4e082fc09b4ef78d31995b72f30a7ad. Rechecked full repository tree and mounted routers: no dispute/return/refund/support resource is mounted. These screens intentionally represent approved product requirements requiring new authenticated services, case ownership, immutable line-level affected quantities, evidence storage/authorization, decision/review history, escalation, provider refund reconciliation and partial-fund holds. No API support or real fund hold is implied. Existing payment release lacks these safeguards as documented above.

Report form now accepts an affected quantity within the purchased line, integer for counted goods or six decimal places for measured goods, and multiple evidence file names (metadata only, never uploaded). It connects to buyer case tracking rather than the proposed staff workspace. Human request is browser state only; 48-hour escalation is intended policy, not a running service. The explicitly labelled decision-preview control leads into existing review/return/beneficiary gates. Cancelled orders without a resolution now have a standalone pending-refund status rather than crashing in the return-required journey. No refund amount, completion time or transfer is promised.

qa_buyer_cases.py passed reporting/case navigation, immediate human support request, shared themes at 320/390/1440, return decision navigation and cancelled-order fallback. Production implementation remains blocked on the new case/refund contracts, not on design review.

### Account settings — 23 October 2026

Backend review pinned ef74ca49b4e082fc09b4ef78d31995b72f30a7ad: mounted user_resources, UpdateUser, UserManager and identity/recovery.py. Profile PATCH /api/v1/user/update permits first_name,last_name,photo_url,phone; email excluded. UI edits names/phone and shows readonly email; no avatar upload is invented. Manager ignores blank values, so UI preserves a previous phone when blank. GET /user/me omits phone/photo_url although PATCH response includes them: production reload needs response contract alignment. Browser sample defaults are not API-derived records.

Security: PasswordBody uses current_password, hashed_password (new plaintext password despite its name), confirm_password; validates 8–128 chars uppercase/lowercase/digit/ASCII punctuation. Both PATCH /user/password/change and identity POST /password/setup invoke password_change. A recent password/Google session within five minutes is required. Existing password requires verification; passwordless account requires Google session strength. Success revokes sessions and clears cookies, followed by login. UI simulates recent authentication with an explicitly labelled checkbox; this is never a production reauthentication mechanism. Passwords are not stored. Google password setup view depends on provider metadata; production must expose has_password or equivalent so Google accounts with an existing password still require current_password. No account-linking/session-management/email-change endpoints are assumed.

Appearance reuses shared persistent theme controls. Discovery preference is browser-only, not a backend notification/recommendation setting. Settings routes are gated through existing login/return flow and linked from account menu. qa_account_settings.py passed guest gate, local profile save, all three tabs in both themes at 320/390/1440, mismatch validation and sign-out after sample password change.

### Merchant settings navigation — 23 October 2026

Confirmed development still ef74ca49b4e082fc09b4ef78d31995b72f30a7ad; rechecked store_resource, StoreUpdateRequest/hours validator and StoreManager.update_store ownership/suspension checks. Added merchant-only Store & selling settings links across account tabs. Personal profile/security/preferences remain shared. Store-details link opens existing setup step 1; hours opens step 2 directly. Existing PricePal and proceeds routes retain their previous documented backend gaps and sample indicators; no new settings fields/endpoints added. Schema supports store_name, description, logo_url, location, ACTIVE/INACTIVE, accepting_orders, merchant_presence and validated weekday hours. Logo remains the existing post-creation media flow. UI role visibility is navigation only, not production authorization.
Validation: qa_merchant_settings.py passed merchant-only visibility, buyer exclusion, availability deep link, PricePal/proceeds navigation, both themes at 320/390/1440.

### Assistant rename — 23 October 2026

Approved customer-facing assistant name is now **Marts** (previously PricePal). Updated feed, storefront, product detail/editor, conversation headers/greetings/takeover controls, merchant dashboard/navigation/settings and account selling links. Runtime controller labels migrate from old local sample state; scripted assistant messages migrate, while buyer and merchant message text is preserved. Backend /pricepal route identifiers and historic contract references are unchanged; no API payload or schema changes. Current product brief and brand-kit prose use Marts. Previously downloaded ZIP snapshots are unchanged.
Validation: existing conversation suite passed with the new name, including offer acceptance, fixed-price separation, merchant takeover/review and shared themes. qa_marts_naming.py verifies saved-state migration and no visible old name across representative screens.

### Notifications review — 23 October 2026

Reviewed mounted notification_resource, NotificationManager, NotificationCreate and Notification model at ef74ca49b4e082fc09b4ef78d31995b72f30a7ad. GET /api/v1/notifications?unread_only=bool lists owned records newest first; POST /read takes notification_id query; POST /read_all; DELETE /delete/{notification_id}. Read/delete manager enforces ownership. UI implements sample All/Unread, opening marks read, read-all and individual deletion, authenticated navigation and empty states. No deletion of real records or external sends occur.
Fields id/title/body/type/read/created_at are supported. Existing model/create path has no destination, entity ID or action payload: production linked orders/conversations require a safe typed destination contract; never infer destinations from message text or accept arbitrary URLs. Sample href is frontend-only. UI created maps to backend created_at; locally assigned IDs are demo-only. Preferences remain explicitly preview-only, not persisted notification channel choices. No notification-send/email route is called.
qa_notifications.py passed login gate, read/open, read-all, unread empty state, persisted deletion and both themes at 320/390/1440.

### Merchant fulfilment — 23 October 2026

Development remains ef74ca49b4e082fc09b4ef78d31995b72f30a7ad. Rechecked order_resource + OrderManager. GET list/detail uses buyer user_id ownership; it is not a seller-order listing API. PUT status requires merchant/admin but accepts buyer user_id and queries buyer-owned order without validating order.seller_id against current seller. Production requires seller-scoped access, verified payment checks, transition guards and appropriate buyer notifications; do not wire this preview to that route as-is. No real order mutation performed.

Dashboard sample order detail now offers packing checklist, Ready for dispatch intermediate frontend stage and confirmed dispatch with optional sample carrier/reference. Backend processing/shipped correspond to preparing/dispatched; ready stage, carrier and tracking fields lack a typed contract. These are explicit design requirements. Sample changes persist in local fulfilmentUpdates and synchronize report queue labels/counts without modifying fund buckets, stock, buyer handover or release. Buyer-held code is not shown. Disputed/completed sample records do not expose dispatch actions. UI merchant gating is not server authorization. Sample reporting records do not contain addresses or delivery quotes; none were invented.
qa_merchant_fulfilment.py passed action gate, prepare/dispatch/reload, queue synchronization, unchanged pending proceeds and both themes at 320/390/1440.

### Merchant payout journey — 23 October 2026

Reviewed wallet_manager.py, wallet_model.py and repository route inventory at ef74ca49b4e082fc09b4ef78d31995b72f30a7ad. WalletManager only credits verified released proceeds with reference de-duplication. No mounted wallet withdrawal, payout-status, KYC or beneficiary API. No production request fields can be mapped yet. Existing wallet amount is float; production payout ledger needs authoritative minor-unit amounts, atomic reservations, idempotency, verified beneficiary ownership and provider reconciliation.

New /#merchant-payouts screen and reference detail link from dashboard reporting payout action; account merchant proceeds link now uses the dashboard reporting model. Merchant+sample verification gates, amount review, explicit confirmation, local unique reference, processing allocation and itemised history reuse reportingBalances. Fees/net bank credit/timing are explicitly unconfirmed. Sample bank/name/account are fixed read-only prose; no real bank or identity info collected. Preloaded and earlier aggregate processing balance is disclosed separately from itemised requests. There is no simulated automatic success or money movement. No backend withdrawal/send endpoint called. Future failed/returned/completed payout states require reconciliation contract before implementing.
qa_payouts.py passed role/verification gate, review-before-confirm, one persisted request, balance allocation and both themes at 320/390/1440.

### Bank account setup and KYC — 23 October 2026

User explicitly requested designing ahead of backend support. Added merchant-verification workspace with overview, bank resolution/confirmation/review, individual or business KYC details/documents/review, pending/approved/correction states and resubmission. Fixed sample data and placeholder attachments only; no actual bank/identity details or document bytes stored. Explicit walkthrough controls simulate provider results.

Payout readiness now derives from separate bank verified + KYC approved states; previous blanket demo approvals restart. Bank changes simulate fresh sign-in, pause new requests, and preserve identity approval. Existing payout records stay unchanged. Connected from merchant account settings and payout verification entry. Design requirements and proposed API work in MERCHANT-VERIFICATION-DESIGN.md. Provider requirements and consent/retention remain to be settled during implementation; no definitive SLA or compliance claim.
qa_verification.py passed gates, correction/review, persistence, payout eligibility and bank change, plus themes/mobile. No backend commands or external messages sent.

Verification discoverability: added persistent Bank & verification merchant sidebar entry, a prominent status-aware overview prompt (not-started, under-review, changes-needed, complete), and a direct merchant account-menu link. Dashboard prompt is visible on mobile as well. No new data fields/API actions. Checked direct entry and responsive layout at 320/390/1440 in both themes.

Notifications layout correction: merchant sessions now retain the shared merchant workspace/sidebar and active Notifications item; buyer sessions retain their standalone layout. Header context follows merchant notification mode. Notification data/actions unchanged. Checked role layouts, one main landmark and both themes at 320/390/1440.

### Search and discovery — 23 October 2026

Reviewed mounted api/modules/search/http.py at ef74ca49b4e082fc09b4ef78d31995b72f30a7ad. GET /api/v1/search/products supports q<=100, store_id UUID, category<=100, page1..100, size1..50. Response items/page/size/consistency/eventual/scope has no total count. Service rehydrates only active-store published products at current SearchState revision; 503 Retry-After:5 is distinct from empty results. UI search uses local samples, not Elasticsearch integration. Sample counts and six-per-page controls are frontend-only; production cannot infer exact totals from this response and needs has_more/cursor or an explicit total contract.

Header marketplace search routes to search/{encoded query}; store/product-context searches preserve existing store scope. Results offer Products/Stores, supported category selector, links to product and store, empty state and explicit unavailable/retry preview. Store keyword search (name/description/location) requires a new backend endpoint and public identity filtering; no follow-store controls added. No price/negotiable sorting filters are invented. Existing storefront grid reused; homepage remains social feed. Contract and relevance differences between local substring matching and production query must be accounted for during integration.
qa_search.py passed header route/query refresh, products/store tabs, unavailable retry, empty results and both themes at 320/390/1440.

### Saved finds — 23 October 2026

Repository tree reviewed at ef74ca49b4e082fc09b4ef78d31995b72f30a7ad: no saved/wishlist endpoint. Browser-only saved IDs remain explicitly labelled. Proposed production persistence requires authenticated owner-only list/add/remove, guest merge policy, published-product/store-authority hydration and safe unavailable placeholders; no backend integration implied. Saving does not reserve stock, lock price or accept an agreement.
UI now includes All/Available/Unavailable counts, newest-saved-first, current listed prices and store links, existing option-aware Add to cart, removal, and generic placeholders for missing/unpublished/inactive-store records. No unpublished names/photos/prices are rendered in placeholders. Existing listed-price cart and variant/measurement contract gaps unchanged.
qa_saved.py passed empty, available, out-of-stock and missing states; remove and add-to-cart; local persistence; themes at 320/390/1440.

### Buyer feedback — 23 October 2026

Reviewed repository route/tree inventory at ef74ca49b4e082fc09b4ef78d31995b72f30a7ad: no review/rating API exists. Proposed store-experience review per completed order, 1–5 rating + 10–1000 character feedback, sample acknowledgement and one local record per order. Backend needs buyer ownership, server eligibility, duplicate constraint/idempotency, moderation/reporting policy, privacy-safe author display and public list/pagination. Product-level reviews, edits, replies and rating aggregates remain separate design decisions. No fake purchase-verification badge is shown on this new screen; fixtures and local entries are labelled.

Completed-order Leave a review links to write-review/{order}; store hero and feed feedback link to store-reviews/{store}. Review is separate from receipt/payment release and case/refund flows. Text escaped before rendering. Local only; no publication or external call. Existing static storefront star figures are illustrative fixtures and are not recalculated by local review entries.
qa_reviews.py passed completed-order eligibility, rating/text submission, one persisted review, store-feedback navigation and both themes at 320/390/1440.

Review rating presentation: display filled/empty stars plus a compact numeric score; input uses five labelled radio stars and fills through the selected rating. Accessible labels preserve numeric meaning. Data remains integer 1–5; no schema change. JS syntax checked.

### Product reviews and combined purchase feedback — 23 October 2026

Approved scope: one Review your purchase journey from a completed buyer order. Each previously unreviewed order line receives a 1–5 product rating and optional written feedback; store experience is optional and independent. Legacy store reviews are preserved while product reviews can still be added. Product reviews key local order+line index, listing product ID and merchant store ID, with purchased variant captured. Production must use stable immutable order-item IDs, authoritative buyer ownership, completion eligibility, one-review constraints/idempotency, listing/store identity and moderation/privacy safeguards. No shared cross-store catalogue merging. No review API exists in pinned backend ef74ca49b4e082fc09b4ef78d31995b72f30a7ad; frontend records are not a production contract.

Product details (including measured layout) show local listing-specific rating average/count, star summary and review section, selected option and No reviews yet. No fabricated product reviews or verified badges are seeded. Averages rounded to 1 decimal; star glyphs rounded to nearest full star, numeric score preserves precision. Store averages remain independent; optional store feedback doesn't inherit product ratings. Review submission neither releases funds nor resolves cases. No photos, helpful votes, seller replies, cross-device persistence or public publishing.
qa_purchase_reviews.py passed multi-item ratings, omitted optional store feedback, refresh/duplicate prevention, listing/variant scope, empty review state, shared themes at 320/390/1440. No actual purchase verification or review API calls performed.

### Help & support — 23 October 2026

Public support route is now a customer help hub rather than the proposed staff case console. Searchable buying/account/selling FAQs link to existing order, case, password, bank/KYC and payout flows. Merchant sessions retain shared sidebar and Help & support item; buyers/guests use public layout. Footer and account menu link here. Existing proposed staff console retained only on explicitly named support-workspace route for design review, with no public navigation; this is not real staff authorization.

No support API exists in reviewed inventory ef74ca49b4e082fc09b4ef78d31995b72f30a7ad. Content is frontend-only. Case list uses current browser sample orders, not a cross-role backend inbox. Production requires authenticated case ownership/merchant access, staff permissions and intake/reconciliation contracts. Human requests remain explicitly local; no tickets, email, chat or response-time promise. No external messages sent.
qa_help.py passed public help/no staff decision controls, article filtering/no-results/reset, role-specific shell, both themes at 320/390/1440.

### Remaining group 1/6: merchant order issues — 23 October 2026

Rechecked development SHA ef74ca49b4e082fc09b4ef78d31995b72f30a7ad and full tree: no case/return/refund API exists. Approved design ahead of backend. Added merchant-cases list and merchant-case/{id} workspace, sidebar entry and disputed sample order link. Sample fixture MP-1043 and browser order cases scoped to store 1; role gates are demo-only. Actual seller ownership, staff roles and shared buyer/merchant case identity require server contracts.

Case detail shows affected goods/quantity/amount, buyer report, safe sample evidence filenames, merchant response and proposed next step. Responses append timestamped local history; no buyer/support notification or refund decision. Independent support-decision and verified-return-delivery walkthrough controls are explicitly separate from merchant permissions. Return receipt or problem recording follows verified delivery; a problem requires notes and pauses automation. No stock, report money bucket, buyer order state or payout eligibility changes. Receipt does not close review window or bypass beneficiary/provider conditions. Human request and 48-hour escalation, 48-hour decision review and three-day return response remain intended policy, not functioning schedulers.

Production needs seller-owned case reads, stable affected order-line IDs/quantities and immutable order snapshots, private evidence access, versioned responses, reviewed outcomes, return arrangements/cost allocation, verified delivery events, receipt/problem operations and audited provider commands. Buyer and merchant sample case representations remain unconnected to a shared service; this is design review, not integration.
qa_merchant_cases.py passed merchant gate, response, support/delivery walkthrough, return-problem notes, persistence, unchanged held balance, unknown-case guard and themes at 320/390/1440.

### Remaining group 2/6: pickup fulfilment — 24 October 2026

Rechecked development branch: ef74ca49b4e082fc09b4ef78d31995b72f30a7ad unchanged. Existing checkout lacks typed pickup, notification proof, collection deadline and handover-code APIs; these are approved proposed design requirements. New pickup queue in merchant sidebar/dashboard and per-order pickup detail. Existing buyer pickup orders link to collection details, plus standalone sample PICKUP-DEMO-01. Sample buyer view masks/reveals the handover code; merchant must enter buyer-provided code at physical handover. Real access must check purchaser/store ownership, not role alone (role-based sample switching is walkthrough only).

Ready and buyer notice are independent events; collection window begins after both. No external notice sent. Seven-day deadline, overdue state, buyer-agreed new arrangement and support request are local design states. No automatic cancellation/refund/release on missed collection. Verified handover never consumes stock twice or moves proceeds. Cancelled/disputed orders block merchant actions; already handed-over orders initialize collected. Demonstration code is not a security implementation: production requires server-held one-use secrets, retry/rate limits, expiry/regeneration, audited authority and idempotent transition validation. Sample clock controls are not real timestamps/notifications.

qa_pickup.py passed role gate, readiness vs notice clock, bad/good code, overdue blocking, buyer code view, reload, unchanged reporting proceeds and both themes at 320/390/1440. No provider or notification calls. Remaining groups: payout exceptions, verification exceptions, general support requests, shared system states; final consistency review/handoff follows.

### Remaining groups 3–6 — 24 October 2026

Added payout delay/failure/return/reconciliation, bank-lookup/mismatch and KYC rejection/resubmission, general support requests/history/replies, and shared system-state gallery linked from design system. Public missing routes use the missing-state pattern. Merchant shells remain consistent. New implementation requirements and state semantics documented in REMAINING-UI-DESIGN.md.

All four groups are local previews ahead of backend. No external messages, identity checks, bank lookups, transfers or ledger operations performed. Outcome controls explicitly simulate independent provider/staff events, not user permissions. Production requires server authority and reconciliation. All six originally remaining groups now have design coverage and await end-to-end user review.

Validation: qa_remaining_ui.py passed financial state transitions, verification corrections, support identity filtering and responsive themes. Focused regression tests for pickup, KYC, purchase reviews and merchant cases passed unchanged against this source. Shared dark palette visually checked. Existing legacy test expectations may describe earlier designs; named current checks are the validation evidence for this revision.
