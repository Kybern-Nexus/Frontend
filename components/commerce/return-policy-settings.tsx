'use client';

import { InlineAlert } from '@/components/ui/inline-alert';
import { SkeletonBar } from '@/components/ui/loading-skeletons';
import { FormEvent, useId, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import api from '@/config/axiosConfig';
import { FieldInfo } from './field-info';
import CustomSelect from '../ui/customSelect';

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
      <h2 className="text-lg font-bold text-[var(--ink)]">
        Returns when a buyer changes their mind
      </h2>
      <p className="text-xs leading-relaxed text-[var(--muted)]">
        Optional returns are off by default. Faulty, incorrect, damaged or misdescribed goods remain
        protected regardless of these settings.
      </p>
      <p className="text-xs leading-relaxed text-[var(--muted)]">
        For voluntary refunds, buyers review retained payment processing charges and only MartsPlaza
        commission already collected before confirming their wallet refund. Standard sales
        commission is 5%; your eligible waitlist waiver is unchanged. These deductions do not apply
        to protected seller-fault refunds.
      </p>
      <fieldset
        disabled={busy || !!command}
        className="space-y-3 rounded-xl border border-[var(--line)] bg-[var(--surface)] p-4"
      >
        <label className="flex items-center gap-2 text-sm text-[var(--ink)]">
          <input
            type="checkbox"
            checked={terms.change_of_mind_enabled}
            onChange={(e) => setTerms({ ...terms, change_of_mind_enabled: e.target.checked })}
          />
          <span>Allow change-of-mind returns</span>
          <FieldInfo
            label="Allow change-of-mind returns"
            description="When enabled, buyers can request a voluntary return within your return window even if the item is not faulty."
          />
        </label>
        {terms.change_of_mind_enabled && (
          <>
            <label className="block text-xs font-semibold text-[var(--ink)]">
              <span className="inline-flex items-center gap-1.5">
                <span>Days after verified receipt</span>
                <FieldInfo
                  label="Days after verified receipt"
                  description="How many days (1–30) after confirmed delivery or pickup a buyer can request a voluntary return."
                />
              </span>
              <input
                className="mt-1 block rounded-xl border border-[var(--line)] bg-[var(--paper,#fff)] px-3 py-2 text-sm text-[var(--ink)]"
                type="number"
                min={1}
                max={30}
                required
                value={terms.window_days}
                onChange={(e) => setTerms({ ...terms, window_days: Number(e.target.value) })}
              />
            </label>
            <label className="flex items-center gap-2 text-sm text-[var(--ink)]">
              <input
                type="checkbox"
                checked={terms.require_unused}
                onChange={(e) => setTerms({ ...terms, require_unused: e.target.checked })}
              />
              <span>Goods must be unused</span>
              <FieldInfo
                label="Goods must be unused"
                description="Requires the returned item to be in unused condition."
              />
            </label>
            <label className="flex items-center gap-2 text-sm text-[var(--ink)]">
              <input
                type="checkbox"
                checked={terms.require_unopened}
                onChange={(e) => setTerms({ ...terms, require_unopened: e.target.checked })}
              />
              <span>Goods must be unopened</span>
              <FieldInfo
                label="Goods must be unopened"
                description="Requires original packaging/seals to remain unopened for change-of-mind returns."
              />
            </label>
            <label
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--ink)]"
              htmlFor={shippingId}
            >
              <span>Return shipping</span>
              <FieldInfo
                label="Return shipping"
                description="Determines who pays for shipping the item back on voluntary change-of-mind returns."
              />
            </label>
            <CustomSelect
              label="Return Shipping Cost"
              value={terms.buyer_pays_return ? 'buyer' : 'seller'}
              options={[
                { value: 'buyer', label: 'Buyer pays' },
                { value: 'seller', label: 'Store pays' },
              ]}
              onChange={(value) =>
                setTerms({
                  ...terms,
                  buyer_pays_return: value === 'buyer',
                })
              }
            />
            <p className="text-xs text-[var(--muted)]">
              Opened food and perishable food are excluded from change-of-mind returns.
            </p>
            <label className="block text-xs font-semibold text-[var(--ink)]">
              <span className="inline-flex items-center gap-1.5">
                <span>Additional return instructions</span>
                <FieldInfo
                  label="Additional return instructions"
                  description="Optional instructions shown to buyers at checkout (e.g., drop-off desk or packaging requirements)."
                />
              </span>
              <textarea
                className="mt-1 block w-full rounded-xl border border-[var(--line)] bg-[var(--paper,#fff)] px-3 py-2 text-sm text-[var(--ink)]"
                rows={2}
                maxLength={1000}
                value={terms.instructions}
                onChange={(e) => setTerms({ ...terms, instructions: e.target.value })}
              />
            </label>
          </>
        )}
      </fieldset>
      <button
        className="rounded-xl border border-[var(--line)] bg-[var(--surface)] px-4 py-2 text-sm font-semibold text-[var(--ink)] transition hover:border-[var(--orange)] disabled:opacity-50"
        disabled={busy}
        type="submit"
      >
        {busy ? 'Saving…' : command ? 'Retry saving the same policy' : 'Save return policy'}
      </button>
      {message && (
        <p role="status" className="text-xs font-medium text-[var(--orange)]">
          {message}
        </p>
      )}
    </form>
  );
}

export default function ReturnPolicySettings({ principal }: { principal: string }) {
  const query = useQuery({
    queryKey: ['return-policy-settings', principal],
    queryFn: async () => (await api.get<Policy>(path)).data,
    retry: false,
    staleTime: 30_000,
  });
  return (
    <section id="return-policy" className="space-y-4 border-t pt-6">
      {query.isPending && (
        <div className="space-y-3 py-2" role="status" aria-label="Loading return policy">
          <SkeletonBar className="h-5 w-40" />
          <SkeletonBar className="h-10 w-full rounded-xl" />
        </div>
      )}
      {query.isError && (
        <InlineAlert as="p" role="alert">
          Could not load your return policy.
        </InlineAlert>
      )}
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
