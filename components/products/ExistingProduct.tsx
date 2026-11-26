'use client';
import { InlineAlert } from '@/components/ui/inline-alert';
import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { isAxiosError } from 'axios';
import Link from 'next/link';
import { merchantProduct } from '@/lib/merchant-catalog';
import ProductControls, { Run } from './ProductControls';
import styles from './ProductEditor.module.css';
export default function ExistingProduct({ id }: { id: string }) {
  const cache = useQueryClient();
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const query = useQuery({
    queryKey: ['catalog', 'detail', id],
    queryFn: () => merchantProduct(id),
    retry: false,
  });
  const run: Run = async (operation) => {
    setBusy(true);
    setMessage('');
    try {
      await operation();
      await cache.invalidateQueries({ queryKey: ['catalog'] });
      setMessage('Saved.');
    } catch (error) {
      const detail = isAxiosError(error) ? error.response?.data?.detail : null;
      setMessage(
        typeof detail === 'string'
          ? detail
          : error instanceof Error && !isAxiosError(error)
            ? error.message
            : 'Could not confirm the change. Retry with the same details.'
      );
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className={styles.container}>
      <div className={styles.pageTop}>
        <div>
          <span className={styles.eyebrow}>YOUR PRODUCT, IN DETAIL</span>
          <h1 className={styles.pageTitle}>Make the details count.</h1>
        </div>
        <Link href="/inventory" className={styles.backLink}>
          Back to products
        </Link>
        <button
          onClick={() => void cache.invalidateQueries({ queryKey: ['catalog'] })}
          disabled={busy}
          className={styles.btnSecondary}
        >
          Refresh inventory
        </button>
      </div>
      {query.isPending && <p role="status">Loading product…</p>}
      {query.isError && (
        <InlineAlert as="p" role="alert">
          Could not load this product. Return to inventory or try again.
        </InlineAlert>
      )}
      {message && (
        <p role="status" className={styles.infoBox}>
          {message}
        </p>
      )}
      {query.data && !query.isError && (
        <fieldset disabled={busy} aria-busy={busy} className="min-w-0">
          <ProductControls key={id} product={query.data} run={run} />
        </fieldset>
      )}
    </div>
  );
}
