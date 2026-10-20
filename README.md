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
- ESLint currently reports 18 errors and 4 warnings. All 14 files with errors are
  unchanged from the original checkout; newer rules expose existing React state,
  purity, and component-creation patterns. Checks remain enabled.
- ESLint 9.39.5 is retained for the current Next plugin peer ranges; it carries an
  upstream support warning. ESLint 10 needs coordinated plugin upgrades.
- TypeScript 6.0 is pinned within the parser's supported `<6.1` range. UI libraries
  are updated within their compatible major lines rather than rewritten for new
  major APIs during a runtime upgrade.
- Jest runs, but there are no frontend tests yet. No complete checkout, live
  payment, email, upload, or social-login flow was verified.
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
and absent frontend tests are foundation backlog items, not accepted launch evidence.

Browser authentication must migrate from localStorage JWTs to the backend
HTTP-only cookie/session contract, including CSRF, exact-origin requests, OAuth
and logout/revocation. See `docs/security/browser-auth-v0.1.0.md` in the backend
repository. This requirement is recorded; current runtime code is not yet migrated.

Day-to-day implementation status is tracked centrally in the backend repository at
`docs/implementation/status.md`, generated from `tracking/work-items.json` in that
directory. Update the same task/evidence register for frontend and backend work;
follow roadmap v0.3.0 rather than maintaining a second conflicting progress list.

Browser verification: install Chromium with `npx playwright install chromium`, run
`npm run build`, then `npm run test:e2e`. The harness starts a local production
frontend and mocks unauthorized API responses; it does not use live accounts.
See `Backend/docs/implementation/testing.md` for isolation rules and limitations.
