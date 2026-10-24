'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { toast } from 'react-toastify';
import api from '@/config/axiosConfig';
import styles from './InventoryManagement.module.css';

interface ProductVariant {
  id: string;
  sku: string;
  name: string;
  price: number;
  stock: number;
  reserved?: number;
}

interface ProductItem {
  id: string;
  name: string;
  category: string;
  description?: string;
  image_url?: string | null;
  images?: string[];
  unit?: string;
  base_unit?: string;
  quantity_kind?: string;
  price?: number;
  asking_price_minor?: number;
  negotiable?: boolean;
  state?: 'published' | 'draft' | 'archived';
  status?: 'published' | 'draft' | 'archived';
  variants?: ProductVariant[];
  variantDetails?: ProductVariant[];
}

interface StockHistoryEntry {
  id: string;
  product: string;
  variant: string;
  delta: number;
  unit: string;
  reason: string;
  at: number;
}

const DEFAULT_SAMPLE_PRODUCTS: ProductItem[] = [
  {
    id: 'sample-1',
    name: 'Fresh Red Peppers (Rodo)',
    category: 'Fresh produce',
    image_url: '/assets/product-placeholder.svg',
    unit: 'kg',
    base_unit: 'kg',
    quantity_kind: 'measure',
    asking_price_minor: 250000,
    negotiable: true,
    status: 'published',
    variants: [
      { id: 'v-1', sku: 'RODO-1', name: 'Standard Grade', price: 2500, stock: 45, reserved: 2 },
      { id: 'v-2', sku: 'RODO-2', name: 'Premium Jumbo', price: 3200, stock: 12, reserved: 0 },
    ],
  },
  {
    id: 'sample-2',
    name: 'Breeze 360 Standing Fan',
    category: 'Household goods',
    image_url: '/assets/fan.jpg',
    unit: 'item',
    base_unit: 'item',
    quantity_kind: 'count',
    asking_price_minor: 4800000,
    negotiable: true,
    status: 'published',
    variants: [
      { id: 'v-3', sku: 'FAN-1', name: 'Standard 16 Inch', price: 48000, stock: 3, reserved: 0 },
    ],
  },
  {
    id: 'sample-3',
    name: 'Duravolt Solar Inverter System',
    category: 'Household goods',
    image_url: '/assets/duravolt.jpg',
    unit: 'item',
    base_unit: 'item',
    quantity_kind: 'count',
    asking_price_minor: 15000000,
    negotiable: false,
    status: 'draft',
    variants: [
      { id: 'v-4', sku: 'DURA-1', name: '1KVA / 12V', price: 150000, stock: 18, reserved: 0 },
      { id: 'v-5', sku: 'DURA-2', name: '2KVA / 24V', price: 220000, stock: 4, reserved: 1 },
    ],
  },
];

