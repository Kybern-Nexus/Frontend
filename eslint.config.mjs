import { defineConfig, globalIgnores } from 'eslint/config';
import nextVitals from 'eslint-config-next/core-web-vitals';
import prettier from 'eslint-plugin-prettier/recommended';

export default defineConfig([
  ...nextVitals,
  prettier,
  {
    rules: {
      'no-eval': 'error',
      'no-implied-eval': 'error',
      'no-new-func': 'error',
      'no-script-url': 'error',
    },
  },
  // Approved static prototype is a reference artifact, not application runtime code.
  globalIgnores([
    '.next/**',
    '.vinext/**',
    '.cloudflare/**',
    '.wrangler/**',
    'dist/**',
    'playwright-report/**',
    'test-results/**',
    'creative-production/**',
    'out/**',
    'build/**',
    'next-env.d.ts',
    'MartsPlaza-design-handoff-2026-10-24/**',
  ]),
]);
