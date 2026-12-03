# Marketing capture — advanced component extraction (Phase 04)

Phase 04 is an opt-in extension of the existing public, conversation and seller capture commands. It preserves the original runners and adds reviewable UI components, style/geometry metadata, selected browser-delivered media and approximate recording markers. It does not generate editable design files or true 3D models.

## Development targets

All three commands accept the existing public development origin or HTTP loopback. For a trusted private IPv4 LAN demo server, set `MARKETING_ALLOW_PRIVATE_LAN=1` and `MARKETING_BASE_URL` to its exact HTTP origin (including port). Only RFC1918 private address ranges are allowed with this opt-in. Public production origins, link-local addresses, credentials, query strings and non-root paths are rejected. Use dedicated synthetic accounts and a trusted isolated network: HTTP LAN credentials are not encrypted in transit. The opt-in applies only to the configured target, not every LAN host.

## Enable component extraction

Keep the environment variables from the corresponding earlier phase. Start with a single scene and no video:

```bash
MARKETING_COMPONENTS=1 MARKETING_SCENES=mobile-feed MARKETING_VIDEO=0 npm run capture:marketing
MARKETING_COMPONENTS=1 MARKETING_CONVERSATION_SCENES=mobile-buyer MARKETING_VIDEO=0 npm run capture:conversations
MARKETING_COMPONENTS=1 MARKETING_SELLER_SCENES=mobile-dashboard MARKETING_VIDEO=0 npm run capture:seller
```

Then run each complete phase with `MARKETING_COMPONENTS=1` and the usual capture command. Remove scene-subset settings to capture all layouts. Existing demo identity verification and network restrictions still apply. In the conversation runner, the existing exact same-origin offer-summary POST exception is retained for preview; the seller recording runner now uses the strictly read-only policy. Never use real accounts, customer data or production data.

## Assets and geometry

Each successful scene includes `components/index.json` alongside independent PNGs and any eligible image exports. The index contains component IDs, asset paths, viewport-relative CSS pixel bounds, viewport size, device-pixel ratio, page scroll, selected computed CSS properties, media references and skipped targets. It does not include DOM dumps, raw input values, credentials or source media URLs. Screenshots themselves can contain sensitive values; review them manually.

Component selections are based on the existing verified locators. Examples include the selected product card and large image within it, product/store title, cart control, message text and its immediate parent candidate, negotiation selector, review control, offer/deal-review panels, published-products card, reporting chart, fulfilment and activity sections, inventory card and editor fields. Some targets may be absent or oversized. A message parent candidate is not guaranteed to be the entire visual bubble. Optional components can be skipped with warnings without failing the original scene.

Before capture, the extractor centers the target, checks fonts and target image readiness, verifies full viewport bounds and overflow clipping, samples 25 points with hit testing, and checks geometry after the screenshot. This is conservative and not pixel-perfect, including for non-interactive overlays, rounded corners and unusual stacking contexts. Oversized panels are skipped rather than exported with a misleading crop. In component mode, conversation element screenshots use this new validation instead of the old unchecked locator crops. Review all outputs.

Media extraction uses eligible successful image responses already received by the browser, only for selected component image descendants. It does not make new requests. Prefer known raster content types with a bounded declared content length or positive resource timing decodedBodySize hint (up to 8 MiB); validate the actual response bytes before writing. If response bytes cannot be recovered, try exporting the loaded image pixels as PNG through canvas, subject to browser origin restrictions, a 4096px dimension cap, 4 million pixel cap and 8 MiB output cap. Cross-origin tainted canvas reads are not bypassed. Decoded images can differ from the original encoded file; inspect the source field (browser-delivered-image or decoded-browser-image). Exports are hash-deduplicated within each scene. Per-component mediaDiagnostics counts missing responses, unsuitable type/size, read failures and fallback outcomes without recording URLs or headers. Neither export guarantees original uploaded resolution. PNG element screenshots are raster with their rendered background; they are not guaranteed transparent or editable.

The index also records approximate elapsed-time markers after page creation. They are guidance for manual editing, not frame-accurate recording boundaries; existing WebM recordings still include page loading and extraction movements. Controlled clip start/stop, full-bubble semantics, individual offer cards, true transparency and original uploads remain follow-up work.

## Validation

```bash
node --test scripts/marketing-capture.test.mjs scripts/marketing-conversations.test.mjs scripts/marketing-seller.test.mjs scripts/marketing-components.test.mjs
node --test scripts/marketing/components.browser.test.mjs
```

The second command uses a synthetic local HTML fixture to check screenshot dimensions and rejection of an obscured and oversized target. It requires Playwright Chromium. The earlier commands require no new browser test setup. Inspect each components index, compare PNGs with viewport captures and review the actual videos. Do not publish or commit any generated files. A successful scene is not proof that every optional component is present.

Only transfer reviewed demo bundles from the existing ignored `test-results` directories. Keep source addresses and private business values out of public campaigns.
