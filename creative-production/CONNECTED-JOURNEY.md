# Creative Lab 02 — Connected Journey

Internal motion experiment based on brand standards v1.3. It preserves DiscoveryToDeal as the baseline. This is a deterministic 2.5D projection, not a full 3D engine; authentic raster components retain their native aspect ratios and are not semantically editable.

## Local workflow (Node 24)

From creative-production, install dependencies if necessary. Review the existing product-card, message-container, negotiation-selector, review-offer-control and deal-review-panel PNGs from the selected run, including merchant data, prices and validity timestamps. Use synthetic/approved assets only. The baseline still requires its message-container even though ConnectedJourney does not use it.

    npm run stage -- ../test-results/marketing-library/RUN/index.json --reviewed --connected
    npm test
    npm run typecheck
    npm run render:journey:preview

Optionally append --logo /absolute/path/to/approved-logo.png when staging. Supply the actual official artwork, not a re-created mark. Missing logo is acceptable only for this internal text-only preview. Do not expose Studio publicly. Staged media and outputs remain ignored by Git. Old staging folders may remain locally; review and remove them manually when no longer needed.

Both compositions remain accessible via npm run studio. ConnectedJourney is registered only when staged with --connected. The full render is npm run render:journey (1080x1920, 24fps, 480 frames, 20 seconds). Preview is half resolution.

## Motion design

- Single world-space camera track with eased push-ins and continuous travel between product discovery, negotiation controls, deal review and the closing statement.
- Depth-dependent parallax, native-ratio image planes, and an editorial connection path.
- Shared-element handoff: the genuine review-control raster follows a continuous path toward the deal panel and fades out as the panel appears. It is not a click simulation, UI morph, or transaction confirmation.
- Separate provisional score, with RMS and peak normalization (not LUFS mastering).

## Acceptance

Run the staging and motion tests and typecheck, inspect actual rendered playback at normal speed and muted, verify UI is legible, inspect price and terms for demo/privacy issues, listen to the score and measure encoded loudness. Compare against the baseline with the brand scorecard; do not publish until all mandatory authenticity and creative review gates pass. If selected components are missing, staging fails rather than inventing replacement UI. Original-resolution photography and a new story-driven conversation dataset remain outstanding.
