'use client';

import { InlineAlert } from '@/components/ui/inline-alert';
import { PageLoadingSkeleton, SkeletonBar } from '@/components/ui/loading-skeletons';
import { FormEvent, useState } from 'react';
import Link from 'next/link';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import axios from 'axios';
import api from '@/config/axiosConfig';
import { useAuth } from '@/hooks/useAuth';
import { feeInput, parseFee } from '@/lib/fulfilment';
import { catalogPage } from '@/lib/merchant-catalog';
import styles from '@/components/seller/MerchantDashboard.module.css';
import CustomSelect from '../ui/customSelect';

type Terms = {
  enabled: boolean;
  title: string;
  discount_minor: number;
  scope: 'all' | 'selected';
  product_ids: string[];
  include_negotiated: boolean;
  starts_at: string | null;
  ends_at: string | null;
};
type Settings = {
  store_name: string;
  revision: number;
  terms: Terms;
  selected_products: { id: string; name: string; state: string }[];
};
const path = '/api/v1/commerce/promotions/merchant';
const field = 'block w-full rounded-lg border border-[var(--line)] bg-[var(--surface)] p-3 mt-1';
function localDate(value: string | null) {
  if (!value) return '';
  return new Date(Date.parse(value) + 3600000).toISOString().slice(0, 16);
}
function SettingsForm({ data, refresh }: { data: Settings; refresh: () => Promise<void> }) {
  const { user } = useAuth();
  const [terms, setTerms] = useState(data.terms);
  const [amount, setAmount] = useState(feeInput(data.terms.discount_minor));
  const [starts, setStarts] = useState(localDate(data.terms.starts_at));
  const [ends, setEnds] = useState(localDate(data.terms.ends_at));
  const [page, setPage] = useState(1);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const products = useQuery({
    queryKey: ['promotion-product-picker', user?.id, page],
    queryFn: () => catalogPage(page),
    retry: false,
  });
  async function submit(event: FormEvent) {
    event.preventDefault();
    setError('');
    setBusy(true);
    try {
      const discount = parseFee(amount);
      if (discount === null) throw new Error('Enter the discount amount.');
      if (terms.enabled && discount === 0)
        throw new Error('An enabled promotion needs a positive discount.');
      if (terms.scope === 'selected' && terms.product_ids.length === 0)
        throw new Error('Choose at least one eligible product.');
      if (starts && ends && ends <= starts) throw new Error('Promotion end must follow its start.');
      await api.put(path, {
        ...terms,
        discount_minor: discount,
        expected_revision: data.revision,
        product_ids: terms.scope === 'all' ? [] : terms.product_ids,
        starts_at: starts ? new Date(`${starts}:00+01:00`).toISOString() : null,
        ends_at: ends ? new Date(`${ends}:00+01:00`).toISOString() : null,
      });
      await refresh();
    } catch (e) {
      setError(
        axios.isAxiosError(e) && typeof e.response?.data?.detail === 'string'
          ? e.response.data.detail
          : e instanceof Error && !axios.isAxiosError(e)
            ? e.message
            : 'Could not confirm the promotion was saved. Refresh before trying again.'
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <form
      onSubmit={submit}
      aria-label="Store promotion settings"
      className="rounded-xl border border-[var(--line)] bg-[var(--surface)] p-5 space-y-5"
    >
      <h2 className="text-xl font-bold">{data.store_name}</h2>
      <p>
        A fixed discount applies once per store checkout across eligible goods. Buyers choose
        whether to use it. Commission stays based on the agreed price before promotion.
      </p>
      <fieldset disabled={busy} className="space-y-4">
        <label className="block">
          <input
            type="checkbox"
            checked={terms.enabled}
            onChange={(e) => setTerms({ ...terms, enabled: e.target.checked })}
          />{' '}
          Enable this store promotion
        </label>
        <label className="block">
          Promotion title
          <input
            className={field}
            value={terms.title}
            required
            maxLength={100}
            onChange={(e) => setTerms({ ...terms, title: e.target.value })}
          />
        </label>
        <label className="block">
          Discount amount (₦)
          <input
            className={field}
            inputMode="decimal"
            value={amount}
            required
            onChange={(e) => setAmount(e.target.value)}
          />
        </label>
        <label className="block">
          Eligible products
          <CustomSelect
            label="Eligible products"
            value={terms.scope}
            options={[
              { value: 'all', label: 'All store products' },
              { value: 'selected', label: 'Selected store products' },
            ]}
            onChange={(value) =>
              setTerms({
                ...terms,
                scope: value as Terms['scope'],
                product_ids: [],
              })
            }
          />
        </label>
        {terms.scope === 'selected' && (
          <fieldset className="rounded-lg border border-[var(--line)] p-4 space-y-3">
            <legend>Choose products by name</legend>
            {products.isPending ? (
              <div className="space-y-2 py-2" role="status" aria-label="Loading products">
                <SkeletonBar className="h-9 w-full rounded-xl" />
                <SkeletonBar className="h-9 w-full rounded-xl" />
              </div>
            ) : products.isError ? (
              <InlineAlert as="p" role="alert">
                Products could not be loaded. Change page or reload to try again.
              </InlineAlert>
            ) : (
              products.data?.items
                .filter((p) => p.state !== 'archived')
                .map((product) => (
                  <label className="block" key={product.id}>
                    <input
                      type="checkbox"
                      checked={terms.product_ids.includes(product.id)}
                      disabled={
                        !terms.product_ids.includes(product.id) && terms.product_ids.length >= 100
                      }
                      onChange={(e) =>
                        setTerms({
                          ...terms,
                          product_ids: e.target.checked
                            ? [...terms.product_ids, product.id]
                            : terms.product_ids.filter((id) => id !== product.id),
                        })
                      }
                    />{' '}
                    {product.name} <span className="text-[var(--muted)]">({product.state})</span>
                  </label>
                ))
            )}
            <div className="flex gap-3">
              <button type="button" disabled={page === 1} onClick={() => setPage(page - 1)}>
                Previous products
              </button>
              <span>Page {page}</span>
              <button
                type="button"
                disabled={
                  products.isPending || products.isError || (products.data?.items.length ?? 0) < 20
                }
                onClick={() => setPage(page + 1)}
              >
                More products
              </button>
            </div>
            <p>{terms.product_ids.length} products selected (maximum 100).</p>
            {data.selected_products.length > 0 && (
              <p>Previously selected: {data.selected_products.map((p) => p.name).join(', ')}</p>
            )}
            <button
              type="button"
              className="underline"
              onClick={() => setTerms({ ...terms, product_ids: [] })}
            >
              Clear selected products
            </button>
          </fieldset>
        )}
        <label className="block">
          <input
            type="checkbox"
            checked={terms.include_negotiated}
            onChange={(e) => setTerms({ ...terms, include_negotiated: e.target.checked })}
          />{' '}
          Also apply to accepted negotiated deals
        </label>
        <div className="grid sm:grid-cols-2 gap-4">
          <label>
            Starts at (Nigeria time, optional)
            <input
              className={field}
              type="datetime-local"
              value={starts}
              onChange={(e) => setStarts(e.target.value)}
            />
          </label>
          <label>
            Ends at (Nigeria time, optional)
            <input
              className={field}
              type="datetime-local"
              value={ends}
              onChange={(e) => setEnds(e.target.value)}
            />
          </label>
        </div>
        <p className="text-sm text-[var(--muted)]">
          Blank dates mean immediately and until disabled. Payments remain unavailable. Provider
          charges must be confirmed before any promotion can authorize payment.
        </p>
        <button className={styles.primaryBtn}>{busy ? 'Saving…' : 'Save promotion'}</button>
      </fieldset>
      {error && (
        <InlineAlert as="p" role="alert">
          {error}
        </InlineAlert>
      )}
    </form>
  );
}
export default function PromotionSettings() {
  const { user, isInitializing } = useAuth();
  const cache = useQueryClient();
  const [message, setMessage] = useState('');
  const query = useQuery({
    queryKey: ['merchant-promotion', user?.id],
    enabled: Boolean(user) && !isInitializing,
    retry: false,
    queryFn: async () => (await api.get<Settings>(path)).data,
  });
  async function refresh() {
    await cache.invalidateQueries({ queryKey: ['merchant-promotion', user?.id] });
    await cache.invalidateQueries({ queryKey: ['market-cart'] });
    setMessage('Promotion saved.');
  }
  return (
    <section className={`${styles.container} text-[var(--ink)]`}>
      <div className={styles.pageTop}>
        <div>
          <span className={styles.eyebrow}>YOUR STORE. YOUR OFFER.</span>
          <h1 className={styles.pageTitle}>Make a little room for a good deal.</h1>
          <p className={styles.subheading}>
            Set a promotion with clear prices and eligible products.
          </p>
        </div>
        <Link href="/seller" className="underline">
          Back to your store
        </Link>
      </div>
      {query.isPending ? (
        <PageLoadingSkeleton variant="workspace" label="Loading your promotion…" />
      ) : query.isError ? (
        <InlineAlert as="p" role="alert">
          Your store promotion could not be loaded. Create a store first or reload to try again.
        </InlineAlert>
      ) : (
        <SettingsForm
          key={`${user?.id}:${query.data.revision}`}
          data={query.data}
          refresh={refresh}
        />
      )}
      {message && (
        <p role="status" className="mt-4">
          {message}
        </p>
      )}
    </section>
  );
}
