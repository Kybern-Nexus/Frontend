# Seller listing usability

The add/edit product workspace keeps the approved brand tokens and existing
layout. Simple products now use an automatic Default option and server-generated
product code. Pricing, available quantity and negotiation remain visible;
colour/size/flavour options appear after an explicit choice. Optional codes and
selling-unit details are in Advanced Settings. Saved options are deactivated,
never silently deleted; existing code/attributes/price/minimum overrides persist.

`ProductEditor` owns orchestration and staged API saves; `ListingVariations`
provides the progressively disclosed options; `lib/listing.ts` centralizes names,
combination generation and helper text. Selection and feedback reuse shared UI.

Screenshots show actual components in an isolated browser harness using synthetic
API fixtures. Before images used a plain harness background; final images include
the actual app layout theme classes. These are local UI evidence, not deployment
screenshots. Photos remain product-level, matching the existing API.

See Backend `docs/implementation/evidence/seller-listing-usability-2026-12-07.md`
for database/API compatibility and verification details.

## Seller walkthrough

1. Open Inventory and choose Add product. Enter the name, category and photos.
2. Enter Selling Price and Available Quantity. Zero means out of stock.
3. Keep “No, my product has only one option” for a simple listing. Set the lowest
   price if the product is negotiable, then save a draft or publish.
4. For different colours/sizes/flavours choose Yes. Add named choices or individual
   options, then set the quantity and any price/minimum differences for each.
5. Open Advanced Settings only to use your own product codes or configure exact
   measured selling units. Leaving a new code empty lets MartsPlaza create it.
6. When editing, existing codes and option facts remain. Available Quantity can
   be corrected without changing stock already held for orders. If the product
   changes while you edit, reload it and review the latest details before saving.

## Repeating verification

From Frontend: `npm test`, `npx tsc --noEmit`,
`npx playwright test --config playwright.listing.config.ts`, and
`npm run test:controls`. Browser runs require Chromium/Playwright installed.
`PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH` may select a system Chromium executable.
The listing fixture does not require external provider credentials.

For actual API/photo verification use the repository's isolated backend browser
setup with `MARTSPLAZA_BROWSER_INTEGRATION=1` and
`MARTSPLAZA_BROWSER_EDITOR_REVIEW=1 npx playwright test`. It requires the isolated
`backend_verify` database, migrations and local test services, never a production
account. Follow the backend verification isolation instructions first.
