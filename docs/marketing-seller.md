# Marketing capture — seller experiences (Phase 03)

Independent read-only runner for the authenticated merchant workspace. Reuses the Phase 02 browser request policy. Existing public and conversation runners are unchanged.

## Scope

- Dashboard (`/seller`): workspace overview, 30-day reporting, paid merchandise chart when present, fulfilment deadlines and Marts activity.
- Inventory (`/inventory`): overview and the selected merchant product.
- Existing product editor (`/add-product?id=<uuid>`): product details and category controls. No edits or submissions.
- Mobile 390 × 844 and desktop 1440 × 900, screenshots at device scale factor 2, optional raw WebM recordings.

Prepare a dedicated demo seller with an existing curated store and product visible in the inventory. Use synthetic business records, product prices, proceeds and analytics; the runner does not generate transaction history or fabricate reports. The authenticated GET store and merchant product responses must match the expected names and product UUID. The selected product ID is explicitly separate from Phase 01's public product ID.

## Run locally

From the frontend checkout, reuse the Phase 02 seller credentials if they are still in the current shell. Set the following variables using your own approved demo values:

```bash
export MARKETING_BASE_URL=https://dev.martsplaza.com
export MARKETING_DEMO_DATA_CONFIRMED=1
export MARKETING_DEMO_ACCOUNTS_CONFIRMED=1
export MARKETING_STORE_NAME='<exact demo store name>'
export MARKETING_SELLER_PRODUCT_ID='<merchant product UUID>'
export MARKETING_SELLER_PRODUCT_NAME='<exact demo product name>'
export MARKETING_SELLER_EMAIL='<demo seller email>'
```

On macOS zsh, if the password is not already set:

```zsh
read -rs 'MARKETING_SELLER_PASSWORD?Demo seller password: '; echo
export MARKETING_SELLER_PASSWORD
```

```bash
node --test scripts/marketing-capture.test.mjs scripts/marketing-conversations.test.mjs scripts/marketing-seller.test.mjs
MARKETING_SELLER_SCENES=mobile-dashboard MARKETING_VIDEO=0 npm run capture:seller
npm run capture:seller
unset MARKETING_SELLER_PASSWORD
```

Valid scene names: `mobile-dashboard`, `mobile-inventory`, `mobile-editor`, `desktop-dashboard`, `desktop-inventory`, `desktop-editor`. Comma-separated subsets are supported. Set `MARKETING_VIDEO=0` for stills.

## Outputs and review

Output directory: `test-results/marketing-seller/<run-id>/`, already ignored by Git. Each scene contains named viewport screenshots and optional `journey.webm`; manifest records captured files, warnings and failures. The reporting view uses genuine 30-day data, not projected revenue. Missing chart or obscured screenshot targets are warnings, not invented assets. The target visibility check checks center-point hit testing, not full occlusion; review visually. Recordings may include loading frames. Failed scenes are removed independently, and a partial run exits nonzero.

Login takes place before recording in a separate context. Session state stays in memory. Recording contexts block non-read HTTP requests and WebSockets, service workers are disabled. Login is the sole explicit write exception; the runner never creates products, records stock movements, saves edits, issues orders or requests payouts. As with earlier phases, browser restrictions are not a substitute for an isolated demo backend; application-side effects may still exist.

Merchant pages can expose internal product floors, margins, stock, revenue, business identifiers and personal details. Use only approved synthetic values and inspect every PNG and video before sharing; redact anything unsuitable for publication. No credentials, session files, raw API responses, or traces are exported. Do not commit output files.

## Validation

The routes and selectors derive from existing identity E2E tests. This new runner still requires a live smoke test, and the helper tests must be executed locally. Empty-state reports are legitimate, but missing business data should not be portrayed as real commercial performance. Phase 04 will improve component isolation, complete visibility validation, geometry and recording boundaries.
