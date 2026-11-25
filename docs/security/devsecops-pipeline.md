# Cloudflare development deployment gates

`.github/workflows/deploy-worker.yaml` contains the required checks and deployment
in one dependency graph. `deploy` requires `verify`, `security` and `secret-scan`.
A failure blocks both worker publications. All pull requests, main pushes and manual dispatch run
checks without deployment credentials; only development pushes deploy.

- `verify`: locked install, Node tests, clean ESLint baseline including direct
  code-execution/security rules, types, Next production build and Chromium tests.
- `security`: immutable-action check, pipeline-boundary tests, complete lockfile
  dependency audit (low and above block) and CycloneDX SBOM generation.
- `secret-scan`: checksum-locked Gitleaks, leaking/clean/removed-history canaries,
  and all reachable Git history. Only safe summary artifacts are retained.
- `deploy`: locked install and Vinext bundle build, existing response-store/app
  worker publication, then a bounded development login-page HTTP smoke check.

Every action is pinned to its current official stable release's commit, verified
25 November 2026: checkout v7.0.1, setup-node/setup-python v7.1.0 and
upload-artifact v7.0.2. Weekly Dependabot action review remains enabled. Read-only
checkout credentials are not persisted. Provider and production database keys
are not required for verification. Cloudflare/Places secrets stay push-only.

The frontend has a Workers deployment target, so its required deliverable is the
Vinext bundle rather than a redundant deployment Docker image. Backend container
scanning, digest publication, rollout health and shared validation findings are
recorded in the
[backend DevSecOps guide](https://github.com/Kybern-Nexus/Backend/blob/development/docs/security/devsecops-pipeline-2026-11-25.md).
Actual hosted workflow/deployment acceptance must be recorded independently of
local syntax and test results. Organization branch protection is a separate
repository setting and is not asserted by this source change.

Local reproduction:

```sh
npm ci
npm test
npm run lint:baseline
npm run type-check
npm run build
npx playwright install --with-deps chromium
npm run test:e2e
npm run build:vinext
npm audit --package-lock-only --audit-level=low
python3 -m pip install --require-hashes -r requirements-ci.txt
python3 scripts/check_ci_actions.py
python3 -m unittest discover -s scripts -p '*_test.py'
```

Use the project's Node 24.22.x engine. The lint baseline is empty; generated
Next/Vinext/Cloudflare outputs are excluded, not app source. SBOM and audit outputs
may be retained as dependency metadata; never upload auth traces, raw scanner
findings or credential files.
