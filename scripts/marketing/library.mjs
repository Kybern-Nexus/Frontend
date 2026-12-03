import { mkdir, readFile, writeFile, stat } from 'node:fs/promises';
import { resolve, relative, join, isAbsolute, sep } from 'node:path';
import { createHash, randomUUID } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import { readConfig, run as marketplace } from './capture.mjs';
import { readConversationConfig, run as conversations } from './conversations.mjs';
import { readSellerConfig, run as seller } from './seller.mjs';

export function libraryEnv(env = process.env) {
  const result = { ...env, MARKETING_COMPONENTS: '1' };
  // A library is a complete run, not an accidental collection of smoke tests.
  for (const key of ['MARKETING_SCENES', 'MARKETING_CONVERSATION_SCENES', 'MARKETING_SELLER_SCENES']) {
    delete result[key];
  }
  return result;
}

export function safeAssetPath(root, file) {
  if (typeof file !== 'string' || !file || isAbsolute(file) ||
      file.includes('\\') || file.split('/').some((part) => !part || part === '..' || part === '.')) {
    throw new Error('Invalid manifest asset path');
  }
  const path = resolve(root, file);
  if (!path.startsWith(resolve(root) + sep)) throw new Error('Asset outside run directory');
  return path;
}

export async function validateRun(root, expectedScenes) {
  const manifest = JSON.parse(await readFile(join(root, 'manifest.json'), 'utf8'));
  if (!['complete', 'complete-with-warnings'].includes(manifest.status) ||
      manifest.failedScenes?.length || !Array.isArray(manifest.assets)) {
    throw new Error('Capture run did not complete');
  }
  const scenes = manifest.assets.map((a) => a.scene).sort();
  if (JSON.stringify(scenes) !== JSON.stringify([...expectedScenes].sort())) {
    throw new Error('Capture run is missing expected scenes');
  }
  const totals = { scenes: scenes.length, components: 0, skipped: 0, mediaReferences: 0,
    warnings: 0, emptyComponentScenes: 0 };
  for (const asset of manifest.assets) {
    const files = new Set(asset.files);
    const indexFile = asset.scene + '/components/index.json';
    if (!files.has(indexFile)) throw new Error('Missing component index');
    for (const file of files) {
      if (!file.startsWith(asset.scene + '/')) throw new Error('Asset belongs to another scene');
      const info = await stat(safeAssetPath(root, file));
      if (!info.isFile() || info.size === 0) throw new Error('Missing or empty capture file');
    }
    const index = JSON.parse(await readFile(safeAssetPath(root, indexFile), 'utf8'));
    if (index.scene !== asset.scene || !Array.isArray(index.components) || !Array.isArray(index.skipped)) {
      throw new Error('Invalid component index');
    }
    totals.components += index.components.length;
    totals.skipped += index.skipped.length;
    totals.warnings += asset.warnings?.length || 0;
    if (!index.components.length) totals.emptyComponentScenes++;
    for (const component of index.components) {
      if (!files.has(component.file)) throw new Error('Component missing from manifest');
      const png = await readFile(safeAssetPath(root, component.file));
      if (png.length < 24 || png.subarray(0, 8).toString('hex') !== '89504e470d0a1a0a') {
        throw new Error('Invalid component PNG header');
      }
      const dpr = component.devicePixelRatio;
      const bounds = component.boundsCssPx;
      if (!Number.isFinite(dpr) || dpr <= 0 ||
          !Number.isFinite(bounds?.width) || !Number.isFinite(bounds?.height) ||
          Math.abs(png.readUInt32BE(16) - bounds.width * dpr) > 3 ||
          Math.abs(png.readUInt32BE(20) - bounds.height * dpr) > 3) {
        throw new Error('Component dimensions disagree with metadata');
      }
      for (const media of component.media || []) {
        if (!files.has(media.file)) throw new Error('Media missing from manifest');
        const bytes = await readFile(safeAssetPath(root, media.file));
        if (bytes.length !== media.bytes || createHash('sha256').update(bytes).digest('hex') !== media.sha256) {
          throw new Error('Media integrity check failed');
        }
        totals.mediaReferences++;
      }
    }
  }
  return { status: manifest.status, ...totals };
}

export async function runLibrary(env = process.env) {
  const config = libraryEnv(env);
  // Verify every suite's required configuration before opening any browser.
  const suites = [
    { name: 'marketing', config: readConfig(config), run: marketplace },
    { name: 'marketing-conversations', config: readConversationConfig(config), run: conversations },
    { name: 'marketing-seller', config: readSellerConfig(config), run: seller },
  ];
  const root = resolve('test-results');
  const id = new Date().toISOString().replace(/[:.]/g, '-') + '-' + randomUUID().slice(0, 8);
  const output = join(root, 'marketing-library', id);
  await mkdir(output, { recursive: true, mode: 0o700 });
  const index = { version: 1, status: 'in-progress', reviewRequired: true, suites: [] };
  const save = () => writeFile(join(output, 'index.json'), JSON.stringify(index, null, 2) + '\n', { mode: 0o600 });
  await save();
  try {
    for (const suite of suites) {
      const dir = await suite.run(config);
      const summary = await validateRun(dir, suite.config.scenes);
      index.suites.push({ name: suite.name, directory: relative(root, dir), ...summary });
      await save();
    }
    index.status = index.suites.some((suite) => suite.status !== 'complete' || suite.skipped || suite.warnings)
      ? 'complete-with-warnings' : 'complete';
  } catch (error) {
    index.status = 'failed';
    throw error;
  } finally {
    await save();
    console.log('Library index: ' + join(output, 'index.json'));
  }
  return output;
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  runLibrary().catch((error) => {
    console.error(error instanceof Error ? error.message : 'Library capture failed');
    process.exitCode = 1;
  });
}
