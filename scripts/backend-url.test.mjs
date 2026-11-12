import test from 'node:test';
import assert from 'node:assert/strict';
import { resolveBackendURL } from '../lib/backend-url.ts';

const origin = 'https://backend.example';
test('server API target retains configured origin and exact callback query', () => {
  const target = resolveBackendURL(
    origin,
    '/api/v1/auth/google/callback?code=synthetic%2Fvalue&state=sample'
  );
  assert.equal(target.origin, origin);
  assert.equal(target.pathname, '/api/v1/auth/google/callback');
  assert.equal(target.search, '?code=synthetic%2Fvalue&state=sample');
  assert.equal(
    resolveBackendURL(undefined, '/api/v1/auth/session').origin,
    'http://127.0.0.1:8000'
  );
});

for (const [name, path] of [
  ['dot traversal', '/api/v1/../../metrics'],
  ['encoded dots', '/api/v1/%2e%2e/%2e%2e/metrics'],
  ['double encoded dots', '/api/v1/%252e%252e/%252e%252e/metrics'],
  ['encoded separators', '/api/v1/%2f..%2f..%2fmetrics'],
  ['encoded backslashes', '/api/v1/%5c..%5c..%5cmetrics'],
  ['raw backslashes', '/api/v1/..\\..\\metrics'],
  ['control characters', '/api/v1/\n../metrics'],
  ['fragments', '/api/v1/auth/session#synthetic-private-value'],
  ['another origin', '//other.example/api/v1/auth/session'],
  ['another namespace', '/private'],
]) {
  test('server target rejects ' + name, () => {
    assert.throws(() => resolveBackendURL(origin, path), { message: 'Invalid API path' });
  });
}

test('configuration errors never include supplied server secrets or native URL input', () => {
  const marker = 'synthetic-private-setting';
  for (const configured of [
    'not a URL ' + marker,
    `https://${marker}:password@backend.example`,
    `https://backend.example/path?key=${marker}`,
    `https://backend.example#${marker}`,
    'file:///tmp/backend',
  ]) {
    assert.throws(
      () => resolveBackendURL(configured, '/api/v1/auth/session'),
      (error) => {
        assert.equal(error.message, 'Invalid server API configuration');
        assert.equal(error.cause, undefined);
        assert.equal(error.input, undefined);
        assert.equal(String(error).includes(marker), false);
        return true;
      }
    );
  }
});
