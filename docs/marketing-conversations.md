# Marketing capture — authenticated conversations (Phase 02)

Separate opt-in runner for existing, curated buyer–seller conversations. Phase 01 remains unchanged. Capture the actual chat, offers panel and buyer deal-review screen, in mobile and desktop layouts. No message sending, offer creation, acceptance, cart changes, orders or payments are performed.

## Prepare the demo

Use a dedicated buyer and merchant on the development app or an isolated local demo backend. Create a conversation between them, exchange a short marketing-cleared dialogue, and prepare a real negotiation with a reviewable offer (if buyer deal-review footage is desired). Use test products and synthetic contact information only. Make sure every conversation visible in either account is approved demo data. The runner verifies the exact thread against both accounts using the existing conversation API, including store name, a known message and negotiation ID.

Obtain the conversation UUID from the messages URL (`conversation_id`) and the negotiation UUID from the existing negotiation selector or the authenticated GET `/api/v1/conversations/<conversation-id>` response. Do not upload raw responses containing private information.

## Run locally

Use an existing frontend checkout with installed Playwright and Chromium. Set the following variables in your shell (use placeholders only as instructions, not actual values):

```bash
export MARKETING_BASE_URL=https://dev.martsplaza.com
export MARKETING_DEMO_DATA_CONFIRMED=1
export MARKETING_DEMO_ACCOUNTS_CONFIRMED=1
export MARKETING_STORE_NAME='<exact store name>'
export MARKETING_CONVERSATION_ID='<conversation UUID>'
export MARKETING_NEGOTIATION_ID='<negotiation UUID>'
export MARKETING_DEMO_MESSAGE='<exact text of a pre-existing demo message>'
export MARKETING_BUYER_EMAIL='<demo buyer email>'
export MARKETING_SELLER_EMAIL='<demo seller email>'
```

On macOS zsh, enter passwords without displaying them:

```zsh
read -rs 'MARKETING_BUYER_PASSWORD?Demo buyer password: '; echo
export MARKETING_BUYER_PASSWORD
read -rs 'MARKETING_SELLER_PASSWORD?Demo seller password: '; echo
export MARKETING_SELLER_PASSWORD
```

Run a single-scene smoke test first:

```bash
MARKETING_CONVERSATION_SCENES=mobile-buyer MARKETING_VIDEO=0 npm run capture:conversations
npm run capture:conversations
unset MARKETING_BUYER_PASSWORD MARKETING_SELLER_PASSWORD
```

Valid scene names: `mobile-buyer`, `mobile-seller`, `desktop-buyer`, `desktop-seller`. Comma-separated subsets are supported, and only the selected roles require credentials. `MARKETING_VIDEO=0` disables recording. `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH` is respected.

## Output and review

Output: `test-results/marketing-conversations/<run-id>/` (already Git-ignored). Per scene: `chat.png`, `message-text.png` (isolated exact message text), `offers.png`, `offers-panel.png`, optional buyer `deal-review.png` and `deal-review-panel.png`, and optional `journey.webm`. `manifest.json` records the selected scenes, files, warnings and failures. Scenes fail independently, and a partial run returns nonzero. If there is no reviewable offer, the buyer scene is captured with a warning and review assets are omitted.

The runner performs password login in a separate, non-recorded browser context. Only the exact same-origin POST `/api/v1/auth/login` is exempt from the normal read-only policy, and only during login. Session state is transferred in memory, not written to disk. Recording contexts block HTTP mutations, WebSockets and service workers. It does not intentionally send messages or modify deals. This browser policy is not a substitute for an isolated demo backend: use dedicated accounts, inspect all assets, and review possible application-side effects. Login may create a normal server session. Session refresh writes are intentionally blocked; expired sessions require a new run.

Do not share passwords, cookies, account state, raw API responses, private messages or unreviewed captures. Inspect the bundle for identifying data, private conversations, dev URLs and incidental addresses before transferring it. Do not commit generated files.

## Validation

`node --test scripts/marketing-conversations.test.mjs` checks configuration and request-policy helpers. Run the existing Phase 01 tests too. The selectors are based on repository E2E tests, but both roles and responsive layouts still need a live capture smoke test. The runner intentionally avoids real transactions and does not generate a fresh negotiation automatically. If the UI changes or login redirects differ, adjust the runner against observed dev behavior rather than bypassing authentication or mutation safeguards.
