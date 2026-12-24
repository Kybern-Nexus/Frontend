'use client';

import { InlineAlert } from '@/components/ui/inline-alert';
import { ProductGridSkeleton } from '@/components/ui/loading-skeletons';
import Modal from '@/components/modal/modal';

import { useRef, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { isAxiosError } from 'axios';
import { Plus, Package, X } from 'lucide-react';
import api from '@/config/axiosConfig';
import { catalogPage, available } from '@/lib/merchant-catalog';
import { money } from '@/lib/fulfilment';
import ProductImage from '@/components/media/product-image';
import type { Product } from '@/components/products/ProductControls';
import styles from './InventoryManagement.module.css';
import CustomSelect from '../ui/customSelect';

export default function InventoryManagement() {
  const cache = useQueryClient();
  const [page, setPage] = useState(1);
  const [filter, setFilter] = useState('All');
  const [search, setSearch] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  // Stock movement modal state
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [selectedVariantId, setSelectedVariantId] = useState<string>('');
  const [movementKind, setMovementKind] = useState<
    'restock' | 'external_sale' | 'damage' | 'correction'
  >('restock');
  const [movementQty, setMovementQty] = useState('1');
  const [movementReason, setMovementReason] = useState('');
  const [movementError, setMovementError] = useState('');
  const [movementBusy, setMovementBusy] = useState(false);
  const movementInFlight = useRef(false);
  const [pendingMovement, setPendingMovement] = useState<{
    variantId: string;
    body: {
      command_id: string;
      unit_id: string;
      kind: typeof movementKind;
      quantity: string;
      reason: string;
      expected_version: number;
    };
  } | null>(null);

  const stateParam =
    filter === 'Draft' || filter === 'Published' || filter === 'Archived'
      ? filter.toLowerCase()
      : undefined;
  const lowStockParam = filter === 'Low stock';

  const query = useQuery({
    queryKey: ['catalog', 'page', page, search.trim(), stateParam ?? 'all', lowStockParam],
    queryFn: async () => {
      const hasServerFilter = Boolean(search.trim() || stateParam || lowStockParam);
      if (!hasServerFilter) return catalogPage(page);
      return (
        await api.get<{ items: Product[]; page: number; size: number }>(
          '/api/v1/catalog/merchant/products',
          {
            params: {
              page,
              size: 20,
              ...(search.trim() ? { q: search.trim() } : {}),
              ...(stateParam ? { state: stateParam } : {}),
              ...(lowStockParam ? { low_stock: true } : {}),
            },
          }
        )
      ).data;
    },
    retry: false,
  });

  const products = query.data?.items || [];

  const isLowStockProduct = (p: Product) =>
    p.variants.some((v) => {
      const avail = Number(available(v.on_hand_base, v.reserved_base));
      return Number.isFinite(avail) && avail < 5;
    });

  const lowStockVariantCount = products.reduce((acc, p) => {
    return (
      acc +
      p.variants.filter((v) => {
        const avail = Number(available(v.on_hand_base, v.reserved_base));
        return Number.isFinite(avail) && avail < 5;
      }).length
    );
  }, 0);

  const filtered = products.filter((p) => {
    const matchesFilter =
      filter === 'All' ||
      (filter === 'Low stock'
        ? isLowStockProduct(p)
        : p.state.toLowerCase() === filter.toLowerCase());

    const matchesSearch =
      !search ||
      `${p.name} ${p.variants.map((v) => v.sku).join(' ')}`
        .toLowerCase()
        .includes(search.toLowerCase());

    return matchesFilter && matchesSearch;
  });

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

  function openStockModal(p: Product) {
    if (movementInFlight.current || pendingMovement) return;
    setSelectedProduct(p);
    setSelectedVariantId(p.variants[0]?.id || '');
    setMovementKind('restock');
    setMovementQty('1');
    setMovementReason('');
    setMovementError('');
  }

  function closeStockModal() {
    if (movementInFlight.current || pendingMovement) return;
    setSelectedProduct(null);
    setSelectedVariantId('');
    setMovementError('');
  }

  async function handleStockSubmit(e: FormEvent) {
    e.preventDefault();
    if (movementInFlight.current || !selectedProduct || !selectedVariantId) return;
    const variant = selectedProduct.variants.find((v) => v.id === selectedVariantId);
    if (!variant) return;
    // The input is labelled in base units, so a package conversion is not valid.
    const unit = variant.units.find(
      (item) => item.active && /^1(?:\.0+)?$/.test(item.base_units_per_unit)
    );
    if (!pendingMovement && !unit) {
      setMovementError(
        'No active selling measure equals one base unit. Configure a base-unit measure before recording this adjustment.'
      );
      return;
    }
    const command = pendingMovement || {
      variantId: variant.id,
      body: {
        command_id: crypto.randomUUID(),
        unit_id: unit!.id,
        kind: movementKind,
        quantity: movementQty,
        reason: movementReason || 'Stock adjustment from inventory',
        expected_version: variant.version,
      },
    };
    movementInFlight.current = true;
    setPendingMovement(command);
    setMovementBusy(true);
    setMovementError('');
    try {
      await api.post(
        `/api/v1/catalog/merchant/variants/${command.variantId}/movements`,
        command.body
      );
      setPendingMovement(null);
      setSelectedProduct(null);
      setSelectedVariantId('');
      setMessage('Stock movement recorded.');
      void cache.invalidateQueries({ queryKey: ['catalog'] });
    } catch (err) {
      const status = isAxiosError(err) ? err.response?.status : undefined;
      const detail = isAxiosError(err) ? err.response?.data?.detail : null;
      if (status && status >= 400 && status < 500 && status !== 408 && status !== 429) {
        setPendingMovement(null);
        setMovementError(
          typeof detail === 'string'
            ? detail
            : 'Stock movement was not accepted. Review the values and refresh stock before trying again.'
        );
        void cache.invalidateQueries({ queryKey: ['catalog'] });
      } else {
        setMovementError(
          'The stock change is not confirmed. Keep this dialog open and retry the same movement to check safely.'
        );
      }
    } finally {
      movementInFlight.current = false;
      setMovementBusy(false);
    }
  }

  const handleSearchSubmit = (e: FormEvent) => {
    e.preventDefault();
    setSearch(searchInput.trim());
  };

  return (
    <div>
      <div className={styles.pageTop}>
        <div>
          <span className={styles.eyebrow}>YOUR SHELVES, ONLINE</span>
          <h1 className={styles.pageTitle}>Products & inventory</h1>
          <p className={styles.subheading}>
            Keep every product, option and stock movement in view.
          </p>
        </div>
        <Link href="/add-product" className={styles.addBtn}>
          <Plus className="w-4 h-4 mr-1 inline" /> Add product
        </Link>
      </div>

      {/* Summary Cards */}
      <div className={styles.inventorySummary}>
        <div className={styles.summaryCard}>
          <span className={styles.summaryLabel}>Products</span>
          <strong className={styles.summaryValue}>{query.isError ? '—' : products.length}</strong>
        </div>
        <div className={styles.summaryCard}>
          <span className={styles.summaryLabel}>Published</span>
          <strong className={styles.summaryValue}>
            {query.isError ? '—' : products.filter((p) => p.state === 'published').length}
          </strong>
        </div>
        <div className={styles.summaryCard}>
          <span className={styles.summaryLabel}>Drafts</span>
          <strong className={styles.summaryValue}>
            {query.isError ? '—' : products.filter((p) => p.state === 'draft').length}
          </strong>
        </div>
        <div className={styles.summaryCard}>
          <span className={styles.summaryLabel}>Low-stock variants</span>
          <strong className={styles.summaryValue}>
            {query.isError ? '—' : lowStockVariantCount}
          </strong>
        </div>
      </div>

      {message && (
        <p role="status" className="text-xs font-semibold text-[var(--orange)] mb-4">
          {message}
        </p>
      )}

      {/* Main Catalog Card */}
      <section className={styles.cardSection}>
        <div className={styles.inventoryTools}>
          <nav className={styles.inventoryTabs} aria-label="Inventory filters">
            {['All', 'Published', 'Draft', 'Archived', 'Low stock'].map((tab) => (
              <button
                key={tab}
                type="button"
                className={`${styles.tabBtn} ${filter === tab ? styles.tabBtnActive : ''}`}
                onClick={() => setFilter(tab)}
              >
                {tab}
              </button>
            ))}
          </nav>

          <form onSubmit={handleSearchSubmit} className={styles.searchForm}>
            <input
              aria-label="Search products or product code"
              placeholder="Search product or product code"
              className={styles.searchInput}
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
            />
            <button type="submit" className={styles.tabBtn}>
              Search
            </button>
          </form>
        </div>

        {query.isPending && <ProductGridSkeleton />}

        {query.isError && (
          <InlineAlert as="div" role="alert" className={styles.emptyState}>
            <p>Inventory could not be loaded.</p>
            <button
              type="button"
              className="underline text-[var(--orange)] mt-2"
              onClick={() => void query.refetch()}
            >
              Try again
            </button>
          </InlineAlert>
        )}

        {!query.isPending && !query.isError && filtered.length === 0 && (
          <div className={styles.emptyState}>
            <h3>No products match this view.</h3>
            <p>Try another filter or add your first product.</p>
            {filter !== 'All' || search ? (
              <button
                type="button"
                className={styles.tabBtn}
                onClick={() => {
                  setFilter('All');
                  setSearch('');
                  setSearchInput('');
                }}
              >
                Show all products
              </button>
            ) : null}
          </div>
        )}

        {!query.isError && (
          <div className={styles.catalogList}>
            {filtered.map((p) => (
              <article key={p.id} className={styles.catalogProduct}>
                <div className={styles.productHead}>
                  <div className={styles.productThumb}>
                    {p.image_url ? (
                      <ProductImage source={p.image_url} name={p.name} />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-[var(--muted)]">
                        <Package className="w-7 h-7" />
                      </div>
                    )}
                  </div>

                  <div className={styles.productMeta}>
                    <Link href={`/add-product?id=${p.id}`}>
                      <h3 className={styles.productTitle}>{p.name}</h3>
                    </Link>
                    <div className={styles.pillsRow}>
                      <span
                        className={`${styles.pill} ${
                          p.state === 'published'
                            ? styles.pillPublished
                            : p.state === 'draft'
                              ? styles.pillDraft
                              : styles.pillArchived
                        }`}
                      >
                        {p.state}
                      </span>
                      <span className={styles.pill}>
                        {p.negotiable ? 'Negotiable' : 'Fixed price'}
                      </span>
                      <span className={styles.pill}>
                        {p.quantity_kind === 'measured' ? 'Measured goods' : 'Counted items'}
                      </span>
                      {p.variants.length > 0 &&
                        (() => {
                          const totalAvail = p.variants.reduce((sum, v) => {
                            const val = Number(available(v.on_hand_base, v.reserved_base));
                            return sum + (Number.isFinite(val) ? val : 0);
                          }, 0);
                          return (
                            <span
                              className={`${styles.pill} ${
                                totalAvail <= 0
                                  ? styles.pillArchived
                                  : totalAvail < 5
                                    ? styles.pillDraft
                                    : styles.pillPublished
                              }`}
                            >
                              {totalAvail <= 0
                                ? 'Out of stock'
                                : `${totalAvail} ${p.base_unit} left in stock`}
                            </span>
                          );
                        })()}
                      {p.variants.length > 0 &&
                        (() => {
                          const totalAvail = p.variants.reduce((sum, v) => {
                            const val = Number(available(v.on_hand_base, v.reserved_base));
                            return sum + (Number.isFinite(val) ? val : 0);
                          }, 0);
                          return (
                            <span
                              className={`${styles.pill} ${
                                totalAvail <= 0
                                  ? styles.pillArchived
                                  : totalAvail < 5
                                    ? styles.pillDraft
                                    : styles.pillPublished
                              }`}
                            >
                              {totalAvail <= 0
                                ? 'Out of stock'
                                : `${totalAvail} ${p.base_unit} left in stock`}
                            </span>
                          );
                        })()}
                    </div>
                  </div>

                  <strong className={styles.productPrice}>{money(p.asking_price_minor)}</strong>
                </div>

                {p.variants.length > 0 && (
                  <details className={styles.variantsDetails}>
                    <summary className={styles.variantsSummary}>
                      ▶ {p.variants.length} variant{p.variants.length === 1 ? '' : 's'} · View stock
                      by product code
                    </summary>
                    <div className={styles.variantsList}>
                      {p.variants.map((v) => {
                        const avail = available(v.on_hand_base, v.reserved_base);
                        return (
                          <div key={v.id} className={styles.variantRow}>
                            <span>
                              <strong>{Object.values(v.attributes).join(' · ') || v.sku}</strong>
                              <small>Product code {v.sku}</small>
                            </span>
                            <span>
                              {v.on_hand_base} {p.base_unit} on hand
                              <br />
                              <small>
                                {v.reserved_base} reserved · {avail} available
                              </small>
                            </span>
                            <strong>{money(v.asking_price_minor || p.asking_price_minor)}</strong>
                          </div>
                        );
                      })}
                    </div>
                  </details>
                )}

                <div className={styles.catalogActions}>
                  <Link href={`/add-product?id=${p.id}`} className={styles.actionLink}>
                    Edit product
                  </Link>
                  <Link
                    href={`/selling-preferences?product_id=${p.id}`}
                    className={styles.actionLink}
                    aria-label={`Selling preferences for ${p.name}`}
                  >
                    Selling preferences
                  </Link>
                  <button
                    type="button"
                    onClick={() => openStockModal(p)}
                    className={styles.actionLink}
                  >
                    Record stock movement
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void archive(p.id, p.version, p.state)}
                    className={`${styles.actionLink} ${p.state === 'archived' ? '' : styles.actionLinkDanger}`}
                  >
                    {p.state === 'archived' ? 'Restore as draft' : 'Archive'}
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Pagination */}
      <div className="flex items-center gap-3 mt-4">
        <button
          type="button"
          disabled={page === 1 || query.isFetching}
          onClick={() => setPage((p) => p - 1)}
          className={styles.tabBtn}
        >
          Previous products
        </button>
        <span className="text-xs text-[var(--muted)]">Page {page}</span>
        <button
          type="button"
          disabled={products.length < 20 || query.isFetching}
          onClick={() => setPage((p) => p + 1)}
          className={styles.tabBtn}
        >
          Next products
        </button>
      </div>

      {/* Record Stock Movement Modal */}
      {selectedProduct && (
        <Modal
          className={styles.modalBackdrop}
          labelledBy="stock-movement-title"
          onDismiss={closeStockModal}
          padding={20}
        >
          <div className={styles.modalCard} onClick={(e) => e.stopPropagation()}>
            <div className={styles.modalHead}>
              <h2 id="stock-movement-title" className={styles.modalTitle}>
                Record stock movement
              </h2>
              <button
                type="button"
                className={styles.modalCloseBtn}
                onClick={closeStockModal}
                aria-label="Close"
                disabled={movementBusy || Boolean(pendingMovement)}
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleStockSubmit} className={styles.modalForm}>
              <p className="text-xs text-[var(--muted)] mb-2">
                Update stock on hand for <strong>{selectedProduct.name}</strong>.
              </p>

              {selectedProduct.variants.length > 1 && (
                <div className={styles.modalField}>
                  <label htmlFor="variant_select">Option / variant</label>
                  <CustomSelect
                    label="Select Variant"
                    name="variant_select"
                    value={selectedVariantId}
                    disabled={movementBusy || Boolean(pendingMovement)}
                    onChange={(value) => setSelectedVariantId(value)}
                    options={selectedProduct.variants.map((v) => ({
                      value: v.id,
                      label: `${Object.values(v.attributes).join(' · ') || v.sku} (Product code: ${v.sku})`,
                    }))}
                  />
                </div>
              )}

              <div className={styles.modalField}>
                <label htmlFor="movement_kind">Movement type</label>
                <CustomSelect
                  label="Movement Kind"
                  value={movementKind}
                  disabled={movementBusy || Boolean(pendingMovement)}
                  onChange={(value) =>
                    setMovementKind(value as 'restock' | 'external_sale' | 'damage' | 'correction')
                  }
                  options={[
                    {
                      value: 'restock',
                      label: 'Restock (goods received)',
                    },
                    {
                      value: 'external_sale',
                      label: 'External sale (sold off-platform)',
                    },
                    {
                      value: 'damage',
                      label: 'Damage / loss',
                    },
                    {
                      value: 'correction',
                      label: 'Signed correction',
                    },
                  ]}
                />
              </div>

              <div className={styles.modalField}>
                <label htmlFor="movement_qty">Quantity in {selectedProduct.base_unit}</label>
                <input
                  id="movement_qty"
                  disabled={movementBusy || Boolean(pendingMovement)}
                  type="text"
                  inputMode="decimal"
                  required
                  value={movementQty}
                  onChange={(e) => setMovementQty(e.target.value)}
                  placeholder="e.g. 1"
                />
                <small>Use exact decimals. Counted stock must use whole items.</small>
              </div>

              <div className={styles.modalField}>
                <label htmlFor="movement_reason">Reason</label>
                <input
                  id="movement_reason"
                  disabled={movementBusy || Boolean(pendingMovement)}
                  required
                  maxLength={500}
                  value={movementReason}
                  onChange={(e) => setMovementReason(e.target.value)}
                  placeholder="e.g. New shipment arrived"
                />
              </div>

              {movementError && (
                <InlineAlert as="p" className="text-xs text-red-500 font-semibold" role="alert">
                  {movementError}
                </InlineAlert>
              )}

              <div className={styles.modalActions}>
                <button
                  type="button"
                  className={styles.tabBtn}
                  onClick={closeStockModal}
                  disabled={movementBusy || Boolean(pendingMovement)}
                >
                  Cancel
                </button>
                <button type="submit" className={styles.addBtn} disabled={movementBusy}>
                  {movementBusy
                    ? 'Recording…'
                    : pendingMovement
                      ? 'Retry same movement'
                      : 'Record movement'}
                </button>
              </div>
            </form>
          </div>
        </Modal>
      )}
    </div>
  );
}
