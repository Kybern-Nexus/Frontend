import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium } from '@playwright/test';
import { createExtractor } from './components.mjs';

test('component extraction records visible targets and rejects fixed-overlay and oversized targets', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'marketing-component-'));
  let browser;
  try {
    browser = await chromium.launch({
      headless: true,
      executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH || undefined,
    });
    const page = await browser.newPage({ viewport: { width: 320, height: 480 }, deviceScaleFactor: 2 });
    const files = [];
    const warnings = [];
    const extractor = createExtractor(page, dir, 'fixture', files, warnings);
    await page.setContent('<style>body{margin:0}.target{position:fixed;width:120px;height:40px;background:#de7505;left:20px}#ok{top:50px}#covered{top:150px}#overlay{position:fixed;left:20px;top:150px;width:120px;height:40px;background:#111;z-index:10}#wide{position:fixed;left:0;top:250px;width:500px;height:40px;background:#aaa}</style><div class="target" id="ok">Visible</div><div class="target" id="covered">Covered</div><div id="overlay"></div><div id="wide">Oversized</div>');
    await extractor.capture('visible', page.locator('#ok'));
    await extractor.capture('covered', page.locator('#covered'));
    await extractor.capture('oversized', page.locator('#wide'));
    await extractor.finish();
    const index = JSON.parse(await readFile(join(dir, 'components', 'index.json'), 'utf8'));
    assert.deepEqual(index.components.map((c) => c.id), ['visible']);
    assert.deepEqual(index.skipped.map((c) => c.label), ['covered', 'oversized']);
    assert.equal(index.components[0].boundsCssPx.width, 120);
    assert.equal(index.components[0].devicePixelRatio, 2);
    assert.equal(index.components[0].transparencyGuaranteed, false);
    const png = await readFile(join(dir, 'components', 'visible.png'));
    assert.equal(png.readUInt32BE(16), 240);
    assert.equal(png.readUInt32BE(20), 80);
    assert.equal(warnings.length, 2);
  } finally {
    await browser?.close();
    await rm(dir, { recursive: true, force: true });
  }
});

test('loaded data image without a network response exports a decoded PNG', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'marketing-media-'));
  let browser;
  try {
    browser = await chromium.launch({
      headless: true,
      executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH || undefined,
    });
    const page = await browser.newPage({ viewport: { width: 320, height: 480 }, deviceScaleFactor: 2 });
    const files = [];
    const warnings = [];
    const extractor = createExtractor(page, dir, 'fixture', files, warnings);
    await page.setContent('<style>body{margin:0}img{position:fixed;left:20px;top:50px;width:64px;height:48px}</style><img id="asset" alt="Demo image">');
    await page.evaluate(async () => {
      const canvas = document.createElement('canvas');
      canvas.width = 64;
      canvas.height = 48;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#de7505';
      ctx.fillRect(0, 0, 64, 48);
      const image = document.querySelector('#asset');
      image.src = canvas.toDataURL('image/png');
      await image.decode();
    });
    await extractor.capture('image', page.locator('#asset'), { media: true });
    await extractor.finish();
    const index = JSON.parse(await readFile(join(dir, 'components', 'index.json'), 'utf8'));
    assert.equal(index.components.length, 1);
    const entry = index.components[0];
    assert.equal(entry.media.length, 1);
    assert.equal(entry.media[0].source, 'decoded-browser-image');
    assert.equal(entry.mediaDiagnostics.decodedFallback, 1);
    assert.equal(entry.mediaDiagnostics.responseMissing, 1);
    const png = await readFile(join(dir, 'components', entry.media[0].file.split('/').at(-1)));
    assert.equal(png.readUInt32BE(16), 64);
    assert.equal(png.readUInt32BE(20), 48);
    assert.equal(warnings.length, 0);
  } finally {
    await browser?.close();
    await rm(dir, { recursive: true, force: true });
  }
});
