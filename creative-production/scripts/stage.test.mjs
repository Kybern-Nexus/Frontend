import test from 'node:test';
import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { inside, pngDimensions, selectComponent } from './stage.mjs';
import { makeSoundtrack } from './soundtrack.mjs';

test('asset confinement distinguishes a sibling directory', () => {
  const root = resolve('test-results');
  assert.equal(inside(root, resolve(root, 'marketing', 'image.png')), true);
  assert.equal(inside(root, root), false);
  assert.equal(inside(root, root + '-other/image.png'), false);
  assert.equal(inside(root, resolve(root, '..', 'image.png')), false);
});

test('PNG dimensions require signature and IHDR', () => {
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aX1kAAAAASUVORK5CYII=', 'base64');
  assert.deepEqual(pngDimensions(png), { width: 1, height: 1 });
  assert.throws(() => pngDimensions(Buffer.from('not a png')), /Expected a PNG/);
  const modified = Buffer.from(png);
  modified.writeUInt32BE(99999, 16);
  assert.throws(() => pngDimensions(modified), /Invalid PNG dimensions/);
});

test('component staging refuses absent, duplicated and redirected asset references', () => {
  const scene = 'mobile-feed';
  const entry = { id: 'product-card', file: 'mobile-feed/components/product-card.png' };
  const index = { version: 1, scene, components: [entry] };
  assert.equal(selectComponent(index, scene, entry.id), entry);
  assert.throws(() => selectComponent(index, scene, 'missing'), /Required component unavailable/);
  assert.throws(() => selectComponent({ ...index, components: [entry, entry] }, scene, entry.id), /Required component unavailable/);
  assert.throws(() => selectComponent({ ...index, components: [{ ...entry, file: '../private.png' }] }, scene, entry.id), /Unexpected component/);
});

test('original scratch score is deterministic, non-silent PCM WAV', () => {
  const a = makeSoundtrack(1, 8000);
  assert.deepEqual(a, makeSoundtrack(1, 8000));
  assert.equal(a.toString('ascii', 0, 4), 'RIFF');
  assert.equal(a.toString('ascii', 8, 12), 'WAVE');
  assert.equal(a.readUInt32LE(24), 8000);
  assert.equal(a.readUInt32LE(40), 16000);
  assert.equal(a.length, 16044);
  assert.ok(a.subarray(44).some((byte) => byte !== 0));
});
