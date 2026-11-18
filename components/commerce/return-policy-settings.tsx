'use client';

import { FormEvent, useId, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import api from '@/config/axiosConfig';

type Terms = {
  change_of_mind_enabled: boolean;
  window_days: number;
  require_unused: boolean;
  require_unopened: boolean;
  buyer_pays_return: boolean;
  instructions: string;
};
type Policy = { revision: number; terms: Terms };
const path = '/api/v1/commerce/return-policy/merchant';

function PolicyForm({ policy }: { policy: Policy }) {
  const shippingId = useId();
  const cache = useQueryClient();
  const [terms, setTerms] = useState(policy.terms);
  const [command, setCommand] = useState<
    (Terms & { client_id: string; expected_revision: number }) | null
  >(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  async function save(event: FormEvent) {
    event.preventDefault();
    const body = command ?? {
      ...terms,
      client_id: crypto.randomUUID(),
      expected_revision: policy.revision,
    };
    setCommand(body);
    setBusy(true);
    setMessage('');
    try {
      await api.put(path, body);
      setCommand(null);
      setMessage('Return policy saved. Existing orders keep the policy agreed at checkout.');
      await cache.invalidateQueries({ queryKey: ['return-policy-settings'] });
    } catch {
      setMessage(
        'Could not confirm the save. Retry the same settings, or refresh to review the current policy.'
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <form onSubmit={save} className="space-y-4" aria-label="Store return policy">
      <h2 className="text-xl font-semibold">Returns when a buyer changes their mind</h2>
      <p>
        Optional returns are off by default. Faulty, incorrect, damaged or misdescribed goods remain
        protected regardless of these settings.
      </p>
      <p>
        For voluntary refunds, buyers review retained Payluk processing charges and only MartsPlaza
        commission already collected before confirming their wallet refund. Standard sales
        commission is 5%; your eligible waitlist waiver is unchanged. These deductions do not apply
        to protected seller-fault refunds.
      </p>
      <fieldset disabled={busy || !!command} className="space-y-3 rounded border p-4">
        <label className="block">
          <input
            type="checkbox"
            checked={terms.change_of_mind_enabled}
            onChange={(e) => setTerms({ ...terms, change_of_mind_enabled: e.target.checked })}
          />{' '}
          Allow change-of-mind returns
        </label>
        {terms.change_of_mind_enabled && (
          <>
            <label className="block">
              Days after verified receipt
              <input
                className="block border p-2"
                type="number"
                min={1}
                max={30}
                required
                value={terms.window_days}
                onChange={(e) => setTerms({ ...terms, window_days: Number(e.target.value) })}
              />
            </label>
            <label className="block">
              <input
                type="checkbox"
                checked={terms.require_unused}
                onChange={(e) => setTerms({ ...terms, require_unused: e.target.checked })}
              />{' '}
              Goods must be unused
            </label>
            <label className="block">
              <input
                type="checkbox"
                checked={terms.require_unopened}
                onChange={(e) => setTerms({ ...terms, require_unopened: e.target.checked })}
              />{' '}
              Goods must be unopened
            </label>
            <label className="block" htmlFor={shippingId}>
              Return shipping
            </label>
            <select
              id={shippingId}
              className="block border p-2"
              value={terms.buyer_pays_return ? 'buyer' : 'seller'}
              onChange={(e) =>
                setTerms({ ...terms, buyer_pays_return: e.target.value === 'buyer' })
              }
            >
              <option value="buyer">Buyer pays</option>
              <option value="seller">Store pays</option>
            </select>
            <p>Opened food and perishable food are excluded from change-of-mind returns.</p>
            <label className="block">
              Additional return instructions
              <textarea
                className="block w-full border p-2"
                maxLength={1000}
                value={terms.instructions}
                onChange={(e) => setTerms({ ...terms, instructions: e.target.value })}
              />
            </label>
          </>
        )}
      </fieldset>
      <button className="rounded border px-4 py-2" disabled={busy} type="submit">
        {busy ? 'Saving…' : command ? 'Retry saving the same policy' : 'Save return policy'}
      </button>
      {message && <p role="status">{message}</p>}
    </form>
  );
}

export default function ReturnPolicySettings({ principal }: { principal: string }) {
  const query = useQuery({
    queryKey: ['return-policy-settings', principal],
    queryFn: async () => (await api.get<Policy>(path)).data,
    retry: false,
    gcTime: 0,
  });
  return (
    <section id="return-policy" className="space-y-4 border-t pt-6">
      {query.isPending && <p role="status">Loading return policy…</p>}
      {query.isError && <p role="alert">Could not load your return policy.</p>}
      <button className="underline" onClick={() => void query.refetch()}>
        Refresh return policy
      </button>
      {query.data && (
        <PolicyForm
          key={`${principal}:${query.data.revision}:${query.dataUpdatedAt}`}
          policy={query.data}
        />
      )}
    </section>
  );
}
