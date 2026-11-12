import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const parser = require('@typescript-eslint/parser');
const estree = require('@typescript-eslint/typescript-estree');

// Exercise the real project-service call site that uses the scoped matcher
// override, including dot:true and denial of files outside its allowlist.
test('parser default-project allowlist admits config files and rejects unrelated paths', (t) => {
  const root = mkdtempSync(join(tmpdir(), 'martsplaza-parser-'));
  estree.clearCaches();
  t.after(() => {
    estree.clearCaches();
    rmSync(root, { recursive: true, force: true });
  });
  mkdirSync(join(root, 'src'));
  mkdirSync(join(root, 'nested'));
  writeFileSync(
    join(root, 'tsconfig.json'),
    JSON.stringify({
      compilerOptions: { strict: true, noEmit: true },
      include: ['src/**/*.ts'],
    })
  );
  writeFileSync(join(root, 'src/index.ts'), 'export const included = 1;');
  const code = 'export const value: number = 1;';
  const parse = (relative) => {
    const filePath = join(root, relative);
    writeFileSync(filePath, code);
    return parser.parseForESLint(code, {
      filePath,
      tsconfigRootDir: root,
      projectService: { allowDefaultProject: ['*.config.ts'] },
      loc: true,
      range: true,
    });
  };
  for (const file of ['build.config.ts', '.hidden.config.ts']) {
    const parsed = parse(file);
    assert.ok(parsed.services.program?.getSourceFile(join(root, file)));
    assert.equal(parsed.ast.type, 'Program');
  }
  for (const file of ['unlisted.ts', 'nested/build.config.ts']) {
    assert.throws(() => parse(file), /not found by the project service|allowDefaultProject/);
  }
});
