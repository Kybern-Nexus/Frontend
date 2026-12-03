import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { createHash } from 'node:crypto';
import { libraryEnv, safeAssetPath, validateRun } from './marketing/library.mjs';

test('library enables extraction and removes scene filters without mutating caller env', () => {
  const env = { MARKETING_SCENES: 'mobile-feed', MARKETING_CONVERSATION_SCENES: 'mobile-buyer',
    MARKETING_SELLER_SCENES: 'mobile-dashboard', MARKETING_COMPONENTS: '0', MARKETING_VIDEO: '0' };
  const result = libraryEnv(env);
  assert.deepEqual(result, { MARKETING_COMPONENTS: '1', MARKETING_VIDEO: '0' });
  assert.equal(env.MARKETING_COMPONENTS, '0');
  assert.equal(env.MARKETING_SCENES, 'mobile-feed');
});

test('asset paths must stay inside their run directory', () => {
  const root = resolve('test-results', 'synthetic');
  assert.equal(safeAssetPath(root, 'mobile-feed/components/card.png'), join(root, 'mobile-feed/components/card.png'));
  for (const file of ['../card.png', '/tmp/card.png', 'mobile-feed/../../card.png', 'mobile-feed//card.png', 'mobile-feed/./card.png', 'mobile-feed\\card.png', '']) {
    assert.throws(() => safeAssetPath(root, file), /Invalid manifest asset path/);
  }
});

async function fixture(t) {
  const root = await mkdtemp(join(tmpdir(), 'marketing-library-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  const scene = 'mobile-feed';
  const base = scene + '/components/';
  await mkdir(join(root, base), { recursive: true });
  // The current validator checks the PNG header and IHDR dimensions, not full decoding.
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aX1kAAAAASUVORK5CYII=', 'base64');
  const media = Buffer.from('synthetic bytes for checksum validation');
  const manifest = { status: 'complete-with-warnings', failedScenes: [], assets: [
    { scene, files: [base + 'index.json', base + 'card.png', base + 'media.bin'], warnings: ['Optional target skipped'] },
  ] };
  const index = { scene, components: [
    { id: 'card', file: base + 'card.png', devicePixelRatio: 1, boundsCssPx: { width: 1, height: 1 },
      media: [{ file: base + 'media.bin', bytes: media.length, sha256: createHash('sha256').update(media).digest('hex') }] },
  ], skipped: [{ label: 'optional', reason: 'oversized' }] };
  await writeFile(join(root, base, 'card.png'), png);
  await writeFile(join(root, base, 'media.bin'), media);
  const save = async () => {
    await writeFile(join(root, 'manifest.json'), JSON.stringify(manifest));
    await writeFile(join(root, base, 'index.json'), JSON.stringify(index));
  };
  await save();
  return { root, base, scene, manifest, index, save };
}

test('library validator summarizes complete synthetic capture with warnings', async (t) => {
  const f = await fixture(t);
  assert.deepEqual(await validateRun(f.root, [f.scene]), {
    status: 'complete-with-warnings', scenes: 1, components: 1, skipped: 1,
    mediaReferences: 1, warnings: 1, emptyComponentScenes: 0,
  });
});

test('library validator rejects missing scenes and failed runs', async (t) => {
  const f = await fixture(t);
  await assert.rejects(validateRun(f.root, [f.scene, 'desktop-feed']), /missing expected scenes/);
  f.manifest.status = 'failed';
  await f.save();
  await assert.rejects(validateRun(f.root, [f.scene]), /did not complete/);
});

test('library validator rejects inconsistent component dimensions', async (t) => {
  const f = await fixture(t);
  f.index.components[0].boundsCssPx.width = 20;
  await f.save();
  await assert.rejects(validateRun(f.root, [f.scene]), /dimensions disagree/);
});

test('library validator rejects tampered media bytes', async (t) => {
  const f = await fixture(t);
  await writeFile(join(f.root, f.base, 'media.bin'), 'tampered');
  await assert.rejects(validateRun(f.root, [f.scene]), /Media integrity check failed/);
});

test('library validator rejects absent referenced files', async (t) => {
  const f = await fixture(t);
  await rm(join(f.root, f.base, 'card.png'));
  await assert.rejects(validateRun(f.root, [f.scene]), /ENOENT/);
});
