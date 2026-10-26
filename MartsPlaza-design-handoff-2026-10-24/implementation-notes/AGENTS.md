# MartsPlaza design implementation rules

Before designing or changing any screen or flow, inspect the current Backend development branch request/response schemas, mounted routes, relevant services and validators. Pin the reviewed commit and map every submitted field and transition. Do not rely on legacy unmounted endpoints or infer support from models alone. Separate frontend-only state/validation from API fields. Record approved features requiring backend extensions as explicit gaps rather than claiming compatibility. Preserve existing approved product requirements; do not silently remove them to fit the backend.

Current audit: /workspace/MartsPlaza-backend-compatibility-audit.md. Source-inspection is not runtime integration verification. This project is a design prototype with simulated accounts and transactions, not production auth.
