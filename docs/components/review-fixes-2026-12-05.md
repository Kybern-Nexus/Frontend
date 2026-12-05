# December review fixes

The seven backend/frontend review findings are addressed in source. The backend
must deploy migration `d02s20261205` before the frontend is switched to the new
storefront contract. Normal deployment migration handling applies.

- Store slugs are persisted, uniquely indexed and allocated by PostgreSQL on
  insertion, including concurrent creation and existing-store backfill. Renaming
  a store retains its URL. Name-only frontend objects use an internal-ID redirect
  rather than inventing a potentially ambiguous slug. Public sitemap identities
  include the canonical slug. A populated downgrade refuses to discard URL mappings.
- Public order references remain in URLs. The detail response's internal ID is
  used for validation/cancellation. Purchase reviews resolve the order before
  eligibility and submission; no authorization is inferred from the reference.
- `CustomSelect` keeps its existing appearance. Its menu portals outside the
  hidden input subtree, or into the current native dialog so it stays in the
  modal top layer. Explicit labels and enclosing-label associations are retained.
  The native `Select` remains available for native form/ref contracts.
- Auth/store/product context feedback again uses `notify` and the existing root
  `ToastViewport`. The unused `react-hot-toast` dependency is removed.
- Opening a merchant conversation or receiving displayed messages marks it read
  and invalidates unread/list queries. Buyer-side list invalidation is synchronized.
- Read cursors use an atomic PostgreSQL upsert and `GREATEST`, so concurrent first
  reads succeed and stale updates cannot move a cursor backwards.
- `.env.marketing.local` is removed from tracking and explicitly ignored. The
  local file is preserved for its owner; `.env.marketing.example` contains blank
  credentials only. This removal does not revoke passwords or erase old commits.

## Credential follow-up

Change both demo accounts' passwords using their account/password-reset flow if
those accounts still exist. Never put the replacement passwords in Git, screenshots
or documentation. Confirm `git check-ignore .env.marketing.local` reports the file
before staging future marketing work.

The earlier commit still contains the old file. Cleaning it from shared history
requires a coordinated history rewrite and force-update of affected branches/tags;
collaborators must then replace or carefully clean their clones. Preserve unrelated
work first. Account-password rotation is necessary even after rewriting history,
since earlier clones cannot be recalled. No rewrite or remote password reset was
performed as part of these ordinary source fixes.

## Validation

An isolated dependency checkout in `/tmp` was used so the workspace's stale
node_modules did not influence results. The existing controls suite passed all
40 desktop/mobile checks. Eight new browser checks render real order/review,
merchant-conversation and modal-select components against synthetic HTTP contracts.
They assert internal-ID financial/review requests, read acknowledgements and usable
modal menus. Run both suites with `npm run test:controls`; CI uses that command.

TypeScript, frontend unit tests and the Next.js production build passed. Backend
verification covers collision/stability/concurrency, read-cursor races/monotonicity,
public-data boundaries and existing conversation/store behavior. Backend's tracker
and evidence record retain deployment and credential-rotation/history follow-up;
local evidence does not mark production or provider launch gates complete.
