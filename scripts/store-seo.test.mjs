import { test } from 'node:test';
import assert from 'node:assert/strict';
import { storeStructuredData, serializeStructuredData, storeShareImage } from '../lib/store-seo.ts';

test('store schema describes the actual online store without fabricated ratings or addresses', () => {
  const value = storeStructuredData(
    { store_name: 'A real store', description: 'Merchant description', location: 'Akure' },
    'https://martsplaza.example/store/example',
    'https://martsplaza.example/'
  );
  assert.equal(value['@graph'][0]['@type'], 'OnlineStore');
  assert.equal(value['@graph'][0].name, 'A real store');
  assert.equal(value['@graph'][1].itemListElement[1].name, 'A real store');
  assert.equal('address' in value['@graph'][0], false);
  assert.equal('aggregateRating' in value['@graph'][0], false);
});

test('untrusted merchant text cannot terminate the JSON-LD script', () => {
  const malicious = '</script><script>alert(1)</script>\u2028\u2029';
  const encoded = serializeStructuredData({ name: malicious });
  assert.equal(encoded.includes('<'), false);
  assert.equal(encoded.includes('\u2028'), false);
  assert.deepEqual(JSON.parse(encoded), { name: malicious });
});

test('share images use managed public media through the configured site', () => {
  const path = '/api/v1/media/public/11111111-1111-4111-8111-111111111111/768.webp';
  assert.equal(
    storeShareImage(path, 'https://martsplaza.example/'),
    `https://martsplaza.example${path}`
  );
  assert.equal(
    storeShareImage('/api/v1/media/private/photo', 'https://martsplaza.example/'),
    undefined
  );
  assert.equal(storeShareImage(`${path}?token=secret`, 'https://martsplaza.example/'), undefined);
  assert.equal(storeShareImage(path, undefined), undefined);
});
