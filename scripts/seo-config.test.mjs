import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseSiteOrigin, canIndex, canonicalURL } from '../lib/site-config.ts';

test('indexing requires a configured origin and explicit opt-in', () => {
  assert.equal(parseSiteOrigin(''), null);
  assert.equal(canIndex(null, 'true'), false);
  const origin = parseSiteOrigin('https://martsplaza.example');
  for (const flag of [undefined, 'false', '1', 'TRUE']) assert.equal(canIndex(origin, flag), false);
  assert.equal(canIndex(origin, 'true'), true);
  assert.equal(canonicalURL(null, '/'), undefined);
});
test('deployment origin excludes credentials, paths and non-loopback cleartext', () => {
  for (const value of [
    'http://martsplaza.example',
    'https://user:pass@martsplaza.example',
    'https://martsplaza.example/store',
    'https://martsplaza.example?tracking=1',
    'https://martsplaza.example#fragment',
    'file:///tmp/site',
    'not-a-url',
  ]) {
    assert.throws(() => parseSiteOrigin(value));
  }
  assert.equal(parseSiteOrigin('http://127.0.0.1:3011').origin, 'http://127.0.0.1:3011');
});
test('canonical paths cannot change the trusted origin', () => {
  const origin = parseSiteOrigin('https://martsplaza.example');
  for (const path of [
    '//evil.example/path',
    '/\\evil.example/path',
    'https://evil.example',
    '/\npath',
  ]) {
    assert.throws(() => canonicalURL(origin, path));
  }
  assert.equal(canonicalURL(origin, '/store/example'), 'https://martsplaza.example/store/example');
});
