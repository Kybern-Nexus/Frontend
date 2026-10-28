import { ESLint } from 'eslint';
import { readFile } from 'node:fs/promises';
import { relative } from 'node:path';

// Exact file/rule/severity allowances. Reductions require updating the reviewed baseline.
const baseline = JSON.parse(await readFile(new URL('./lint-baseline.json', import.meta.url)));
const eslint = new ESLint();
const results = await eslint.lintFiles(['.']);
const formatter = await eslint.loadFormatter('stylish');
console.log(formatter.format(results));
const actual = {};
for (const result of results) {
  for (const message of result.messages) {
    const key = `${relative(process.cwd(), result.filePath)}|${message.ruleId}|${message.severity}`;
    actual[key] = (actual[key] ?? 0) + 1;
  }
}
const changes = [...new Set([...Object.keys(actual), ...Object.keys(baseline)])].filter(
  (key) => (actual[key] ?? 0) !== (baseline[key] ?? 0)
);
if (changes.length) {
  console.error('Lint baseline changed; fix regressions or review reduced allowances:', changes);
  process.exitCode = 1;
} else {
  console.log(
    Object.keys(actual).length
      ? 'Known lint findings unchanged; no new findings. Full lint remains failing.'
      : 'Lint clean; no baseline allowances remain.'
  );
}
