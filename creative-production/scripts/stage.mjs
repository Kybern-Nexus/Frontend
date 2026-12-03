import { mkdir, readFile, writeFile, realpath, stat, mkdtemp, rename, rm } from 'node:fs/promises';
import { resolve, join, relative, sep, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createHash } from 'node:crypto';
import { makeSoundtrack } from './soundtrack.mjs';
import { makeJourneyScore } from './journey-score.mjs';

const workspace = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const captureRoot = resolve(workspace, '..', 'test-results');
const selection = [
  { key: 'product', suite: 'marketing', scene: 'mobile-feed', id: 'product-card' },
  { key: 'message', suite: 'marketing-conversations', scene: 'mobile-buyer', id: 'message-container' },
  { key: 'deal', suite: 'marketing-conversations', scene: 'mobile-buyer', id: 'deal-review-panel' },
];

const connectedSelection = [
  { key: 'selector', suite: 'marketing-conversations', scene: 'mobile-buyer', id: 'negotiation-selector' },
  { key: 'offer', suite: 'marketing-conversations', scene: 'mobile-buyer', id: 'review-offer-control' },
];

export function inside(root, candidate) {
  const rel = relative(resolve(root), resolve(candidate));
  return rel !== '' && rel !== '..' && !rel.startsWith('..' + sep) && !rel.startsWith(sep);
}

async function containedFile(root, candidate) {
  const canonicalRoot = await realpath(root);
  const canonical = await realpath(candidate);
  if (!inside(canonicalRoot, canonical)) throw new Error('Asset resolves outside its approved directory');
  const info = await stat(canonical);
  if (!info.isFile() || info.size < 1 || info.size > 32 * 1024 * 1024) throw new Error('Invalid or oversized asset');
  return canonical;
}

export function pngDimensions(bytes) {
  if (bytes.length < 33 || bytes.subarray(0, 8).toString('hex') !== '89504e470d0a1a0a' ||
      bytes.toString('ascii', 12, 16) !== 'IHDR') throw new Error('Expected a PNG image');
  const width = bytes.readUInt32BE(16);
  const height = bytes.readUInt32BE(20);
  if (width < 1 || height < 1 || width > 8192 || height > 8192 || width * height > 32_000_000) {
    throw new Error('Invalid PNG dimensions');
  }
  return { width, height };
}

export function selectComponent(index, scene, id) {
  if (index.version !== 1 || index.scene !== scene || !Array.isArray(index.components)) {
    throw new Error('Invalid component index');
  }
  const matches = index.components.filter((item) => item.id === id);
  if (matches.length !== 1) throw new Error('Required component unavailable: ' + scene + '/' + id);
  const component = matches[0];
  if (component.file !== scene + '/components/' + id + '.png') throw new Error('Unexpected component asset path');
  return component;
}

async function json(root, candidate) {
  return JSON.parse(await readFile(await containedFile(root, candidate), 'utf8'));
}

