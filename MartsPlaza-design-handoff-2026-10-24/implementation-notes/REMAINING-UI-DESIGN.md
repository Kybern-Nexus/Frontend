# Remaining UI groups — ready for design review

24 October 2026. These screens extend the approved product direction ahead of backend implementation. No live financial, identity or support service is connected. Reviewed backend baseline: ef74ca49b4e082fc09b4ef78d31995b72f30a7ad.

## 3. Payout exceptions

Existing payout reference → Processing/Delayed → confirmed Completed or Failed. Completed may later receive a Returned event. Failure/return alone does not restore available funds; a separate confirmed ledger reversal does. Reconciliation is idempotent in local sample state. Completed requests stay deducted from available and leave processing. Delayed and unresolved failure/return remain reserved; no duplicate retry. After reconciliation, a new request needs current verification and a new reference. Provider-event controls are walkthroughs, never merchant authority.

PayoutAccounting preserves older aggregate requests as a legacy reserve and derives new records from per-request outcomes. Production requires a server ledger, atomic minor-unit reservations/reversals, idempotency, signed provider callbacks and authenticated status retrieval. Client calculations must not be used to charge or transfer money. Status/reason/timestamps, beneficiary snapshots, reversal reference and staff escalation are proposed contract fields.

## 4. Verification exceptions

Bank lookup unavailable retains the existing verification state; retry doesn't submit or approve a beneficiary. A confirmed sample name mismatch sets correction and pauses new payouts. KYC Not approved preserves previous-state history and offers review via support or a corrected submission. New submission clears placeholder documents and starts a new draft; it is not approval. Final provider eligibility, document requirements, decision reasons, retention, appeals and service response times remain unconfirmed. Explicit exception controls are not actual provider outcomes.

## 5. General support requests

Help centre → sample request → reference/detail → replies → resolved/reopened walkthrough. Topics include account, order, bank, identity, payout and other; related reference preserved. Requests are scoped to local sample session identity, including merchant/buyer distinction when no email. This is UI filtering, not real security. No real email, staff message, ticket, notification or upload. General support cannot mutate financial state or close item disputes. Existing item cases remain distinct.

Proposed server contracts: authenticated request creation/read/reply, ownership/staff authorisation, stable related-entity IDs and permission checks, rate limits, attachment/privacy policy, audited state transitions, pagination and notification destinations. Never expose sensitive account data or put private identity files in public messages. No response-time promise.

## 6. Shared system states

Design kit links to loading, offline, expired session, access denied, missing content and uncertain error patterns. Existing unknown routes use the new missing pattern. Loading has a polite busy status/skeleton; no artificial timer. Pattern gallery does not simulate actual network loss or session expiry. Production needs real request/session/permission mapping and safe return destinations. Financial uncertainty requires status reconciliation before retry, not blind resubmission. Error/empty states remain distinct.

## Verification

qa_remaining_ui.py: completed/returned/reconciled accounting, no early balance restoration, bank unavailability/mismatch, rejected KYC/resubmission, support create/reply/resolution/reopen/identity scope, all six system states and both themes at 320/390/1440.
Regression: qa_pickup.py, qa_verification.py, qa_purchase_reviews.py, qa_merchant_cases.py passed against the same source. Visual inspection of dark merchant system-state layout completed.

All six remaining groups now have design screens. Full product-level review and implementation planning are still required. Native Figma library parity, live service integration and definitive policy/provider approval are not established by this prototype.
