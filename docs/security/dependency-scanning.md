# Dependency security checks

The CI `security` job audits `package-lock.json` without installing packages or
executing dependency scripts. It uploads the JSON report for 14 days even when
the scan fails. Build/publication depends on both `verify` and `security`.
The job runs on the existing push and pull-request events with read-only
repository permissions and no registry, deployment or application secrets.

Reproduce using the Node/npm versions in `package.json`:

```sh
npm audit --package-lock-only --audit-level=low --json > dependency-audit.json
npm audit --package-lock-only --omit=dev --json > runtime-dependency-audit.json
```

Low/moderate/high/critical advisories and scanner failures block the build.
The full development and production dependency trees are included; a clean
production-only scan does not excuse a development-tool advisory. Do not
add `|| true`, force dependency fixes, or ignore an advisory without a documented
review. Re-audit after lockfile changes and before release; advisory data changes.
Audit results cover known dependency advisories, not application authorization,
secret exposure, image vulnerabilities or independent security assessment.

On 2026-11-12, the Python/JavaScript engineering baseline and open findings are
tracked in Backend `docs/security/r-03-engineering-baseline-2026-11-12.md`.
Axios 1.21.1 and follow-redirects 1.16.3 remove the flagged redirect dependency.
Both production-only and full-tree scans now report zero known advisories.
Unused Jest was removed; `npm test` runs the repository's Node tests, and CI
requires them. TypeScript ESLint 8.72.2 still declares minimatch 10, so a scoped
`@typescript-eslint/typescript-estree` override selects minimatch 11.0.8.
Other consumers retain their declared versions. The parser's only matcher call
uses the named `minimatch` function with `dot: true`; the real project-service
regression checks allowed normal/hidden config files and rejects unlisted and
nested paths. Node 24 satisfies the replacement's supported engine range.

Remove the scoped override when TypeScript ESLint declares a patched matcher
version itself. Re-run `npm ci`, `npm test`, lint, types, build and the full audit
when changing either parent or override; do not widen it to unrelated consumers.
The override is an explicit compatibility-tested replacement, not an advisory
suppression or blanket forced update.