export async function stageLibrary(indexPath, { reviewed = false, logo = null, connected = false } = {}) {
  if (!reviewed) throw new Error('Review all selected demo PNGs and rerun with --reviewed.');
  const libraryRoot = join(captureRoot, 'marketing-library');
  const libraryFile = await containedFile(libraryRoot, resolve(indexPath));
  if (!libraryFile.endsWith(sep + 'index.json')) throw new Error('Select a generated library index.json');
  const library = JSON.parse(await readFile(libraryFile, 'utf8'));
  if (library.version !== 1 || !['complete', 'complete-with-warnings'].includes(library.status) ||
      !Array.isArray(library.suites)) throw new Error('Select a completed Phase 05 library');
  const assets = {};
  const provenance = [];
  const sourceBytes = [];
  for (const target of connected ? [...selection, ...connectedSelection] : selection) {
    const matches = library.suites.filter((item) => item.name === target.suite);
    if (matches.length !== 1) throw new Error('Missing or duplicate library suite');
    const suite = matches[0];
    const parts = typeof suite.directory === 'string' ? suite.directory.split('/') : [];
    if (parts.length !== 2 || parts[0] !== target.suite || !/^[0-9]{4}-[0-9A-Za-z-]+$/.test(parts[1])) {
      throw new Error('Unexpected capture run directory');
    }
    const run = join(captureRoot, suite.directory);
    const suiteRoot = await realpath(join(captureRoot, target.suite));
    if (!inside(suiteRoot, await realpath(run))) throw new Error('Invalid capture directory');
    const manifest = await json(run, join(run, 'manifest.json'));
    if (!['complete', 'complete-with-warnings'].includes(manifest.status) || manifest.failedScenes?.length) {
      throw new Error('Capture suite is incomplete');
    }
    const scenes = manifest.assets.filter((item) => item.scene === target.scene);
    if (scenes.length !== 1) throw new Error('Required scene unavailable');
    const indexRel = target.scene + '/components/index.json';
    if (!scenes[0].files.includes(indexRel)) throw new Error('Missing manifest component index');
    const index = await json(run, join(run, indexRel));
    const component = selectComponent(index, target.scene, target.id);
    if (!scenes[0].files.includes(component.file)) throw new Error('Asset missing from capture manifest');
    const bytes = await readFile(await containedFile(run, join(run, component.file)));
    const dimensions = pngDimensions(bytes);
    const dpr = component.devicePixelRatio;
    const bounds = component.boundsCssPx;
    if (!Number.isFinite(dpr) || dpr <= 0 || !Number.isFinite(bounds?.width) || !Number.isFinite(bounds?.height) ||
        Math.abs(dimensions.width - bounds.width * dpr) > 3 ||
        Math.abs(dimensions.height - bounds.height * dpr) > 3) throw new Error('Component geometry mismatch');
    sourceBytes.push({ key: target.key, bytes, dimensions });
    provenance.push({ key: target.key, suite: target.suite, scene: target.scene, component: target.id,
      sha256: createHash('sha256').update(bytes).digest('hex'), ...dimensions });
  }
  if (logo) {
    const logoPath = resolve(logo);
    const info = await stat(logoPath);
    if (!info.isFile() || info.size > 8 * 1024 * 1024) throw new Error('Logo PNG exceeds size cap or is not a file');
    const bytes = await readFile(logoPath);
    sourceBytes.push({ key: 'logo', bytes, dimensions: pngDimensions(bytes) });
  }
  const publicRoot = join(workspace, 'public');
  await mkdir(publicRoot, { recursive: true, mode: 0o700 });
  const destination = await mkdtemp(join(publicRoot, 'pilot-'));
  const prefix = relative(publicRoot, destination).split(sep).join('/');
  const generated = join(workspace, 'src', 'generated.json');
  const temporary = generated + '.tmp';
  try {
    for (const { key, bytes, dimensions } of sourceBytes) {
      const name = key + '.png';
      await writeFile(join(destination, name), bytes, { mode: 0o600 });
      assets[key] = { file: prefix + '/' + name, ...dimensions };
    }
    await writeFile(join(destination, 'score.wav'), makeSoundtrack(), { mode: 0o600 });
    const props = {
      product: assets.product, message: assets.message, deal: assets.deal,
      logo: assets.logo || null, audio: prefix + '/score.wav',
    };
    if (connected) {
      await writeFile(join(destination, 'journey-score.wav'), makeJourneyScore(), { mode: 0o600 });
      props.connected = {
        product: assets.product, selector: assets.selector, offer: assets.offer,
        deal: assets.deal, logo: assets.logo || null, audio: prefix + '/journey-score.wav',
      };
    }
    await writeFile(join(destination, 'provenance.json'), JSON.stringify({
      version: 1, reviewRequired: true, provenance, connected,
      audio: connected ? 'two independent original procedural scores; listening review pending' : 'original procedural pilot score; listening review pending',
    }, null, 2) + '\n', { mode: 0o600 });
    await writeFile(temporary, JSON.stringify(props, null, 2) + '\n', { mode: 0o600 });
    await rename(temporary, generated);
    console.log('Staged ' + (connected ? 'five' : 'three') + ' reviewed component PNGs and provisional score(s).');
    console.log('Internal preview only. No source origin, full screenshot, account data or session state copied as metadata.');
    if (!logo) console.log('No official logo supplied; pilot uses plain text, not a substitute logo.');
    return props;
  } catch (error) {
    await rm(destination, { recursive: true, force: true });
    await rm(temporary, { force: true });
    throw error;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const [index, ...flags] = process.argv.slice(2);
  const logoIndex = flags.indexOf('--logo');
  const logo = logoIndex >= 0 ? flags[logoIndex + 1] : null;
  const recognized = flags.filter((value, i) => value !== '--reviewed' && value !== '--logo' && value !== '--connected' && (logoIndex < 0 || i !== logoIndex + 1));
  if (!index || !flags.includes('--reviewed') || (logoIndex >= 0 && (!logo || logo.startsWith('--'))) || recognized.length) {
    console.error('Usage: npm run stage -- ../test-results/marketing-library/RUN/index.json --reviewed [--connected] [--logo /path/to/official.png]');
    process.exitCode = 1;
  } else {
    stageLibrary(index, { reviewed: true, logo, connected: flags.includes('--connected') }).catch((error) => {
      console.error(error instanceof Error ? error.message : 'Staging failed');
      process.exitCode = 1;
    });
  }
}
