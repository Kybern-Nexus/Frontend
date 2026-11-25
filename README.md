# MartsPlaza frontend

Current guidance: 25 November 2026. Runtime/package versions are pinned in
`package.json`, `package-lock.json`, `.nvmrc` and `.node-version`; use Node 24.22.x
and npm 11. The public application uses the approved MartsPlaza design and **Marts**
negotiation assistant. Backend `docs/implementation/status.md` is the shared
progress register; a successful build is not acceptance of every customer flow.

## Local development

```sh
nvm install
nvm use
npm ci
cp .env.example .env.local
npm run dev
```

The default frontend address is http://localhost:3000. Preserve your configured
ports. Set the **server-only** `API_INTERNAL_URL` in `.env.local` to the backend
origin reachable from this process (use the Compose service origin inside Docker).
Browsers use relative `/api/v1/` routes. Never put signing, payment, SMTP, storage
or model secrets in `NEXT_PUBLIC_*` variables. Keep all actual env files private.

`SITE_ORIGIN` / `SITE_INDEXING_ENABLED` configure deployment identity and indexing;
keep development indexing disabled. A deployment's provider keys/endpoints remain
backend configuration; the frontend does not contain a second test-only checkout.

## Verification and deployment

```sh
npm test
npm run lint:baseline
npm run type-check
npm run build
npx playwright install --with-deps chromium
npm run test:e2e
npm run build:vinext
npm audit --package-lock-only --audit-level=low
```

`npm test` uses Node's test runner, including the actual workerd session-transport
regression; it is not Jest and does not accept `--runInBand`. The lint baseline is
empty. `type-check` generates route types first. The `build` script uses webpack;
Cloudflare deployment uses the separate Vinext/Vite bundle. `npm ci` installs the
committed lockfile without selecting fresh versions.

The development workflow requires verification, full dependency/SBOM and secret
history gates before Cloudflare publication. Current action versions are pinned
by immutable commits. Details and limitations are in
[the pipeline guide](docs/security/devsecops-pipeline.md). Hosted results are
recorded in Backend's evidence register; old upgrade-time lint/audit counts are
historical and are not the current baseline.

The default Playwright suite uses controlled API fixtures plus a native proxy
contract. It does not establish real financial, Google-consent or courier outcomes.
For real local cookie/API browser checks, prepare Backend's isolated migrated
`backend_verify` database and dedicated Redis DB15, then follow its testing guide;
`MARTSPLAZA_BROWSER_INTEGRATION=1 npm run test:e2e` enables the separate identity
journeys. Synthetic accounts are scoped and cleaned up; external providers are
blocked. System Chromium may be selected with
`PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH=/usr/bin/chromium`.

## Application and security contracts

- Authentication uses HTTP-only access/refresh cookies, CSRF, coordinated refresh
  and revocation through the same-origin proxy. Legacy browser token keys are
  removed, never used for authority. SSR validates the backend session. Cloudflare
  session fetches use manual redirect handling and reject redirect responses.
- Existing password accounts connect Google only after a browser-bound explicit
  password confirmation. New or already-linked Google accounts retain their
  normal flow. Actual Google account consent is separate acceptance.
- Merchants use `/inventory` for catalog/variant/unit/stock management and their
  store workspace for setup/operations. Users select stores/products by names;
  internal database IDs are not UI labels or manual selection instructions.
- The marketplace feed, exclusive storefronts, conversations, offers, cart,
  orders, proceeds, wallets and support screens consume their scoped backend
  contracts. Their current implementation and acceptance status is recorded
  centrally, not as a second completion list here.
- Public product/store media uses managed same-origin WebP variants; private
  merchant/review routes remain separate. Arbitrary source hosts are not fetched
  by the browser image loader. CDN revocation and real-device budgets retain
  their own acceptance requirements.
- Payluk test/live share the same workflow with matching keys/endpoints and
  financial guards. Current one-line/store-credit and partial-scope limitations,
  exact fee/commission contracts and provider acceptance are in Backend's current
  fixed five-item checklist. Bank confirmation is not identity/CAC approval or
  a bank receipt. MartsPlaza delivery uses Shipbubble; merchant delivery is deferred.

## Source of truth

Backend `docs/README.md` links the current product, architecture, commercial and
bank-only launch policies; `docs/implementation/status.md` is generated from
`tracking/work-items.json`. Follow its evidence rules for both repositories.
Historical reported provider journeys do not certify later adapter changes or
production acceptance. Keep real financial payloads and credentials out of Git.

Use [the approved UI reference](docs/design/approved-ui.md) before changing screens.
The handoff defines visual design; sample balances, successful mocks and prototype
states never grant verification, payment, refund or staff authority.
