# Review of upstream UI changes — 17 November 2026

Reviewed upstream commits `7e914c6` and `41c925f`, retaining their layouts,
metadata, sharing controls, discovery presets and callback CSRF reset.

Corrections include fixed non-reflective login/OAuth errors, truthful incomplete
sign-in routing, managed responsive public images, authenticated draft previews,
bounded offer inputs, sharing failure feedback, accessible labels/focus and mobile
layout, role selection before merchant onboarding, and consistent ten-photo
controls. City presets explicitly represent approximate search centres; invalid
manual coordinates cannot silently reuse the last valid point.

Product editing now saves variants, stock and managed photos with versions and
upload commands, persists cover selection, and publishes only after those steps
succeed. A partial or uncertain save requires reloading the durable product.
Failed removal is visible and never treated as success. Existing stock is changed
through inventory movements. No approved visual layout was replaced.

Validation: production Next.js build and TypeScript passed, 40 Node cases passed,
7 browser baseline cases passed, and a real local-API merchant editor journey
passed creation/photos, cover persistence, publication ordering and failed media
handling. Browser exchange fixtures do not establish live Google acceptance.
The historical larger identity suite has not been re-certified against every
changed screen; this report identifies the journeys actually executed.

Pull the corresponding Backend update and apply migrations through
`c03c20261117c` before running this UI. Backend engineering findings and the
required audit of coordinates written by the earlier c03a backfill are in
[the backend review](https://github.com/Kybern-Nexus/Backend/blob/development/docs/security/upstream-review-2026-11-17.md).
Payluk remains default-off; no financial provider acceptance is implied.