export default function InventoryManagement() {
  const [products, setProducts] = useState<ProductItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'All' | 'Published' | 'Draft' | 'Archived' | 'Low stock'>(
    'All'
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [stockHistory, setStockHistory] = useState<StockHistoryEntry[]>([]);

  // Modal State
  const [movementModalProduct, setMovementModalProduct] = useState<ProductItem | null>(null);
  const [selectedVariantIdx, setSelectedVariantIdx] = useState(0);
  const [movementType, setMovementType] = useState<
    'restock' | 'external_sale' | 'damage' | 'correction'
  >('restock');
  const [movementQty, setMovementQty] = useState('10');
  const [movementReason, setMovementReason] = useState('New delivery received');
  const [modalSubmitting, setModalSubmitting] = useState(false);

  // Load products from API and local storage
  const loadInventory = async () => {
    setLoading(true);
    let loadedProducts: ProductItem[] = [];

    // Try backend API
    try {
      const res = await api.get('/api/v1/catalog/merchant/products', {
        params: { page: 1, size: 50 },
      });
      if (res.data?.items && Array.isArray(res.data.items)) {
        loadedProducts = res.data.items.map((p: any) => ({
          ...p,
          status: p.state || p.status || 'published',
          unit: p.base_unit || p.unit || 'item',
          variants: (p.variants || []).map((v: any) => ({
            id: v.id,
            sku: v.sku,
            name: v.attributes?.option || v.name || 'Standard',
            price: v.asking_price_minor ? v.asking_price_minor / 100 : v.price || 0,
            stock: Number(v.on_hand_base ?? v.stock ?? 0),
            reserved: Number(v.reserved_base ?? v.reserved ?? 0),
          })),
        }));
      }
    } catch {
      // Backend catalog error or unauth - fall back to local
    }

    // Merge with local storage
    try {
      const local = localStorage.getItem('mp_merchant_products');
      if (local) {
        const parsed = JSON.parse(local);
        if (Array.isArray(parsed) && parsed.length > 0) {
          const merged = [...parsed];
          loadedProducts.forEach((lp) => {
            if (!merged.some((m) => String(m.id) === String(lp.id))) {
              merged.push(lp);
            }
          });
          loadedProducts = merged;
        }
      }
    } catch {
      // Ignore
    }

    if (loadedProducts.length === 0) {
      loadedProducts = DEFAULT_SAMPLE_PRODUCTS;
      try {
        localStorage.setItem('mp_merchant_products', JSON.stringify(DEFAULT_SAMPLE_PRODUCTS));
      } catch {
        // Ignore
      }
    }

    setProducts(loadedProducts);

    // Load stock history
    try {
      const savedHist = localStorage.getItem('mp_stock_history');
      if (savedHist) {
        setStockHistory(JSON.parse(savedHist));
      } else {
        const initialHist: StockHistoryEntry[] = [
          {
            id: 'sh-1',
            product: 'Fresh Red Peppers (Rodo)',
            variant: 'RODO-1',
            delta: 50,
            unit: 'kg',
            reason: 'restock: Farm harvest received',
            at: Date.now() - 3600000 * 4,
          },
          {
            id: 'sh-2',
            product: 'Fresh Red Peppers (Rodo)',
            variant: 'RODO-1',
            delta: -5,
            unit: 'kg',
            reason: 'external_sale: Physical stall walk-in',
            at: Date.now() - 3600000 * 2,
          },
        ];
        setStockHistory(initialHist);
        localStorage.setItem('mp_stock_history', JSON.stringify(initialHist));
      }
    } catch {
      // Ignore
    }

    setLoading(false);
  };

  useEffect(() => {
    loadInventory();
  }, []);

  // Helper for product variants
  const getVariants = (p: ProductItem): ProductVariant[] => {
    if (p.variants && p.variants.length > 0) return p.variants;
    if (p.variantDetails && p.variantDetails.length > 0) return p.variantDetails;
    const price = p.asking_price_minor ? p.asking_price_minor / 100 : p.price || 0;
    return [{ id: 'v-def', sku: `${p.id}-1`, name: 'Standard', price, stock: 10 }];
  };

  // Metrics
  const totalProducts = products.length;
  const publishedCount = products.filter(
    (p) => (p.status || p.state || 'published') === 'published'
  ).length;
  const draftsCount = products.filter((p) => (p.status || p.state) === 'draft').length;
  const lowStockCount = products.flatMap(getVariants).filter((v) => v.stock < 5).length;

  // Filtering
  const filteredProducts = products.filter((p) => {
    const status = p.status || p.state || 'published';
    const variants = getVariants(p);

    if (filter === 'Published' && status !== 'published') return false;
    if (filter === 'Draft' && status !== 'draft') return false;
    if (filter === 'Archived' && status !== 'archived') return false;
    if (filter === 'Low stock' && !variants.some((v) => v.stock < 5)) return false;

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchName = p.name.toLowerCase().includes(q);
      const matchSku = variants.some((v) => v.sku.toLowerCase().includes(q));
      if (!matchName && !matchSku) return false;
    }

    return true;
  });

  // Archive / Unarchive
  const handleToggleArchive = (id: string, currentStatus: string) => {
    const newStatus: 'published' | 'archived' =
      currentStatus === 'archived' ? 'published' : 'archived';
    const updated: ProductItem[] = products.map((p) =>
      String(p.id) === String(id) ? { ...p, status: newStatus, state: newStatus } : p
    );
    setProducts(updated);
    try {
      localStorage.setItem('mp_merchant_products', JSON.stringify(updated));
    } catch {
      // Ignore
    }
    toast.info(
      newStatus === 'archived' ? 'Product archived from storefront.' : 'Product republished.'
    );
  };

  // Stock Movement Submit
  const handleRecordMovement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!movementModalProduct) return;

    const variants = getVariants(movementModalProduct);
    const targetVariant = variants[selectedVariantIdx];
    if (!targetVariant) return;

    const qty = parseFloat(movementQty);
    if (isNaN(qty) || (movementType !== 'correction' && qty <= 0)) {
      toast.error('Please enter a valid positive quantity.');
      return;
    }

    const delta = ['external_sale', 'damage'].includes(movementType) ? -qty : qty;
    const newStock = Math.max(0, Math.round((targetVariant.stock + delta) * 1e6) / 1e6);

    setModalSubmitting(true);

    // Call backend API if possible
    try {
      await api.post(`/api/v1/catalog/merchant/variants/${targetVariant.id}/movements`, {
        command_id:
          typeof crypto !== 'undefined' && crypto.randomUUID
            ? crypto.randomUUID()
            : `cmd-${Date.now()}`,
        unit_id: targetVariant.id,
        kind: movementType,
        quantity: String(qty),
        reason: movementReason.trim(),
      });
    } catch {
      // Offline fallback
    }

    // Update in-memory and local storage
    const updatedVariants = variants.map((v, i) =>
      i === selectedVariantIdx ? { ...v, stock: newStock } : v
    );

    const updatedProducts = products.map((p) =>
      String(p.id) === String(movementModalProduct.id) ? { ...p, variants: updatedVariants } : p
    );

    setProducts(updatedProducts);
    try {
      localStorage.setItem('mp_merchant_products', JSON.stringify(updatedProducts));
    } catch {
      // Ignore
    }

    // Add to history
    const newHistoryEntry: StockHistoryEntry = {
      id: `sh-${Date.now()}`,
      product: movementModalProduct.name,
      variant: targetVariant.sku,
      delta,
      unit: movementModalProduct.base_unit || movementModalProduct.unit || 'unit',
      reason: `${movementType}: ${movementReason.trim()}`,
      at: Date.now(),
    };

    const nextHistory = [newHistoryEntry, ...stockHistory];
    setStockHistory(nextHistory);
    try {
      localStorage.setItem('mp_stock_history', JSON.stringify(nextHistory));
    } catch {
      // Ignore
    }

    toast.success('Stock movement recorded successfully!');
    setModalSubmitting(false);
    setMovementModalProduct(null);
  };

  return (
    <div className={styles.container}>
      {/* Top Header */}
      <div className={styles.pageTop}>
        <div>
          <span className={styles.eyebrow}>YOUR SHELVES, ONLINE</span>
          <h1 className={styles.pageTitle}>Products & inventory</h1>
          <p className={styles.subheading}>
            Keep every product, option and stock movement in view.
          </p>
        </div>
        <Link href="/add-product" className={styles.addBtn}>
          <span>+</span> Add product
        </Link>
      </div>

      {/* Summary Metrics */}
      <div className={styles.inventorySummary}>
        <div className={styles.summaryCard}>
          <span className={styles.summaryLabel}>Products</span>
          <strong className={styles.summaryValue}>{totalProducts}</strong>
        </div>
        <div className={styles.summaryCard}>
          <span className={styles.summaryLabel}>Published</span>
          <strong className={styles.summaryValue}>{publishedCount}</strong>
        </div>
        <div className={styles.summaryCard}>
          <span className={styles.summaryLabel}>Drafts</span>
          <strong className={styles.summaryValue}>{draftsCount}</strong>
        </div>
        <div className={styles.summaryCard}>
          <span className={styles.summaryLabel}>Low-stock variants</span>
          <strong className={styles.summaryValue}>{lowStockCount}</strong>
        </div>
      </div>

      {/* Main Section */}
      <section className={styles.cardSection}>
        {/* Tools Bar */}
        <div className={styles.inventoryTools}>
          <nav className={styles.inventoryTabs} aria-label="Inventory filters">
            {(['All', 'Published', 'Draft', 'Archived', 'Low stock'] as const).map((tab) => (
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

          <form className={styles.searchForm} onSubmit={(e) => e.preventDefault()}>
            <input
              type="text"
              className={styles.searchInput}
              placeholder="Search product or SKU…"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              aria-label="Search products"
            />
          </form>
        </div>

        {/* Product List */}
        {loading ? (
          <div className={styles.emptyState}>
            <p>Loading your products…</p>
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className={styles.emptyState}>
            <h3>No products match this view.</h3>
            <p>Try another filter or add your first product.</p>
            <button
              type="button"
              className={styles.addBtn}
              onClick={() => {
                setFilter('All');
                setSearchQuery('');
              }}
            >
              Show all products
            </button>
          </div>
        ) : (
          <div className={styles.catalogList}>
            {filteredProducts.map((p) => {
              const variants = getVariants(p);
              const primaryVariant = variants[0] || { price: 0, stock: 0 };
              const currentStatus = p.status || p.state || 'published';
              const imgUrl = p.images?.[0] || p.image_url || '/assets/apple.png';
              const unit = p.base_unit || p.unit || 'item';

              return (
                <article key={p.id} className={styles.catalogProduct}>
                  <div className={styles.productHead}>
                    <img src={imgUrl} alt={p.name} className={styles.productThumb} />
                    <div className={styles.productMeta}>
                      <h3 className={styles.productTitle}>{p.name}</h3>
                      <div className={styles.pillsRow}>
                        <span
                          className={`${styles.pill} ${
                            currentStatus === 'published'
                              ? styles.pillPublished
                              : currentStatus === 'draft'
                                ? styles.pillDraft
                                : styles.pillArchived
                          }`}
                        >
                          {currentStatus}
                        </span>
                        <span className={styles.pill}>
                          {p.negotiable ? 'Negotiable' : 'Fixed price'}
                        </span>
                        <span className={styles.pill}>
                          {p.quantity_kind === 'measure' ? 'Measured goods' : 'Counted items'}
                        </span>
                      </div>
                    </div>
                    <div className={styles.productPrice}>
                      ₦{Number(primaryVariant.price).toLocaleString()}
                      <span style={{ fontSize: 11, fontWeight: 400, opacity: 0.7 }}> / {unit}</span>
                    </div>
                  </div>

                  {/* Expandable Variant Details */}
                  <details className={styles.variantsDetails}>
                    <summary className={styles.variantsSummary}>
                      {variants.length} variant{variants.length === 1 ? '' : 's'} · View stock by
                      SKU
                    </summary>
                    <div className={styles.variantsList}>
                      {variants.map((v) => {
                        const reserved = v.reserved || 0;
                        const available = Math.max(0, v.stock - reserved);
                        return (
                          <div key={v.id || v.sku} className={styles.variantRow}>
                            <div>
                              <strong>{v.name}</strong>
                              <small>SKU: {v.sku}</small>
                            </div>
                            <div>
                              <span>
                                {v.stock} {unit} on hand
                              </span>
                              <small>
                                {reserved} reserved · {available} available
                              </small>
                            </div>
                            <strong>₦{Number(v.price).toLocaleString()}</strong>
                          </div>
                        );
                      })}
                    </div>
                  </details>

                  {/* Actions */}
                  <div className={styles.catalogActions}>
                    <Link href={`/add-product?id=${p.id}`} className={styles.actionLink}>
                      Edit product
                    </Link>
                    <button
                      type="button"
                      className={styles.actionLink}
                      onClick={() => {
                        setMovementModalProduct(p);
                        setSelectedVariantIdx(0);
                        setMovementQty('10');
                        setMovementReason('Weekly restock');
                      }}
                    >
                      Record stock movement
                    </button>
                    <button
                      type="button"
                      className={`${styles.actionLink} ${
                        currentStatus === 'archived' ? '' : styles.actionLinkDanger
                      }`}
                      onClick={() => handleToggleArchive(p.id, currentStatus)}
                    >
                      {currentStatus === 'archived' ? 'Republish' : 'Archive'}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Stock Movement History Section */}
      <section className={styles.cardSection}>
        <div className={styles.historySection}>
          <h2 className={styles.sectionHeading}>Stock movement history</h2>
          <p className={styles.sectionCaption}>
            External sales update stock without creating a MartsPlaza payment or commission.
          </p>

          <div className={styles.historyList}>
            {stockHistory.length === 0 ? (
              <p className={styles.sectionCaption}>
                Your restocks, external sales, damage and corrections will appear here.
              </p>
            ) : (
              stockHistory.map((h) => (
                <div key={h.id} className={styles.historyRow}>
                  <div className={styles.historyIcon}>📦</div>
                  <div className={styles.historyInfo}>
                    <strong>
                      {h.product} · {h.delta > 0 ? `+${h.delta}` : h.delta} {h.unit}
                    </strong>
                    <p>
                      SKU {h.variant} · {h.reason} · {new Date(h.at).toLocaleDateString()}{' '}
                      {new Date(h.at).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </section>

      {/* Stock Movement Modal */}
      {movementModalProduct && (
        <div className={styles.modalBackdrop} onClick={() => setMovementModalProduct(null)}>
          <div className={styles.modalCard} onClick={(e) => e.stopPropagation()}>
            <div className={styles.modalHead}>
              <h3 className={styles.modalTitle}>Record a stock movement</h3>
              <button
                type="button"
                className={styles.modalCloseBtn}
                onClick={() => setMovementModalProduct(null)}
              >
                ×
              </button>
            </div>

            <form onSubmit={handleRecordMovement} className={styles.modalForm}>
              <p style={{ fontSize: 13, margin: '0 0 10px', color: 'var(--muted)' }}>
                {movementModalProduct.name} · Stock movements are recorded against a specific
                variant.
              </p>

              <div className={styles.modalField}>
                <label>Variant / SKU</label>
                <select
                  value={selectedVariantIdx}
                  onChange={(e) => setSelectedVariantIdx(Number(e.target.value))}
                >
                  {getVariants(movementModalProduct).map((v, i) => (
                    <option key={v.id || i} value={i}>
                      {v.sku} · {v.name} · ({v.stock} on hand)
                    </option>
                  ))}
                </select>
              </div>

              <div className={styles.modalField}>
                <label>Movement type</label>
                <select
                  value={movementType}
                  onChange={(e) => setMovementType(e.target.value as any)}
                >
                  <option value="restock">Restock (+)</option>
                  <option value="external_sale">External sale (-)</option>
                  <option value="damage">Damage / loss (-)</option>
                  <option value="correction">Signed correction (+/-)</option>
                </select>
              </div>

              <div className={styles.modalField}>
                <label>
                  Quantity in{' '}
                  {movementModalProduct.base_unit || movementModalProduct.unit || 'units'}
                </label>
                <input
                  type="number"
                  step="0.000001"
                  value={movementQty}
                  onChange={(e) => setMovementQty(e.target.value)}
                  required
                />
                <small>Use exact decimals up to six places.</small>
              </div>

              <div className={styles.modalField}>
                <label>Reason *</label>
                <input
                  type="text"
                  maxLength={500}
                  placeholder="e.g. Weekly shipment or In-store walk-in"
                  value={movementReason}
                  onChange={(e) => setMovementReason(e.target.value)}
                  required
                />
              </div>

              <div className={styles.modalActions}>
                <button
                  type="button"
                  className={styles.tabBtn}
                  onClick={() => setMovementModalProduct(null)}
                >
                  Cancel
                </button>
                <button type="submit" className={styles.addBtn} disabled={modalSubmitting}>
                  {modalSubmitting ? 'Recording…' : 'Record movement'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
