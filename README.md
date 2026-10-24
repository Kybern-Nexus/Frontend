# MartsPlaza frontend

Next.js 16.4.2, React 19.3.1, TypeScript 6.0.3, and Node 24.22.0 LTS.
The existing UI is being reviewed against the approved MartsPlaza product design;
build success does not imply all marketplace journeys are connected.

## Development

Use Node 24.22.0 (recorded in `.nvmrc` and `.node-version`) and npm 11.
With nvm installed:

```sh
nvm install
nvm use
npm ci
cp .env.example .env.local
npm run dev
```

The application runs on http://localhost:3000. Configure the public backend base
URL in `.env.local`. Never put backend signing, payment, SMTP, storage, or model
secrets in `NEXT_PUBLIC_*` variables: these are exposed to browsers.

## Checks and builds

```sh
npm run type-check
npm run lint
npm run build
npm test -- --runInBand
npm audit --omit=dev
```

`type-check` generates Next route types before running TypeScript. The production
build uses the default Turbopack compiler. ESLint uses the flat configuration in
`eslint.config.mjs`; `next lint` is no longer available. `npm ci` uses the committed
lockfile rather than selecting fresh versions on every install.

The Dockerfile uses Node 24.22.0 and standalone output, including public assets
and generated static files. A full image build was not part of the upgrade checks.
For a local standalone launch after `npm run build`:

```sh
cp -r public .next/standalone/
mkdir -p .next/standalone/.next
cp -r .next/static .next/standalone/.next/
node .next/standalone/server.js
```

## Compatibility and remaining findings

- Production build and type-check pass; standalone root/login/home and asset
  responses were verified on Node 24.22.0.
- Production dependency audit reports zero known vulnerabilities as of 2026-10-19.
- Full tooling audit still reports 24 development-only findings (5 high, 19 moderate),
  primarily inherited through ESLint/Jest dependency trees. No incompatible audit
  downgrades or forced peer installation flags were used.
- Full ESLint still reports 13 errors and one warning. The exact baseline guard
  passes without new allowances; D-02 removed five errors and one warning by
  retiring the localStorage-only product entry pages. Remaining findings stay
  tracked for their relevant modules.
- ESLint 9.39.5 is retained for the current Next plugin peer ranges; it carries an
  upstream support warning. ESLint 10 needs coordinated plugin upgrades.
- TypeScript 6.0 is pinned within the parser's supported `<6.1` range. UI libraries
  are updated within their compatible major lines rather than rewritten for new
  major APIs during a runtime upgrade.
- Jest has no component tests yet. Playwright covers the baseline and D-01
  identity journeys below. Complete checkout and live provider flows remain
  unverified.
- The unused old database client/packages and obsolete commented auth code were
  removed. All database access should go through the MartsPlaza backend.

The backend repository contains the approved product specification, PricePal
specification, architecture draft, and dependency maintenance record under `docs/`.

## Implementation baseline

The backend repository is the canonical location for shared contracts. Start with
`docs/README.md` there: product and architecture v0.5.0, the implementation plan,
and the testing/security/launch-readiness contract. Frontend component/browser
checks, authorization/privacy boundaries, accessible offer forms, performance/SEO
and telemetry are part of each implementation slice. The existing lint findings
are tracked backlog items; browser coverage is described below and does not
constitute launch evidence.

Browser authentication uses HTTP-only access/refresh cookies through same-origin
`/api/v1/` routes. Configure the upstream with server-only runtime
`API_INTERNAL_URL`; no API host or credentials are baked into browser bundles.
Merchant server rendering validates the session before supplying page content.
CSRF, refresh rotation, cross-tab coordination and revocation are specified in
`Backend/docs/security/browser-auth-v0.3.0.md`. Legacy token keys are removed,
never read for authorization.

Day-to-day implementation status is tracked centrally in the backend repository at
`docs/implementation/status.md`, generated from `tracking/work-items.json` in that
directory. Update the same task/evidence register for frontend and backend work;
follow roadmap v0.3.0 rather than maintaining a second conflicting progress list.

Browser verification: install Chromium with `npx playwright install chromium`, run
`npm run build`, then `npm run test:e2e`. The harness starts a local production
frontend and mocks unauthorized API responses; it does not use live accounts.
See `Backend/docs/implementation/testing.md` for isolation rules and limitations.

D-01 real identity browser checks: run the backend isolated migrations first,
then `MARTSPLAZA_BROWSER_INTEGRATION=1 npm run test:e2e`. This starts the real
backend against `backend_verify` and Redis DB15, creates synthetic accounts and
cleans up only those accounts. No real SMTP, payment or Google requests are
allowed. System Chromium can be selected with
`PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH=/usr/bin/chromium`. On this restricted cloud
host use `npm run build -- --webpack` (Turbopack's internal socket is restricted).
The normal Dockerfile still builds with Next's default builder.

D-02 inventory is at `/inventory` inside the authenticated merchant layout. It
uses the PostgreSQL catalog API for drafts, prices/minima, variants, merchant
measures, publication and stock history. `/add-product` and its details route
redirect there; old localStorage product drafts are not imported. A lost stock
response can be retried with the same form details and command while this page
stays open. After reload/navigation, check history before re-entering an uncertain
change. Buyer discovery/storefront and checkout UI remain their later modules.

D-03 adds product-photo upload to `/inventory` and the canonical discovery `/` page
with text, exact store UUID and category search. The backend indexer/search profile
must run. Published product images use server-generated, metadata-stripped WebP
sizes through the same-origin public media route; private APIs remain no-store.
There is no hardcoded R2 image host allowlist. See the backend's
`docs/search/projections-and-media-v0.1.0.md` for cache revocation limits and provider
configuration. This is the discovery foundation; the planned complete feed,
exclusive storefront and SEO acceptance remain E-01/E-06.
