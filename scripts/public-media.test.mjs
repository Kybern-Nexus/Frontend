import { test } from 'node:test';
import assert from 'node:assert/strict';
import { publicImagePath, publicImageLoader, merchantImagePath } from '../lib/public-media.ts';
const path = '/api/v1/media/public/11111111-1111-4111-8111-111111111111/768.webp';
test('managed media normalizes every configured backend host to the same-origin route', () => {
  for (const source of [
    path,
    `http://localhost:8000${path}`,
    `https://cdn.example${path}?ignored=1`,
  ])
    assert.equal(publicImagePath(source), path);
});
test('arbitrary remote, inline, local and malformed sources never enter public media', () => {
  for (const source of [
    'https://tracker.example/pixel.png',
    'http://127.0.0.1:1234/admin',
    'data:image/svg+xml,<svg/>',
    'blob:https://example.com/photo',
    '/assets/unknown.png',
    `${path}/more`,
    path.replace('768', '400'),
  ])
    assert.equal(publicImagePath(source), null);
});
test('responsive variants remain managed and bounded to generated sizes', () => {
  for (const [width, variant] of [
    [32, 320],
    [320, 320],
    [321, 768],
    [768, 768],
    [769, 1600],
    [2000, 1600],
  ])
    assert.equal(
      publicImageLoader({ src: path, width }),
      path.replace('/768.webp', `/${variant}.webp`)
    );
  assert.equal(
    publicImageLoader({ src: 'https://tracker.example/pixel.png', width: 36 }),
    '/assets/product-placeholder.svg'
  );
});

test('private preview paths remain separate from public media and external sources', () => {
  const privatePath =
    '/api/v1/media/merchant/products/11111111-1111-4111-8111-111111111111/photos/22222222-2222-4222-8222-222222222222/320.webp';
  assert.equal(merchantImagePath(`http://localhost:8000${privatePath}`), privatePath);
  assert.equal(publicImagePath(privatePath), null);
  assert.equal(merchantImagePath('https://external.example/photo.png'), null);
  assert.equal(merchantImagePath(path), null);
});
