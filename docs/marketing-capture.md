# Marketing asset capture (v1)

Generate authentic guest-facing UI source material for MartsPlaza creative production. This is a separate Playwright runner, not an E2E test or a CI job. It does not use the synthetic E2E fixtures or change the existing test configuration.

## Prerequisites and safety

- Use the existing frontend checkout and its supported Node/npm versions (see package.json). Install dependencies and the Chromium browser with `npm ci` and `npx playwright install chromium` if needed.
- Use `https://dev.martsplaza.com` or a running local HTTP loopback frontend connected to a controlled demo backend. Production, waitlist submission, authenticated user journeys and real customer data are out of scope.
- Prepare a curated demo store and product with marketing-cleared media. The chosen product must appear on the initial discovery feed and be visible on its public product/store pages. Confirm all data visible in the captured feed and store is approved for creative use, not just the chosen product.
- The runner uses fresh anonymous contexts, blocks non-read HTTP methods, external navigations, external API requests, service workers and WebSockets. It allows HTTPS visual subresources. These are browser-side protections, not a substitute for an isolated/demo backend.
- Do not use a personal browser profile, real credentials or customer conversations. No auth state, network traces or credentials are saved. Review all output manually; the runner cannot guarantee that images, names or other visible information are safe for publication.

## First capture

From the Frontend repository root (replace values with approved demo data):

```bash
export MARKETING_BASE_URL=https://dev.martsplaza.com
export MARKETING_DEMO_DATA_CONFIRMED=1
export MARKETING_STORE_ID='<demo-store-uuid>'
export MARKETING_STORE_NAME='<exact visible store name>'
export MARKETING_PRODUCT_ID='<demo-product-uuid>'
export MARKETING_PRODUCT_NAME='<exact visible product name>'
npm run capture:marketing
```

Use `MARKETING_VIDEO=0 npm run capture:marketing` for stills only. The runner respects `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH` if already configured. It does not launch or seed a local server automatically.

To retry a subset, set `MARKETING_SCENES=mobile-store,desktop-store` before running the command. Accepted scene names are `mobile-feed`, `mobile-product`, `mobile-store`, `desktop-feed`, `desktop-product`, and `desktop-store`.

## Outputs

Each run gets its own `test-results/marketing/<run-id>/` folder (already ignored by Git).

- Six scene folders: mobile/desktop × discovery feed, product detail and store profile.
- High-DPI PNG viewport screenshots, a separate selected discovery card, and a secondary product-detail capture.
- Optional raw WebM footage with short holds and scrolling. This is capture source footage, not a polished MP4 or a live checkout demonstration.
- `manifest.json` describes source, capture time, routes, viewport sizes, assets and run status. A failed scene does not prevent subsequent requested scenes from running. Failed scene assets are removed; successful captures remain local. The manifest records `requestedScenes`, `failedScenes`, and per-scene warnings and image diagnostics. Status is `complete`, `complete-with-warnings`, `partial`, or `failed`; any failed requested scene produces a nonzero exit status. Incidental feed/store image issues generate warnings; missing or incomplete selected-card/product images fail that scene. Image HTTP diagnostics include status and resource path, omitting URL query strings. Keep these diagnostics internal.

The mobile viewport is 390 × 844 CSS pixels; desktop is 1440 × 900. Screenshots use device scale factor 2. Video uses the viewport-sized recording target. Browser chrome and address bar are not part of the captured page; in-page URLs, identifiers and other sensitive details still require review.

Only share a reviewed, complete bundle with the creative team (e.g. zip the reviewed run directory and upload to a private approved location). Do not commit output files or publish them automatically. Keep the manifest internal; the development address must not be used in public campaigns.

## Validation and next increments

Run `node --test scripts/marketing-capture.test.mjs` to check configuration, network policy, scene selection, media decisions and image-diagnostic helpers, then execute a capture on the actual demo dataset and inspect all images/videos. The browser selectors are based on existing E2E coverage; they still require a real capture smoke test. If a product is absent, select or seed an approved product visible in the feed instead of weakening the checks. External fetch restrictions may need narrowly reviewed allowances if the deployment uses different asset infrastructure.

Later: dedicated synthetic buyer and seller sessions, seeded conversation and negotiation captures, checkout review without order/payment submission, seller dashboard, brand-asset export, repeatable camera/scroll actions, and an opt-in CI workflow with private artifacts. Keep those separate from this anonymous read-only baseline.
