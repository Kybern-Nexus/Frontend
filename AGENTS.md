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

## Shared selection and dropdown controls

Use `components/ui/customSelect.tsx` for the current styled selection controls,
`components/ui/select.tsx` when native select/ref semantics are required, and
`components/ui/dropdown.tsx` for navigation/action disclosures. Follow
[the component guide](docs/components/shared-controls.md). Preserve native form
semantics, meaningful labels and approved screen styles. Do not add feature-local
outside-click/Escape handlers or another select implementation when these controls
fit. Searchable comboboxes require their own accessible contract.

## Shared user feedback

Use `InlineAlert`, `ConfirmationDialog`, and the root `ToastViewport` with the
`notify` helper as documented in [shared feedback](docs/components/feedback.md).
Features must not import Toastify directly or introduce another confirmation
backdrop. Keep financial/form errors visible inline. Rich dialogs should use the
existing `Modal` foundation and retain their domain-specific acknowledgements.
