'use client';

import { InlineAlert } from '@/components/ui/inline-alert';
import { PageLoadingSkeleton } from '@/components/ui/loading-skeletons';
import { FormEvent, useState } from 'react';
import Link from 'next/link';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowRight, Check } from 'lucide-react';
import api from '@/config/axiosConfig';
import styles from './MartsSettings.module.css';
import CustomSelect from '../ui/customSelect';

type PriorityKey = 'protect_margin' | 'close_sales' | 'new_customers' | 'loyalty' | 'larger_orders';

type StyleKey = 'balanced' | 'firm' | 'flexible';

type Rules = {
  priorities: PriorityKey[];
  style: StyleKey;
  automatic_sales: boolean;
  below_minimum_review_bps: number;
  handback_minutes: number;
  stock_policy: 'payment' | 'agreement_reservation';
  reservation_minutes: number;
  offer_hours: 24;
  large_order_minimum_base: string | null;
};

type Policy = {
  version: number;
  rules: Rules;
  uses_defaults: boolean;
  product_name: string | null;
  product_base_unit: string | null;
};

export default function Preferences({
  productId,
  viewerId,
}: {
  productId?: string;
  viewerId: string;
}) {
  const cache = useQueryClient();
  const [statusMessage, setStatusMessage] = useState<string>('');

  const policy = useQuery({
    queryKey: ['selling-policy', viewerId, productId ?? 'store'],
    queryFn: async () =>
      (
        await api.get<Policy>(
          '/api/v1/conversations/policies' +
            (productId ? '?product_id=' + encodeURIComponent(productId) : '')
        )
      ).data,
    retry: false,
  });

  return (
    <div className={styles.container}>
      {/* Page Header */}
      <div className={styles.pageTop}>
        <div>
          <span className={styles.eyebrow}>Your instructions. Your control.</span>
          <h1 className={styles.title}>Let Marts know your way</h1>
          <p className={styles.subheading}>
            {productId && policy.data?.product_name
              ? `Overrides for ${policy.data.product_name}. Other items use store defaults.`
              : 'Store defaults apply unless a product has its own override.'}
          </p>
        </div>
        <div className={styles.topBadge}>{productId ? 'Product override' : 'Store defaults'}</div>
      </div>

      {policy.isPending && (
        <PageLoadingSkeleton variant="workspace" label="Loading Marts settings…" />
      )}

      {policy.isError && (
        <InlineAlert as="p" className="text-sm text-red-500" role="alert">
          Unable to load settings. Please refresh the page to retry.
        </InlineAlert>
      )}

      {policy.data && (
        <PolicyForm
          key={policy.data.version}
          policy={policy.data}
          productId={productId}
          statusMessage={statusMessage}
          save={async (rules) => {
            try {
              await api.put('/api/v1/conversations/policies', {
                expected_version: policy.data.version,
                product_id: productId ?? null,
                rules,
              });
              await cache.invalidateQueries({ queryKey: ['selling-policy'] });
              setStatusMessage('Preferences saved.');
              setTimeout(() => setStatusMessage(''), 4000);
            } catch {
              setStatusMessage('Could not save settings. Please retry.');
            }
          }}
        />
      )}
    </div>
  );
}

