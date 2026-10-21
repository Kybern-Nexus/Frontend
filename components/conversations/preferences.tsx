'use client';
import { FormEvent, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import api from '@/config/axiosConfig';
type Rules = {
  priorities: string[];
  style: string;
  automatic_sales: boolean;
  below_minimum_review_bps: number;
  handback_minutes: number;
  stock_policy: string;
  reservation_minutes: number;
  offer_hours: number;
  large_order_minimum_base: string | null;
};
type Policy = {
  version: number;
  rules: Rules;
  uses_defaults: boolean;
  product_name: string | null;
  product_base_unit: string | null;
};
const field = 'block rounded border p-2';
export default function Preferences({
  productId,
  viewerId,
}: {
  productId?: string;
  viewerId: string;
}) {
  const cache = useQueryClient();
  const [message, setMessage] = useState('');
  const policy = useQuery({
    queryKey: ['selling-policy', viewerId, productId ?? 'store'],
    queryFn: async () =>
      (
        await api.get<Policy>(
          '/api/v1/conversations/policies' +
            (productId ? '?product_id=' + encodeURIComponent(productId) : '')
        )
      ).data,
  });
  return (
    <main className="mx-auto max-w-3xl space-y-6 p-6">
      <h1 className="text-3xl font-semibold">Selling preferences</h1>
      <p>
        {productId
          ? `Product preferences: ${policy.data?.product_name ?? 'Loading product…'}`
          : 'Store-wide preferences'}
      </p>
      <p>
        Defaults apply until you save your preferences. Product minimum prices remain private and
        are managed in inventory.
      </p>
      {policy.data && (
        <PolicyForm
          key={policy.data.version}
          policy={policy.data}
          save={async (rules) => {
            try {
              await api.put('/api/v1/conversations/policies', {
                expected_version: policy.data!.version,
                product_id: productId ?? null,
                rules,
              });
              await cache.invalidateQueries({ queryKey: ['selling-policy'] });
              setMessage('Preferences saved.');
            } catch {
              setMessage('Could not save. Refresh the preferences and try again.');
            }
          }}
        />
      )}
      <p role="status">{message}</p>
    </main>
  );
}
function PolicyForm({ policy, save }: { policy: Policy; save: (rules: Rules) => Promise<void> }) {
  const [priorities, setPriorities] = useState(policy.rules.priorities);
  const [busy, setBusy] = useState(false);
  const choices: Record<string, string> = {
    protect_margin: 'Protect margins',
    close_sales: 'Close sales',
    new_customers: 'Attract new customers',
    loyalty: 'Reward loyalty',
    larger_orders: 'Encourage larger orders',
  };
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const percent = String(data.get('range'));
    if (!/^\d+(\.\d{1,2})?$/.test(percent)) return;
    const [whole, decimal = ''] = percent.split('.');
    setBusy(true);
    try {
      await save({
        priorities,
        style: String(data.get('style')),
        automatic_sales: data.has('automatic'),
        below_minimum_review_bps: Number(whole) * 100 + Number(decimal.padEnd(2, '0')),
        handback_minutes: Number(data.get('handback')),
        stock_policy: String(data.get('stock')),
        reservation_minutes: Number(data.get('reservation')),
        offer_hours: 24,
        large_order_minimum_base: policy.product_base_unit
          ? String(data.get('large-order') ?? '').trim() || null
          : null,
      });
    } finally {
      setBusy(false);
    }
  }
  return (
    <form className="space-y-4" onSubmit={submit}>
      <p>
        {policy.uses_defaults ? 'Using defaults' : 'Saved preferences'} · Version {policy.version}
      </p>
      <fieldset>
        <legend>Selling priorities (choose several; listed in priority order)</legend>
        {Object.entries(choices).map(([key, label]) => (
          <label className="block" key={key}>
            <input
              type="checkbox"
              checked={priorities.includes(key)}
              onChange={(e) =>
                setPriorities((p) => (e.target.checked ? [...p, key] : p.filter((x) => x !== key)))
              }
            />
            {label}
          </label>
        ))}
        {priorities.map((p, i) => (
          <p key={p}>
            {i + 1}. {choices[p]}{' '}
            <button
              type="button"
              disabled={i === 0}
              onClick={() =>
                setPriorities((items) => {
                  const copy = [...items];
                  [copy[i - 1], copy[i]] = [copy[i], copy[i - 1]];
                  return copy;
                })
              }
            >
              Move up
            </button>
          </p>
        ))}
      </fieldset>
      <label>
        Sales style
        <select className={field} name="style" defaultValue={policy.rules.style}>
          <option value="balanced">Balanced</option>
          <option value="firm">Firm</option>
          <option value="flexible">Flexible</option>
        </select>
      </label>
      {policy.product_base_unit ? (
        <label className="block">
          Large-order threshold ({policy.product_base_unit})
          <input
            className={field}
            name="large-order"
            type="number"
            min="0.000001"
            step="0.000001"
            defaultValue={policy.rules.large_order_minimum_base ?? ''}
          />
          <span className="block text-sm">
            Leave blank to disable. When “Encourage larger orders” is selected, quantities at or
            above this threshold may receive better pricing within your minimum. Pack sizes are
            converted to {policy.product_base_unit}; the threshold applies to this product only.
          </span>
        </label>
      ) : (
        <p>Set quantity thresholds in each product’s selling preferences from inventory.</p>
      )}
      <label className="block">
        <input type="checkbox" name="automatic" defaultChecked={policy.rules.automatic_sales} />
        Allow automatic sales within authorized boundaries
      </label>
      <label>
        Below-minimum review range (%)
        <input
          className={field}
          name="range"
          type="number"
          min="0"
          max="100"
          step="0.01"
          defaultValue={policy.rules.below_minimum_review_bps / 100}
          required
        />
      </label>
      <p>
        Zero disables automatic below-minimum review. Seller approval is always required for an
        exception.
      </p>
      <label>
        Seller inactivity handback (minutes)
        <input
          className={field}
          name="handback"
          type="number"
          min="1"
          max="1440"
          defaultValue={policy.rules.handback_minutes}
          required
        />
      </label>
      <label>
        Stock policy
        <select className={field} name="stock" defaultValue={policy.rules.stock_policy}>
          <option value="payment">Payment secures stock (default)</option>
          <option value="agreement_reservation">Reserve after agreement</option>
        </select>
      </label>
      <p>
        With the default, accepting an offer does not hold stock. Optional reservations expire if
        the order remains unpaid.
      </p>
      <label>
        Reservation duration (minutes)
        <input
          className={field}
          name="reservation"
          type="number"
          min="1"
          max="1440"
          defaultValue={policy.rules.reservation_minutes}
          required
        />
      </label>
      <p>Each offer expires after 24 hours. Manual control suppresses automatic handback.</p>
      <button
        className="rounded bg-emerald-800 px-4 py-2 text-white"
        disabled={busy || priorities.length === 0}
      >
        Save preferences
      </button>
    </form>
  );
}
