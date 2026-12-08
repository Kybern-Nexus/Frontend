import { test } from 'node:test';
import assert from 'node:assert/strict';
import { QueryClient, QueryObserver } from '@tanstack/react-query';
import { pollingInterval, queryDefaults } from '../lib/query-polling.ts';

test('polling slows during outages, stops for denied sessions, and recovers on success', () => {
  const poll = pollingInterval(2000);
  assert.equal(poll({ state: { status: 'success', error: null, errorUpdateCount: 8 } }), 2000);
  assert.equal(poll({ state: { status: 'error', error: {}, errorUpdateCount: 1 } }), 30000);
  assert.equal(
    pollingInterval(30000)({ state: { status: 'error', error: {}, errorUpdateCount: 9 } }),
    120000
  );
  for (const status of [401, 403]) {
    assert.equal(
      poll({ state: { status: 'error', error: { response: { status } }, errorUpdateCount: 1 } }),
      false
    );
  }
});

test('mounting another observer reuses fresh data, and invalidation still refreshes it', async () => {
  const client = new QueryClient({ defaultOptions: queryDefaults });
  let calls = 0;
  const options = { queryKey: ['synthetic-status'], queryFn: async () => ++calls };
  try {
    await client.fetchQuery(options);
    const first = new QueryObserver(client, options);
    const second = new QueryObserver(client, options);
    const a = first.subscribe(() => {});
    const b = second.subscribe(() => {});
    try {
      assert.equal(calls, 1);
      await client.invalidateQueries({ queryKey: options.queryKey });
      assert.equal(calls, 2);
    } finally {
      a();
      b();
    }
  } finally {
    client.clear();
  }
});

test('query layer does not multiply transport retries during an outage', async () => {
  const client = new QueryClient({ defaultOptions: queryDefaults });
  let calls = 0;
  try {
    await assert.rejects(
      client.fetchQuery({
        queryKey: ['synthetic-failure'],
        queryFn: async () => {
          calls++;
          throw new Error('Unavailable');
        },
      })
    );
    assert.equal(calls, 1);
  } finally {
    client.clear();
  }
});
