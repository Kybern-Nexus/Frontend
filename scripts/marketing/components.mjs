import { mkdir, writeFile, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import { performance } from 'node:perf_hooks';

const TYPES = {
  'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp',
  'image/avif': 'avif', 'image/gif': 'gif',
};
const LIMIT = 8 * 1024 * 1024;

// CSS viewport rectangles only. Never capture cropped or partially offscreen targets.
export function validRect(rect, viewport) {
  return ['x', 'y', 'width', 'height'].every((key) => Number.isFinite(rect[key])) &&
    rect.width >= 1 && rect.height >= 1 && rect.x >= 0 && rect.y >= 0 &&
    rect.x + rect.width <= viewport.width && rect.y + rect.height <= viewport.height;
}

export function mediaExtension(type, length) {
  const mime = type?.split(';')[0].trim().toLowerCase();
  return Object.hasOwn(TYPES, mime) && Number.isFinite(length) &&
    length > 0 && length <= LIMIT ? TYPES[mime] : null;
}

// If an image response lacks a Content-Length, use a positive resource timing
// decodedBodySize hint, where available. Never interpret a zero timing as a size.
export function mediaSizeHint(header, timingSize) {
  if (header !== undefined && header !== null && header !== '') {
    return /^\d+$/.test(header) ? Number(header) : NaN;
  }
  return Number.isSafeInteger(timingSize) && timingSize > 0 ? timingSize : NaN;
}

export function safePixelDimensions(width, height) {
  return Number.isSafeInteger(width) && Number.isSafeInteger(height) &&
    width > 0 && height > 0 && width <= 4096 && height <= 4096 &&
    width * height <= 4_000_000;
}

// Recover an already loaded image as a PNG, without a new network request.
// Browser origin restrictions are preserved; tainted canvas reads are not bypassed.
async function decodedImage(locator, image) {
  if (!safePixelDimensions(image.width, image.height)) return null;
  const base64 = await locator.evaluate((node, expected) => {
    const imgs = [...(node.matches('img') ? [node] : []), ...node.querySelectorAll('img')];
    const img = imgs.find((candidate) => candidate.currentSrc === expected.url &&
      candidate.complete && candidate.naturalWidth === expected.width &&
      candidate.naturalHeight === expected.height);
    if (!img) return null;
    try {
      const canvas = document.createElement('canvas');
      canvas.width = expected.width;
      canvas.height = expected.height;
      const ctx = canvas.getContext('2d');
      if (!ctx) return null;
      ctx.drawImage(img, 0, 0);
      const data = canvas.toDataURL('image/png');
      const prefix = 'data:image/png;base64,';
      if (!data.startsWith(prefix) || data.length > Math.ceil(8 * 1024 * 1024 / 3) * 4 + prefix.length) return null;
      return data.slice(prefix.length);
    } catch { return null; }
  }, image);
  if (!base64) return null;
  const bytes = Buffer.from(base64, 'base64');
  return mediaExtension('image/png', bytes.length) ? bytes : null;
}

// Called in the browser. Sample 25 inset points, and check clipping ancestors.
// This is conservative, not pixel-perfect occlusion detection (e.g. pointer-events:none).
function inspect(node) {
  const r = node.getBoundingClientRect();
  const viewport = { width: innerWidth, height: innerHeight };
  const rect = { x: r.left, y: r.top, width: r.width, height: r.height };
  const style = getComputedStyle(node);
  let clipped = r.left < 0 || r.top < 0 || r.right > innerWidth || r.bottom > innerHeight;
  for (let parent = node.parentElement; parent; parent = parent.parentElement) {
    const p = parent.getBoundingClientRect();
    const css = getComputedStyle(parent);
    if (/(auto|scroll|hidden|clip)/.test(css.overflowX) &&
        (r.left < p.left + parent.clientLeft || r.right > p.left + parent.clientLeft + parent.clientWidth)) clipped = true;
    if (/(auto|scroll|hidden|clip)/.test(css.overflowY) &&
        (r.top < p.top + parent.clientTop || r.bottom > p.top + parent.clientTop + parent.clientHeight)) clipped = true;
  }
  let obscured = 0;
  for (const y of [.06, .28, .5, .72, .94]) {
    for (const x of [.06, .28, .5, .72, .94]) {
      const hit = document.elementFromPoint(r.left + x * r.width, r.top + y * r.height);
      if (!hit || (hit !== node && !node.contains(hit))) obscured++;
    }
  }
  const keys = ['fontFamily', 'fontSize', 'fontWeight', 'lineHeight', 'letterSpacing',
    'color', 'backgroundColor', 'borderRadius', 'borderWidth', 'borderColor',
    'padding', 'boxShadow', 'opacity', 'display', 'gap', 'textAlign'];
  const styles = Object.fromEntries(keys.map((key) => [key, style[key]]));
  return {
    rect, viewport, devicePixelRatio, clipped, obscured,
    visible: style.visibility === 'visible' && style.display !== 'none' && Number(style.opacity) > 0,
    scroll: { x: scrollX, y: scrollY }, styles,
    images: [...(node.matches('img') ? [node] : []), ...node.querySelectorAll('img')]
      .filter((img) => img.complete && img.naturalWidth > 0)
      .map((img) => {
        const timings = performance.getEntriesByName(img.currentSrc, 'resource');
        const size = timings.at(-1)?.decodedBodySize || 0;
        return { url: img.currentSrc, width: img.naturalWidth, height: img.naturalHeight, size };
      }),
    broken: [...(node.matches('img') ? [node] : []), ...node.querySelectorAll('img')]
      .filter((img) => !img.complete || !img.naturalWidth).length,
  };
}

export function suitableComponent(state) {
  return state.visible && !state.clipped && state.obscured === 0 && !state.broken &&
    validRect(state.rect, state.viewport);
}

// No new network requests: retain only bytes actually delivered to this browser.
// No URLs, headers, HTML, text dumps or session data are written to the asset metadata.
export function createExtractor(page, dir, scene, files, warnings) {
  const started = performance.now();
  const components = [];
  const skipped = [];
  const markers = [];
  const responses = new Map();
  const hashes = new Map();
  const folder = join(dir, 'components');
  page.on('response', (response) => {
    if (response.ok() && response.request().resourceType() === 'image' &&
        responses.size < 400) responses.set(response.url(), response);
  });
  const mark = (label) => markers.push({ label, elapsedMs: Math.round(performance.now() - started) });
  const skip = (label, reason) => {
    skipped.push({ label, reason });
    warnings.push('Component ' + label + ': ' + reason);
  };
  const capture = async (label, locator, { media = false } = {}) => {
    if (!/^[a-z0-9-]+$/.test(label) || components.some((c) => c.id === label)) {
      throw new Error('Invalid or duplicate component label');
    }
    const file = join(folder, label + '.png');
    try {
      await locator.waitFor({ state: 'visible', timeout: 8000 });
      await locator.evaluate((node) => node.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'instant' }));
      await page.waitForFunction(() => document.fonts.status === 'loaded', undefined, { timeout: 10000 });
      // Wait only on the chosen component's image elements.
      await locator.evaluate(async (node) => {
        const images = [...(node.matches('img') ? [node] : []), ...node.querySelectorAll('img')];
        await Promise.race([
          Promise.allSettled(images.map((img) => img.decode())),
          new Promise((done) => setTimeout(done, 5000)),
        ]);
      });
      await page.waitForTimeout(150);
      const before = await locator.evaluate(inspect);
      if (!suitableComponent(before)) {
        skip(label, 'target is clipped, obscured, oversized or contains incomplete media');
        return;
      }
      // Use locator screenshot after explicit visibility validation. Recheck geometry
      // afterwards because screenshot preparation may itself scroll or alter layout.
      await mkdir(folder, { recursive: true });
      await locator.screenshot({ path: file, animations: 'disabled', caret: 'hide', scale: 'device', timeout: 10000 });
      const after = await locator.evaluate(inspect);
      if (!suitableComponent(after) || ['x','y','width','height'].some((key) =>
        Math.abs(before.rect[key] - after.rect[key]) > 1)) {
        await rm(file, { force: true });
        skip(label, 'target moved or became obscured during screenshot');
        return;
      }
      const relative = scene + '/components/' + label + '.png';
      files.push(relative);
      const entry = {
        id: label, file: relative, boundsCssPx: after.rect, viewportCssPx: after.viewport,
        devicePixelRatio: after.devicePixelRatio, pageScrollCssPx: after.scroll,
        computedStyle: after.styles, media: [],
        captureType: 'rendered-element-raster', transparencyGuaranteed: false,
      };
      if (media) {
        const diagnostics = { candidates: after.images.length, responseMissing: 0,
          unsupportedTypeOrSize: 0, responseReadFailed: 0, decodedFallback: 0,
          decodedUnavailable: 0 };
        for (const image of after.images.slice(0, 8)) {
          const response = responses.get(image.url);
          let bytes = null;
          let ext = null;
          let source = 'browser-delivered-image';
          if (!response) diagnostics.responseMissing++;
          else {
            try {
              const headers = response.headers();
              ext = mediaExtension(headers['content-type'],
                mediaSizeHint(headers['content-length'], image.size));
              if (!ext) diagnostics.unsupportedTypeOrSize++;
              else {
                const body = await response.body();
                if (mediaExtension(headers['content-type'], body.length)) bytes = body;
                else diagnostics.unsupportedTypeOrSize++;
              }
            } catch {
              diagnostics.responseReadFailed++;
            }
          }
          if (!bytes) {
            try { bytes = await decodedImage(locator, image); } catch { bytes = null; }
            if (!bytes) {
              diagnostics.decodedUnavailable++;
              continue;
            }
            ext = 'png';
            source = 'decoded-browser-image';
            diagnostics.decodedFallback++;
          }
          try {
            const hash = createHash('sha256').update(bytes).digest('hex');
            let path = hashes.get(hash);
            if (!path) {
              const filename = 'media-' + hash.slice(0, 24) + '.' + ext;
              await writeFile(join(folder, filename), bytes);
              path = scene + '/components/' + filename;
              hashes.set(hash, path);
              files.push(path);
            }
            entry.media.push({ file: path, sha256: hash, bytes: bytes.length,
              naturalWidth: image.width, naturalHeight: image.height, source });
          } catch {
            warnings.push('Component ' + label + ': a media file could not be saved');
          }
        }
        entry.mediaDiagnostics = diagnostics;
        if (!entry.media.length) warnings.push('Component ' + label +
          ': no eligible image exported; see mediaDiagnostics in components/index.json');
      }
      components.push(entry);
      mark(label);
    } catch {
      await rm(file, { force: true });
      skip(label, 'component extraction failed; viewport capture retained');
    }
  };
  const finish = async () => {
    await mkdir(folder, { recursive: true });
    const path = scene + '/components/index.json';
    await writeFile(join(folder, 'index.json'), JSON.stringify({
      version: 1, scene, reviewRequired: true, components, skipped,
      timing: { reference: 'approximate elapsed time after page creation; not frame-accurate trim', markers },
    }, null, 2) + '\n');
    files.push(path);
  };
  return { capture, mark, finish };
}
