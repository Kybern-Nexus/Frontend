<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## User-facing references

The product owner requires UI references to use meaningful names, never internal
IDs. Do not display database IDs/UUIDs or ask users to copy/paste them to select a
store, customer, product, conversation, message, variant or other entity. Use
search/selection by name with useful public context such as location or variant
attributes. Keep IDs internal to API payloads, routes, React keys and form option
values. If a name is unavailable, show a clear unavailable state, never fall back
to the ID. Merchant-defined SKUs and deliberately designed customer-facing order
numbers are distinct from raw database identifiers.

## Approved UI source

Use [the approved UI reference](docs/design/approved-ui.md) for future screens.
Inspect the applicable screen before changing its layout. Preserve the approved
branding/theme/responsive structure while consuming actual API contracts; sample
prototype state must never become success, verification or financial authority.
