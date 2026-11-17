import test from 'node:test';
import assert from 'node:assert/strict';
import { authRedirectError, passwordSignInError } from '../lib/auth-redirect-errors.ts';

test('existing-email Google failures preserve password and recovery access without promising linking controls', () => {
  const message = authRedirectError('account_link_required');
  assert.match(message, /existing password/);
  assert.match(message, /Forgot password/);
  assert.doesNotMatch(message, /Connect Google|settings|account_link_required/);
});

test('callback session failures explain incomplete sign-in instead of apparent success', () => {
  assert.match(authRedirectError('sign_in_incomplete'), /wasn’t completed/);
  assert.match(authRedirectError('sign_in_incomplete'), /sign in again/);
  assert.equal(authRedirectError(null), null);
});

test('only fixed codes choose messages, including prototype keys and untrusted provider details', () => {
  const fallback = authRedirectError('unknown');
  for (const value of [
    '__proto__',
    'constructor',
    'toString',
    '',
    'google_timeout&token=synthetic-private-value',
    '<svg onload=synthetic-private-value>',
  ]) {
    const message = authRedirectError(value);
    assert.equal(typeof message, 'string');
    assert.equal(message, fallback);
    assert.equal(message.includes('synthetic-private-value'), false);
  }
  for (const code of [
    'invalid_oauth',
    'invalid_identity',
    'account_unavailable',
    'google_timeout',
    'google_tls_failed',
    'google_client_configuration',
    'google_code_rejected',
    'google_scope_mismatch',
    'google_exchange_failed',
  ]) {
    const message = authRedirectError(code);
    assert.equal(typeof message, 'string');
    assert.equal(message.includes(code), false);
    assert.match(message, /try again|Try again|Start again|Use your|contact/i);
  }
});

test('guest cart conflicts preserve an explicit review path rather than discarding or blaming a service outage', () => {
  const message = authRedirectError('guest_cart_conflict');
  assert.match(message, /guest cart needs review/);
  assert.match(message, /Open your cart, adjust its items, and try again/);
  assert.doesNotMatch(message, /discard|cleared|temporarily unavailable|automatic/i);
});

test('password sign-in status guidance stays fixed across form and toast consumers', () => {
  for (const [status, pattern] of [
    [401, /Email or password is incorrect/],
    [403, /account can’t sign in/],
    [409, /guest cart needs review/],
    [429, /wait before trying again/],
    [503, /temporarily unavailable/],
  ]) {
    assert.match(passwordSignInError(status), pattern);
  }
  assert.equal(passwordSignInError(409), authRedirectError('guest_cart_conflict'));
  for (const unknown of [
    undefined,
    418,
    500,
    'synthetic-private-error',
    {
      toString() {
        throw new Error('must not inspect error input');
      },
    },
  ]) {
    assert.equal(passwordSignInError(unknown), passwordSignInError(503));
    assert.equal(passwordSignInError(unknown).includes('synthetic-private-error'), false);
  }
});
