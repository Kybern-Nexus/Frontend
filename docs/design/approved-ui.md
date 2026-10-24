# Approved MartsPlaza UI reference

Use the product owner's interactive design preview as the visual reference for
UI work: https://martsplaza-design-preview.cuddlymochi19.chatgpt.site

The integration review on 2026-10-24 used Sites version **41**, source commit
`3195cd56e4e05857af720120fc2307a3800d781d`. The owner supplied this URL after the
other chat's `/workspace/martsplaza-prototype/`, `/workspace/MartsPlaza-brand-kit/`
and `/workspace/MartsPlaza-product-and-design-brief.md` were confirmed absent
from this execution environment. The preview was read through the owner's
connected Sites account. Its audience and publication were not changed.

Preserve the supplied layout, semantic light/dark tokens, typography, logos,
responsive structure and interaction patterns for each screen implemented. The
reference files inspected include `social-feed.js`, `auth-flow.js`,
`merchant-flows.js`, `storefront.js`, `product-detail.js` and their stylesheets.
`public/assets/design-header-logo.svg` comes from its `assets/logo.svg`.

Prototype sample stores, fabricated counts, verification badges, balances,
ratings, time labels and successful demo actions are presentation data, not API
contracts. Production screens must use the existing API and display real loading,
empty, unavailable and error states. Preserve HTTP-only cookie sessions, CSRF,
private negotiation boundaries and exact server quotes. Internal identifiers
remain in transport/routes/keys, never in user labels or fallbacks.

Before future UI work, inspect the applicable approved screen and record the
reference version used. When a newly approved version or screen is supplied,
update this record. Do not copy prototype-only payment, delivery or financial
behavior into the application as if those integrations were complete.

Current scope: auth, store setup, feed, and working store/product navigation.
Orders, notifications, global like counts, verified reviews, recommendation and
location ranking require their tracked APIs; do not invent responses. Likes and
saves currently stay on this device and are labelled accordingly. This review
does not claim every prototype screen has been implemented.