function PolicyForm({
  policy,
  productId,
  statusMessage,
  save,
}: {
  policy: Policy;
  productId?: string;
  statusMessage: string;
  save: (rules: Rules) => Promise<void>;
}) {
  const [busy, setBusy] = useState(false);
  const [automaticSales, setAutomaticSales] = useState(policy.rules.automatic_sales);
  const [sellingStyle, setSellingStyle] = useState<StyleKey>(policy.rules.style || 'balanced');
  const [firstPriority, setFirstPriority] = useState<PriorityKey>(
    policy.rules.priorities[0] || 'protect_margin'
  );
  const [selectedPriorities, setSelectedPriorities] = useState<PriorityKey[]>(
    policy.rules.priorities
  );
  const [threshold, setThreshold] = useState(policy.rules.large_order_minimum_base ?? '');
  const [reservationMinutes, setReservationMinutes] = useState(
    String(policy.rules.reservation_minutes)
  );
  const [handbackMinutes, setHandbackMinutes] = useState(String(policy.rules.handback_minutes));
  const [reviewPercent, setReviewPercent] = useState(
    String(policy.rules.below_minimum_review_bps / 100)
  );
  const [stockPolicy, setStockPolicy] = useState<'payment' | 'agreement_reservation'>(
    policy.rules.stock_policy || 'payment'
  );

  const allPriorities: PriorityKey[] = [
    'protect_margin',
    'close_sales',
    'new_customers',
    'loyalty',
    'larger_orders',
  ];

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);

    const chosen = selectedPriorities.length
      ? selectedPriorities
      : ['protect_margin' as PriorityKey];
    const reorderedPriorities = [
      ...chosen.filter((key) => key === firstPriority),
      ...chosen.filter((key) => key !== firstPriority),
    ];

    try {
      await save({
        priorities: reorderedPriorities,
        style: sellingStyle,
        automatic_sales: automaticSales,
        below_minimum_review_bps: Math.round(Number(reviewPercent) * 100),
        handback_minutes: Number(handbackMinutes),
        stock_policy: stockPolicy,
        reservation_minutes: Number(reservationMinutes),
        offer_hours: 24,
        large_order_minimum_base: productId ? threshold.trim() || null : null,
      });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className={styles.twoCol}>
      {/* Left Column: Settings Form */}
      <form onSubmit={handleSubmit} className={styles.formCard}>
        {/* 1. Sell within my instructions */}
        <div className={styles.settingGroup}>
          <div className={styles.settingRow}>
            <div>
              <h3 className={styles.settingTitle}>Sell within my instructions</h3>
              <p className={styles.settingDesc}>
                Marts can negotiate inside your authority while you’re away.
              </p>
            </div>
            <input
              type="checkbox"
              className={styles.switch}
              checked={automaticSales}
              onChange={(e) => setAutomaticSales(e.target.checked)}
              aria-label="Sell within my instructions"
            />
          </div>
        </div>

        {/* 2. How do you like to sell? */}
        <div className={styles.settingGroup}>
          <h3 className={styles.settingTitle}>How do you like to sell?</h3>

          <label className={styles.fieldLabel}>
            Selling style
            <CustomSelect
              value={sellingStyle}
              onChange={(value) => setSellingStyle(value as StyleKey)}
              options={[
                { value: 'balanced', label: 'Balanced' },
                { value: 'firm', label: 'Protect margins (Firm)' },
                { value: 'flexible', label: 'Close sales sooner (Flexible)' },
              ]}
            />
          </label>

          <label className={styles.fieldLabel}>
            First priority
            <CustomSelect
              label="First Priority"
              value={firstPriority}
              options={[
                { value: 'protect_margin', label: 'Protect margins' },
                { value: 'close_sales', label: 'Close sales' },
                { value: 'new_customers', label: 'Welcome new customers' },
                { value: 'loyalty', label: 'Reward loyalty' },
                { value: 'larger_orders', label: 'Larger orders' },
              ]}
              onChange={(value) => {
                const priority = value as PriorityKey;

                setFirstPriority(priority);
                setSelectedPriorities((current) =>
                  current.includes(priority) ? current : [...current, priority]
                );
              }}
            />
          </label>
        </div>

        <fieldset className={styles.settingGroup}>
          <legend className={styles.settingTitle}>Selling priorities</legend>
          <p className={styles.settingDesc}>
            Choose one or more. If none is selected, protecting your margin is the default.
          </p>
          {allPriorities.map((key) => (
            <label className={styles.fieldLabel} key={key}>
              <span className="flex items-center gap-3">
                <input
                  type="checkbox"
                  checked={selectedPriorities.includes(key)}
                  onChange={(event) => {
                    const next = event.target.checked
                      ? [...selectedPriorities, key]
                      : selectedPriorities.filter((item) => item !== key);
                    setSelectedPriorities(next);
                    if (!next.includes(firstPriority))
                      setFirstPriority(next[0] ?? 'protect_margin');
                  }}
                />
                {
                  {
                    protect_margin: 'Protect margins',
                    close_sales: 'Close sales',
                    new_customers: 'Welcome new customers',
                    loyalty: 'Reward loyalty',
                    larger_orders: 'Encourage larger orders',
                  }[key]
                }
              </span>
            </label>
          ))}
          {productId && (
            <label className={styles.fieldLabel}>
              Large-order threshold ({policy.product_base_unit ?? 'base units'})
              <input
                className={styles.selectInput}
                type="number"
                min="0.000001"
                max="1000000000000"
                step="0.000001"
                value={threshold}
                onChange={(event) => setThreshold(event.target.value)}
              />
              <span className={styles.settingDesc}>
                Leave empty to clear this product’s quantity threshold.
              </span>
            </label>
          )}
        </fieldset>

        {/* 3. Stock policy */}
        <div className={styles.settingGroup}>
          <h3 className={styles.settingTitle}>Stock policy</h3>

          <div className={styles.radioList}>
            <label
              className={`${styles.radioCard} ${
                stockPolicy === 'payment' ? styles.radioCardSelected : ''
              }`}
            >
              <input
                type="radio"
                name="stock_policy"
                value="payment"
                checked={stockPolicy === 'payment'}
                onChange={() => setStockPolicy('payment')}
                className={styles.radioInput}
              />
              <div>
                <strong className={styles.radioTitle}>Payment secures stock</strong>
                <small className={styles.radioDesc}>
                  Default. An agreement alone does not reserve quantity.
                </small>
              </div>
            </label>

            <label
              className={`${styles.radioCard} ${
                stockPolicy === 'agreement_reservation' ? styles.radioCardSelected : ''
              }`}
            >
              <input
                type="radio"
                name="stock_policy"
                value="agreement_reservation"
                checked={stockPolicy === 'agreement_reservation'}
                onChange={() => setStockPolicy('agreement_reservation')}
                className={styles.radioInput}
              />
              <div>
                <strong className={styles.radioTitle}>Reserve after agreement</strong>
                <small className={styles.radioDesc}>
                  Optional policy: reserve for the configured duration. Price validity remains
                  separate.
                </small>
              </div>
            </label>
          </div>
        </div>

        {stockPolicy === 'agreement_reservation' && (
          <label className={styles.fieldLabel}>
            Reservation duration (minutes)
            <input
              className={styles.selectInput}
              type="number"
              min="1"
              max="1440"
              step="1"
              required
              value={reservationMinutes}
              onChange={(event) => setReservationMinutes(event.target.value)}
            />
          </label>
        )}

        {/* 4. When the merchant steps in */}
        <div className={styles.settingGroup}>
          <h3 className={styles.settingTitle}>When the merchant steps in</h3>
          <p className={styles.settingDesc}>
            Taking over pauses Marts. Explicit manual control prevents automatic handback. The
            default inactivity period is 10 minutes, subject to applicable authority and store
            availability.
          </p>

          <label className={styles.fieldLabel}>
            Seller handback delay (minutes)
            <input
              className={styles.selectInput}
              type="number"
              min="1"
              max="1440"
              step="1"
              required
              value={handbackMinutes}
              onChange={(event) => setHandbackMinutes(event.target.value)}
            />
          </label>
          <label className={styles.fieldLabel}>
            Below-minimum seller review range (%)
            <input
              className={styles.selectInput}
              type="number"
              min="0"
              max="100"
              step="0.01"
              required
              value={reviewPercent}
              onChange={(event) => setReviewPercent(event.target.value)}
            />
          </label>
          <div className={styles.infoBox}>
            {policy.rules.below_minimum_review_bps > 0
              ? `Below-minimum automatic review range is configured at ${policy.rules.below_minimum_review_bps / 100}%. A seller can approve a specific exception; Marts cannot approve one on its own.`
              : 'No below-minimum automatic review range is configured. A seller can approve a specific exception; Marts cannot approve one on its own.'}
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-4 pt-2">
          <button type="submit" disabled={busy} className={styles.saveBtn}>
            {busy ? 'Saving…' : 'Save preferences'}
            <Check className="w-4 h-4 ml-1" />
          </button>
          {statusMessage && (
            <span className="text-xs font-semibold text-[var(--orange)]" role="status">
              {statusMessage}
            </span>
          )}
        </div>
      </form>

      {/* Right Column: Cards */}
      <aside className="space-y-6">
        <section className={styles.sideCard}>
          <h3 className={styles.sideTitle}>Private means private</h3>
          <p className={styles.sideText}>
            Effective private minimums and exception gaps belong only in your authorized merchant
            tools. They never appear in buyer-facing offers.
          </p>
          <Link href="/inventory" className={styles.sideLink}>
            Edit product pricing <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </section>

        <section className={styles.sideCard}>
          <h3 className={styles.sideTitle}>Visible defaults</h3>
          <ul className={styles.defaultsList}>
            <li className={styles.defaultsItem}>
              Offer validity · {policy.rules.offer_hours || 24} hours
            </li>
            <li className={styles.defaultsItem}>
              Optional reservation · {policy.rules.reservation_minutes || 30} minutes
            </li>
            <li className={styles.defaultsItem}>
              Seller inactivity · {policy.rules.handback_minutes || 10} minutes
            </li>
            <li className={styles.defaultsItem}>
              Below-minimum review range ·{' '}
              {policy.rules.below_minimum_review_bps > 0
                ? `${policy.rules.below_minimum_review_bps / 100}%`
                : 'Unset'}
            </li>
          </ul>
          <div className={styles.dashedBox}>
            Saved preferences apply to your store across devices.
          </div>
        </section>
      </aside>
    </div>
  );
}
