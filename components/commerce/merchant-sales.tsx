'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, Search, ShoppingBag, Package } from 'lucide-react';
import api from '@/config/axiosConfig';
import { useAuth } from '@/hooks/useAuth';
import { money } from '@/lib/fulfilment';
import { available } from '@/lib/merchant-catalog';
import type { Product } from '@/components/products/ProductControls';
import { InlineAlert } from '@/components/ui/inline-alert';
import { PageLoadingSkeleton } from '@/components/ui/loading-skeletons';
import dash from '@/components/seller/MerchantDashboard.module.css';

type MerchantOrderRow = {
  id: string;
  reference: string;
  buyer_name: string;
  created_at?: string;
  known_total_minor: number;
  items: {
    product_name: string;
    variant_name: string;
    quantity: string;
    unit_name: string;
    total_minor: number;
  }[];
  fulfilment: {
    method: 'pickup' | 'delivery';
    address?: {
      city?: string;
      state?: string;
    } | null;
  };
  tracking: {
    state: string;
    handover_verified?: boolean;
  };
  completion?: {
    complete?: boolean;
    all_items_refunded?: boolean;
  } | null;
};

function orderStatusLabel(row: MerchantOrderRow): string {
  if (row.completion?.complete) {
    return row.completion.all_items_refunded ? 'Refunded' : 'Completed';
  }
  if (row.tracking.handover_verified) return 'Delivered / Handed over';
  if (row.tracking.state === 'dispatched') return 'Dispatched';
  if (row.tracking.state === 'packed') return 'Packed';
  return 'Preparing';
}

