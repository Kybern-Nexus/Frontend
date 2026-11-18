'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import api from '@/config/axiosConfig';
import { money } from '@/lib/fulfilment';
import styles from './checkout.module.css';

export default function StoreCreditPicker({
  store,
  principal,
  selected,
  choose,
}: {
  store: string;
  principal: string;
  selected: number;
  choose: (minor: number) => void;
}) {
  const query = useQuery({
    queryKey: ['same-store-credit', principal, store],
    queryFn: async () =>
      (
        await api.get<{
          store_name: string;
          available_minor: number;
          owed_minor: number;
          minimum_cash_payment_minor: number;
        }>(`/api/v1/commerce/store-credit/stores/${store}`)
      ).data,
    retry: false,
    gcTime: 0,
  });
  const [value, setValue] = useState('');
  const valid = /^\d{1,12}(\.\d{1,2})?$/.test(value);
  const [whole, fraction = ''] = value.split('.');
  const minor = valid ? Number(whole) * 100 + Number(fraction.padEnd(2, '0')) : 0;
  if (query.isPending) return <p className={styles.caption}>Checking same-store credit…</p>;
  if (query.isError)
    return (
      <p className={styles.caption}>
        Could not load same-store credit.{' '}
        <button className={styles.link} onClick={() => void query.refetch()}>
          Retry
        </button>
      </p>
    );
  if (!query.data || (!query.data.owed_minor && selected === 0)) return null;
  return (
    <section className={styles.notice} aria-label="Apply same-store refund credit">
      <h3 className="font-bold">Credit owed by {query.data.store_name}</h3>
      <p>
        {money(query.data.available_minor)} available for this store. This is seller debt, separate
        from your Payluk wallet cash.
      </p>
      <p>
        The cash merchandise amount after credit must be at least{' '}
        {money(query.data.minimum_cash_payment_minor)}. The exact payment and fees appear in your
        checkout review.
      </p>
      {selected > 0 && <p>Selected credit: {money(selected)}</p>}
      <label className="block">
        Credit to use (₦)
        <input
          className="block border rounded p-2"
          inputMode="decimal"
          maxLength={15}
          value={value}
          onChange={(e) => setValue(e.target.value)}
        />
      </label>
      <button
        type="button"
        className={styles.link}
        disabled={!valid || minor <= 0 || minor > query.data.available_minor}
        onClick={() => choose(minor)}
      >
        Use this credit in checkout review
      </button>{' '}
      {selected > 0 && (
        <button type="button" className={styles.link} onClick={() => choose(0)}>
          Remove credit selection
        </button>
      )}
    </section>
  );
}
