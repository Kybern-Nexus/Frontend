"""Deployment boundary contracts: PRs must verify, never publish with secrets."""
from pathlib import Path
import unittest
import yaml


class DeliveryWorkflowTests(unittest.TestCase):
    def setUp(self):
        self.workflow = yaml.safe_load(Path('.github/workflows/deploy-worker.yaml').read_text())

    def test_quality_and_security_are_required_for_deployment(self):
        jobs = self.workflow['jobs']
        self.assertGreaterEqual(set(jobs['deploy']['needs']), {'verify', 'security', 'secret-scan'})
        commands = '\n'.join(step.get('run', '') for step in jobs['verify']['steps'])
        for command in ('npm test', 'npm run lint:baseline', 'npm run type-check', 'npm run build', 'npm run test:e2e'):
            self.assertIn(command, commands)
        for name in ('verify', 'security', 'secret-scan'):
            self.assertNotIn('secrets.', str(jobs[name]))
            for step in jobs[name]['steps']:
                self.assertFalse(step.get('continue-on-error', False))

    def test_secret_history_gate_and_supply_chain_controls_are_required(self):
        jobs = self.workflow['jobs']
        history = jobs['secret-scan']
        checkout = next(s for s in history['steps'] if s.get('uses', '').startswith('actions/checkout@'))
        self.assertEqual(checkout['with']['fetch-depth'], 0)
        commands = '\n'.join(s.get('run', '') for s in history['steps'])
        self.assertIn('verify_security_canary.py', commands)
        self.assertIn('security_scan.py secrets', commands)
        commands = '\n'.join(s.get('run', '') for s in jobs['security']['steps'])
        self.assertIn('check_ci_actions.py', commands)
        self.assertIn('npm audit', commands)
        self.assertIn('--package-lock-only', commands)

    def test_pr_and_manual_runs_cannot_reach_publishing_credentials(self):
        self.assertEqual(self.workflow['permissions'], {'contents': 'read'})
        triggers = self.workflow.get('on', self.workflow.get(True))
        self.assertNotIn('pull_request_target', triggers)
        for job in self.workflow['jobs'].values():
            for step in job['steps']:
                if 'secrets.' in str(step):
                    self.assertIn("github.event_name == 'push'", step['if'])
                    self.assertIn("refs/heads/development", step['if'])
                if step.get('uses', '').startswith('actions/checkout@'):
                    self.assertIs(step['with']['persist-credentials'], False)
        self.assertFalse(self.workflow['concurrency']['cancel-in-progress'])
        rollout = self.workflow['jobs']['deploy']['steps']
        self.assertTrue(any('curl --fail' in s.get('run', '') for s in rollout))