export default function MerchantSales() {
  const { user, isInitializing } = useAuth();
  const enabled = !isInitializing && user?.role === 'MERCHANT';
  const [tab, setTab] = useState<'purchases' | 'products'>('purchases');
  const [search, setSearch] = useState('');
  const [methodFilter, setMethodFilter] = useState<'all' | 'delivery' | 'pickup'>('all');

  const ordersQuery = useQuery({
    queryKey: ['merchant-sales-orders', user?.id],
    enabled,
    queryFn: async () => {
      const first = (
        await api.get<{ items: MerchantOrderRow[]; total: number; page_size: number }>(
          '/api/v1/commerce/fulfilments/merchant',
          { params: { page: 1, state: 'all' } }
        )
      ).data;
      const items = [...first.items];
      const pageSize = first.page_size || 20;
      const totalPages = Math.min(5, Math.ceil((first.total || items.length) / pageSize));
      for (let p = 2; p <= totalPages; p += 1) {
        const next = (
          await api.get<{ items: MerchantOrderRow[] }>('/api/v1/commerce/fulfilments/merchant', {
            params: { page: p, state: 'all' },
          })
        ).data;
        items.push(...next.items);
      }
      return items;
    },
    staleTime: 30_000,
  });

  const productsQuery = useQuery({
    queryKey: ['merchant-sales-products', user?.id],
    enabled,
    queryFn: async () => {
      const first = (
        await api.get<{ items: Product[]; total?: number }>('/api/v1/catalog/merchant/products', {
          params: { page: 1, size: 50 },
        })
      ).data;
      return first.items;
    },
    staleTime: 30_000,
  });

  const purchaseLines = useMemo(() => {
    const orders = ordersQuery.data ?? [];
    const q = search.trim().toLowerCase();
    return orders
      .filter((order) => methodFilter === 'all' || order.fulfilment.method === methodFilter)
      .flatMap((order) =>
        order.items.map((item, idx) => ({
          key: `${order.id}:${idx}`,
          orderId: order.id,
          orderRef: order.reference || order.id,
          buyerName: order.buyer_name || 'Buyer',
          method: order.fulfilment.method,
          location:
            order.fulfilment.method === 'pickup'
              ? 'Store pickup'
              : [order.fulfilment.address?.city, order.fulfilment.address?.state]
                  .filter(Boolean)
                  .join(', ') || 'Delivery',
          createdAt: order.created_at,
          status: orderStatusLabel(order),
          productName: item.product_name,
          variantName: item.variant_name,
          quantity: item.quantity,
          unitName: item.unit_name,
          totalMinor: item.total_minor,
        }))
      )
      .filter(
        (line) =>
          !q ||
          line.productName.toLowerCase().includes(q) ||
          line.variantName.toLowerCase().includes(q) ||
          line.buyerName.toLowerCase().includes(q) ||
          line.orderRef.toLowerCase().includes(q)
      );
  }, [ordersQuery.data, search, methodFilter]);

  const productSummaries = useMemo(() => {
    const orders = ordersQuery.data ?? [];
    const products = productsQuery.data ?? [];
    const soldByProduct = new Map<string, { qty: number; revenueMinor: number; orders: number }>();

    for (const order of orders) {
      if (order.completion?.all_items_refunded) continue;
      for (const item of order.items) {
        const key = item.product_name.trim().toLowerCase();
        const prev = soldByProduct.get(key) ?? { qty: 0, revenueMinor: 0, orders: 0 };
        const q = Number(item.quantity);
        soldByProduct.set(key, {
          qty: prev.qty + (Number.isFinite(q) ? q : 0),
          revenueMinor: prev.revenueMinor + (item.total_minor || 0),
          orders: prev.orders + 1,
        });
      }
    }

    const q = search.trim().toLowerCase();
    return products
      .map((product) => {
        const stockTotal = product.variants.reduce((sum, v) => {
          const val = Number(available(v.on_hand_base, v.reserved_base));
          return sum + (Number.isFinite(val) ? val : 0);
        }, 0);
        const sold = soldByProduct.get(product.name.trim().toLowerCase()) ?? {
          qty: 0,
          revenueMinor: 0,
          orders: 0,
        };
        return {
          id: product.id,
          name: product.name,
          baseUnit: product.base_unit,
          state: product.state,
          variantCount: product.variants.length,
          stockLeft: stockTotal,
          soldQty: sold.qty,
          revenueMinor: sold.revenueMinor,
          orderCount: sold.orders,
        };
      })
      .filter((p) => !q || p.name.toLowerCase().includes(q));
  }, [ordersQuery.data, productsQuery.data, search]);

  if (isInitializing) {
    return <PageLoadingSkeleton variant="workspace" label="Checking session…" />;
  }
  if (!enabled) {
    return (
      <div className={dash.container}>
        <p className="text-sm text-[var(--muted)]">
          Sign in to a merchant account to view store sales.
        </p>
      </div>
    );
  }

  return (
    <div className={`${dash.container} space-y-6`}>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <Link
            href="/seller"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--orange)] hover:underline mb-2"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            Merchant overview
          </Link>
          <h1 className={dash.pageTitle}>Sales &amp; buyers</h1>
          <p className="text-xs text-[var(--muted)] mt-1">
            See every item bought, who bought it, and how many units are left in stock.
          </p>
        </div>

        <div className="inline-flex rounded-xl border border-[var(--line)] bg-[var(--surface)] p-1 gap-1">
          <button
            type="button"
            onClick={() => setTab('purchases')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
              tab === 'purchases'
                ? 'bg-[var(--peach)] text-[var(--orange)]'
                : 'text-[var(--muted)] hover:text-[var(--ink)]'
            }`}
          >
            <ShoppingBag className="w-3.5 h-3.5" aria-hidden="true" />
            Purchases
          </button>
          <button
            type="button"
            onClick={() => setTab('products')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
              tab === 'products'
                ? 'bg-[var(--peach)] text-[var(--orange)]'
                : 'text-[var(--muted)] hover:text-[var(--ink)]'
            }`}
          >
            <Package className="w-3.5 h-3.5" aria-hidden="true" />
            By product &amp; stock
          </button>
        </div>
      </div>

      {/* Search & Filters */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search
            className="w-4 h-4 text-[var(--muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={
              tab === 'purchases'
                ? 'Search product, buyer, or order reference…'
                : 'Search product name…'
            }
            aria-label="Filter sales"
            className="w-full rounded-xl border border-[var(--line)] bg-[var(--surface)] pl-9 pr-4 py-2 text-xs text-[var(--ink)] placeholder:text-[var(--muted)] focus:outline-none focus:border-[var(--orange)]"
          />
        </div>
        {tab === 'purchases' && (
          <div className="inline-flex rounded-xl border border-[var(--line)] bg-[var(--surface)] p-1 gap-1">
            {(['all', 'delivery', 'pickup'] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setMethodFilter(m)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize cursor-pointer transition-colors ${
                  methodFilter === m
                    ? 'bg-[var(--peach)] text-[var(--orange)]'
                    : 'text-[var(--muted)] hover:text-[var(--ink)]'
                }`}
              >
                {m}
              </button>
            ))}
          </div>
        )}
      </div>

      {(ordersQuery.isError || productsQuery.isError) && (
        <InlineAlert as="div" role="alert">
          Could not load sales details.{' '}
          <button
            type="button"
            className="underline font-semibold"
            onClick={() => {
              void ordersQuery.refetch();
              void productsQuery.refetch();
            }}
          >
            Try again
          </button>
        </InlineAlert>
      )}

      {ordersQuery.isPending || productsQuery.isPending ? (
        <PageLoadingSkeleton variant="workspace" label="Loading sales…" />
      ) : tab === 'purchases' ? (
        <section className={`${dash.card} overflow-hidden`} aria-label="Purchases list">
          {purchaseLines.length === 0 ? (
            <p className="text-xs text-[var(--muted)] py-6 text-center">
              No matching purchases found.
            </p>
          ) : (
            <div className="overflow-x-auto -mx-2 px-2">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-[var(--line)] text-[11px] font-bold uppercase tracking-wider text-[var(--muted)]">
                    <th className="py-2.5 pr-4">Product</th>
                    <th className="py-2.5 px-3">Qty</th>
                    <th className="py-2.5 px-3">Buyer</th>
                    <th className="py-2.5 px-3">Date</th>
                    <th className="py-2.5 px-3 text-right">Amount</th>
                    <th className="py-2.5 px-3">Status</th>
                    <th className="py-2.5 pl-3 text-right">Order</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--line)]">
                  {purchaseLines.map((line) => (
                    <tr key={line.key} className="hover:bg-[var(--paper)]/50 transition-colors">
                      <td className="py-3.5 pr-4">
                        <div className="font-bold text-sm text-[var(--ink)]">
                          {line.productName}
                        </div>
                        <div className="text-[11px] text-[var(--muted)]">{line.variantName}</div>
                      </td>
                      <td className="py-3.5 px-3 whitespace-nowrap text-[var(--ink)]">
                        {line.quantity} {line.unitName}
                      </td>
                      <td className="py-3.5 px-3">
                        <div className="font-semibold text-[var(--ink)]">{line.buyerName}</div>
                        <div className="text-[11px] text-[var(--muted)]">{line.location}</div>
                      </td>
                      <td className="py-3.5 px-3 whitespace-nowrap text-[var(--muted)]">
                        {line.createdAt ? new Date(line.createdAt).toLocaleDateString() : '—'}
                      </td>
                      <td className="py-3.5 px-3 whitespace-nowrap text-right font-bold text-sm text-[var(--ink)]">
                        {money(line.totalMinor)}
                      </td>
                      <td className="py-3.5 px-3 whitespace-nowrap">
                        <span className="inline-flex px-2.5 py-1 rounded-full bg-[var(--peach)] text-[var(--orange)] font-semibold text-[11px]">
                          {line.status}
                        </span>
                      </td>
                      <td className="py-3.5 pl-3 whitespace-nowrap text-right">
                        <Link
                          href={`/seller/orders/${encodeURIComponent(line.orderRef)}`}
                          className="font-semibold text-[var(--orange)] hover:underline"
                        >
                          {line.orderRef} →
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      ) : (
        <section className={`${dash.card} overflow-hidden`} aria-label="Product sales and stock">
          {productSummaries.length === 0 ? (
            <p className="text-xs text-[var(--muted)] py-6 text-center">
              No matching products found.
            </p>
          ) : (
            <div className="overflow-x-auto -mx-2 px-2">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-[var(--line)] text-[11px] font-bold uppercase tracking-wider text-[var(--muted)]">
                    <th className="py-2.5 pr-4">Product</th>
                    <th className="py-2.5 px-3">Sold</th>
                    <th className="py-2.5 px-3">Orders</th>
                    <th className="py-2.5 px-3 text-right">Total sales</th>
                    <th className="py-2.5 px-3">Left in stock</th>
                    <th className="py-2.5 pl-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--line)]">
                  {productSummaries.map((p) => (
                    <tr key={p.id} className="hover:bg-[var(--paper)]/50 transition-colors">
                      <td className="py-3.5 pr-4 font-bold text-sm text-[var(--ink)]">{p.name}</td>
                      <td className="py-3.5 px-3 whitespace-nowrap text-[var(--ink)]">
                        {p.soldQty} {p.baseUnit}
                      </td>
                      <td className="py-3.5 px-3 whitespace-nowrap text-[var(--muted)]">
                        {p.orderCount}
                      </td>
                      <td className="py-3.5 px-3 whitespace-nowrap text-right font-bold text-sm text-[var(--ink)]">
                        {money(p.revenueMinor)}
                      </td>
                      <td className="py-3.5 px-3 whitespace-nowrap">
                        <span
                          className={`inline-flex px-2.5 py-1 rounded-full font-semibold text-[11px] ${
                            p.stockLeft <= 0
                              ? 'bg-rose-500/10 text-rose-600'
                              : p.stockLeft < 5
                                ? 'bg-amber-500/15 text-amber-700'
                                : 'bg-emerald-500/10 text-emerald-700'
                          }`}
                        >
                          {p.stockLeft <= 0 ? 'Out of stock' : `${p.stockLeft} ${p.baseUnit} left`}
                        </span>
                      </td>
                      <td className="py-3.5 pl-3 whitespace-nowrap text-right">
                        <Link
                          href="/inventory"
                          className="font-semibold text-[var(--orange)] hover:underline"
                        >
                          Manage stock →
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
