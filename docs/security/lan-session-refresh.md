# Sessions on local-network HTTP origins

The compatibility updates through `cb46cee` preserve secure random UUID generation
with `crypto.getRandomValues` when `randomUUID` is unavailable.

Web Locks coordinate refresh-token rotation across tabs. Plain HTTP LAN origins
may lack this API. Such origins can check an existing access session, but must
sign in again after it expires. An in-tab promise cannot safely replace
cross-tab exclusion for rotating refresh tokens. Use HTTPS for the full automatic
refresh experience; do not disable server replay detection to accommodate HTTP.

Validation after merging: TypeScript, focused ESLint and production build passed.
These checks do not certify live Google OAuth or multi-device sessions.
