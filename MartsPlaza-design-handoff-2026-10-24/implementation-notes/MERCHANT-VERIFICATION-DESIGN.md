# Merchant bank account and KYC design

Approved design direction, ahead of backend implementation. All current controls use fixed sample values and placeholder document names. No banking credentials, BVN, NIN, selfie, actual ID or uploaded document is collected. No provider or message service is called.

## Entry and navigation

Account → Store & selling settings → Bank account & verification. Payout readiness also links here. One workspace, separate Overview, Payout bank account, Identity & business sections. Only merchant preview sessions see the workspace. Real authorization must be enforced on the server.

## Bank journey

Not started → resolve account name → confirm ownership and beneficiary → pending review → verified OR changes needed. Resolution is not verification. A mismatch returns to account selection. Verified bank details remain masked in summaries. Changing a beneficiary requires fresh authentication and reverification, pauses new requests, and cannot change an existing payout’s beneficiary snapshot. The preview simulates recent sign-in explicitly; production must enforce it independently.

Proposed fields: bank identifier, account number, provider-resolved account name, beneficiary reference, owner type, ownership confirmation, verification status/reason and timestamps. User-editable account name must never substitute for provider resolution. Do not return full bank account details unnecessarily. Provider tokens and verification material belong server-side. Account matching rules and eligible account types require provider confirmation.

## KYC journey

Details → documents → review and confirmation → pending → approved OR changes needed → corrected documents → resubmission. Individual and registered-business seller paths are distinct. Draft and correction are frontend workflow states; authoritative review decisions belong to the verification service. Do not allow the merchant client to submit approved=true.

Proposed individual details: legal names, date of birth, residence country/address, accepted government ID and address evidence. Business path adds legal business name, registration reference/evidence and authorised representative identity. Beneficial-owner, authority, address-proof, liveness and other requirements must be confirmed with the selected provider. These screens are a proposed baseline, not a claim of regulatory sufficiency. No definitive accepted-document list or review SLA is promised.

Production consent must identify purpose, provider, privacy notice, retention and handling before collection. Only placeholder filenames are attached in the preview. Production uploads need private storage, authorisation, content/type/size checks, retention/deletion policy and audited access. Do not place document URLs in public store responses or chat. Resubmission must retain review history and the affected revision.

## Payout readiness

Bank verified AND KYC approved → sample payout request enabled. Either incomplete → request disabled. Store setup and product preparation remain available. Eligibility for pre-verification payments requires a separate provider/product decision. Changing bank does not invalidate approved identity review, but does pause new payout requests until bank approval. A blanket legacy verified boolean is replaced in the preview by the two states; old demo approvals restart as not started.

## Required backend work

No bank/KYC API exists in the reviewed backend SHA ef74ca49b4e082fc09b4ef78d31995b72f30a7ad. Needs authenticated seller-owned draft/read/update/submit operations; bank-resolution/review; secure document uploads; immutable submission revisions; provider webhook verification/reconciliation; status/reason history; rate limiting; fresh-auth bank changes; idempotency; notification destinations; payout eligibility checks server-side. Existing payout requests must snapshot beneficiary IDs. HTTP errors must distinguish validation, mismatches, provider unavailability and stale revisions without exposing sensitive data.

## Validation

qa_verification.py checks role access, bank resolution/confirmation, separate KYC gate, business document review, correction/resubmission, approved-state persistence, payout gate and bank-change suspension. Overview/bank/KYC checked in shared light/dark themes at 320/390/1440 widths. No live provider, document processing or compliance validation performed.
