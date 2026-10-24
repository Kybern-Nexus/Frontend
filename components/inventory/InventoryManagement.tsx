'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { isAxiosError } from 'axios';
import api from '@/config/axiosConfig';
import { catalogPage, available } from '@/lib/merchant-catalog';
import { money } from '@/lib/fulfilment';
import ProductImage from '@/components/media/product-image';
import styles from './InventoryManagement.module.css';
export default function InventoryManagement() {
  const cache = useQueryClient();
  const [page, setPage] = useState(1);
  const [filter, setFilter] = useState('All');
  const [search, setSearch] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const query = useQuery({
    queryKey: ['catalog', 'page', page],
    queryFn: () => catalogPage(page),
    retry: false,
  });
  const products = query.data?.items || [];
  const filtered = products.filter(
    (p) =>
      (filter === 'All' || p.state.toLowerCase() === filter.toLowerCase()) &&
      `${p.name} ${p.variants.map((v) => v.sku).join(' ')}`
        .toLowerCase()
        .includes(search.toLowerCase())
  );
  async function archive(id: string, version: number, state: string) {
    setBusy(true);
    setMessage('');
    try {
      await api.patch(`/api/v1/catalog/merchant/products/${id}`, {
        expected_version: version,
        state: state === 'archived' ? 'draft' : 'archived',
      });
      await cache.invalidateQueries({ queryKey: ['catalog'] });
      setMessage('Saved.');
    } catch (error) {
      const detail = isAxiosError(error) ? error.response?.data?.detail : null;
      setMessage(
        typeof detail === 'string'
          ? detail
          : 'Could not confirm the change. Refresh before retrying.'
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className={styles.container}>
      <div className={styles.pageTop}>
        <div>
          <span className={styles.eyebrow}>YOUR SHELVES, ONLINE</span>
          <h1 className={styles.pageTitle}>Products & inventory</h1>
          <p className={styles.subheading}>
            Keep every product, option and stock movement in view.
          </p>
        </div>
        <Link href="/add-product" className={styles.addBtn}>
          + Add product
        </Link>
        <button className={styles.addBtn} onClick={() => void query.refetch()} disabled={busy}>
          Refresh inventory
        </button>
      </div>
      <div className={styles.inventorySummary}>
        {[
          ['Products on this page', products.length],
          ['Published', products.filter((p) => p.state === 'published').length],
          ['Drafts', products.filter((p) => p.state === 'draft').length],
        ].map(([label, n]) => (
          <div className={styles.summaryCard} key={label}>
            <span className={styles.summaryLabel}>{label}</span>
            <strong className={styles.summaryValue}>{query.isError ? '—' : n}</strong>
          </div>
        ))}
      </div>
      {message && <p role="status">{message}</p>}
      <section className={styles.cardSection}>
        <div className={styles.inventoryTools}>
          <nav className={styles.inventoryTabs} aria-label="Inventory filters">
            {['All', 'Published', 'Draft', 'Archived'].map((tab) => (
              <button
                key={tab}
                className={`${styles.tabBtn} ${filter === tab ? styles.tabBtnActive : ''}`}
                onClick={() => setFilter(tab)}
              >
                {tab}
              </button>
            ))}
          </nav>
          <input
            aria-label="Search products"
            placeholder="Search this page by product or SKU…"
            className={styles.searchInput}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        {query.isPending && (
          <p role="status" className={styles.emptyState}>
            Loading your products…
          </p>
        )}
        {query.isError && (
          <div role="alert" className={styles.emptyState}>
            Inventory could not be loaded. <Link href="/create-store">Check your store setup</Link>
            <button onClick={() => void query.refetch()}>Try again</button>
          </div>
        )}
        {!query.isPending && !query.isError && filtered.length === 0 && (
          <div className={styles.emptyState}>No products match this view.</div>
        )}
        {!query.isError &&
          filtered.map((p) => (
            <article key={p.id} className="p-5 border-b border-[var(--line)]">
              <div className="flex gap-4 justify-between flex-wrap">
                <div>
                  <h2 className="font-bold text-lg">{p.name}</h2>
                  <p>
                    {p.category} · {p.state}
                  </p>
                  <p>
                    {money(p.asking_price_minor)} per {p.price_basis_quantity} {p.base_unit} ·{' '}
                    {p.negotiable ? 'Negotiable' : 'Fixed price'}
                  </p>
                </div>
                {p.image_url && p.state === 'published' && (
                  <div className="w-20">
                    <ProductImage source={p.image_url} name={p.name} />
                  </div>
                )}
              </div>
              <div className="overflow-x-auto mt-3">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr>
                      {['Option / SKU', 'On hand', 'Reserved', 'Available'].map((h) => (
                        <th key={h} className="p-2">
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {p.variants.map((v) => (
                      <tr key={v.id}>
                        <th className="p-2">{Object.values(v.attributes).join(' · ') || v.sku}</th>
                        <td>
                          {v.on_hand_base} {p.base_unit}
                        </td>
                        <td>
                          {v.reserved_base} {p.base_unit}
                        </td>
                        <td>
                          {available(v.on_hand_base, v.reserved_base)} {p.base_unit}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="flex flex-wrap gap-4 mt-4">
                <Link href={`/add-product?id=${p.id}`} className={styles.addBtn}>
                  Edit {p.name}
                </Link>
                <Link href={`/add-product?id=${p.id}#stock`} className="underline">
                  Record stock change
                </Link>
                <Link href={`/selling-preferences?product_id=${p.id}`} className="underline">
                  Product selling preferences
                </Link>
                <button
                  disabled={busy}
                  className="underline"
                  onClick={() => void archive(p.id, p.version, p.state)}
                >
                  {p.state === 'archived' ? 'Restore as draft' : 'Archive product'}
                </button>
              </div>
            </article>
          ))}
      </section>
      <div className="flex gap-3 mt-4">
        <button disabled={page === 1 || query.isFetching} onClick={() => setPage((p) => p - 1)}>
          Previous products
        </button>
        <button
          disabled={products.length < 20 || query.isFetching}
          onClick={() => setPage((p) => p + 1)}
        >
          Next products
        </button>
      </div>
    </div>
  );
}
