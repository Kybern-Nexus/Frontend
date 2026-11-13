# Workflow action maintenance

Every upstream action is pinned to a full commit SHA, with its version reference
in a comment. Dependabot opens weekly GitHub Actions updates against development;
updates require review and are not automatically merged.

The security job installs only the hash-locked YAML parser in requirements-ci.txt
and runs `python3 scripts/check_ci_actions.py` before the dependency audit. The
checker parses YAML rather than searching text, covers reusable workflow `uses`,
and rejects mutable references, duplicate keys and invalid YAML. It deliberately
rejects local/Docker actions: review and extend the policy before introducing one.
The YAML parser is CI tooling, not a frontend application dependency.

To check locally, use a separate Python virtual environment:

```sh
python3 -m venv .venv-ci
.venv-ci/bin/python -m pip install --require-hashes -r requirements-ci.txt
.venv-ci/bin/python scripts/check_ci_actions.py
```

Before merging an update, verify the commit belongs to the official upstream
repository and corresponds to the version in the comment. Review the diff,
release notes, required permissions, downloaded tools, runner requirements and
compatibility. Keep action commits and any changed parser lock in the review.
Validate workflow syntax with actionlint, then confirm the actual GitHub run.

Action pinning fixes the action source revision; it does not automatically pin
executables downloaded by an action, runner images or Docker base images. These
remain separate review items. The checker can itself be changed in a PR; enforced
reviews/branch protection are required for an organizational security boundary.
No production credentials belong in PR verification. Registry/deployment secrets
remain limited to push-conditioned steps. The deployment image gate and its publication boundary are documented in
[secret-image-controls.md](secret-image-controls.md).
