# Dependency security checks

The CI `security` job audits `package-lock.json` without installing packages or
executing dependency scripts. It uploads the JSON report for 14 days even when
the scan fails. Build/publication depends on both `verify` and `security`.
The job runs on the existing push and pull-request events with read-only
repository permissions and no registry, deployment or application secrets.

Reproduce using the Node/npm versions in `package.json`:

```sh
npm audit --package-lock-only --audit-level=high --json > dependency-audit.json
npm audit --package-lock-only --omit=dev --json > runtime-dependency-audit.json
```

High/critical advisories and scanner failures block the build. Low/moderate
findings remain visible in the full report and require an owned remediation
backlog; the severity threshold does not clear them or approve launch. Do not
add `|| true`, force dependency fixes, or ignore an advisory without a documented
review. Re-audit after lockfile changes and before release; advisory data changes.
Audit results cover known dependency advisories, not application authorization,
secret exposure, image vulnerabilities or independent security assessment.

On 2026-11-12, the Python/JavaScript engineering baseline and open findings are
tracked in Backend `docs/security/r-03-engineering-baseline-2026-11-12.md`.
Axios 1.21.1 and follow-redirects 1.16.3 remove the flagged redirect dependency.
The production dependency audit reports no known advisories; the full tree still
has low/moderate development-tool findings that are explicitly recorded there.
