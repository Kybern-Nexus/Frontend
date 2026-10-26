'use client';
import { useQuery } from '@tanstack/react-query';
import api from '@/config/axiosConfig';
import { AddToCart } from '@/components/commerce/cart';
import Product from '@/components/homepage/product';
import { publicImagePath } from '@/components/media/product-image';
import { PublicProduct, usePublicCatalog } from '@/hooks/usePublicCatalog';

function CatalogCard({ product }: { product: PublicProduct }) {
  const variant = product.variants.find(
    (item) => item.available && item.units.some((u) => u.available !== false)
  );
  const unit = variant?.units.find((u) => u.available !== false);
  const quantity = unit?.minimum_order_quantity ?? unit?.minimum_quantity;
  const quote = useQuery({
    queryKey: ['feed-quote', product.id, variant?.id, unit?.id, quantity],
    enabled: Boolean(variant && unit),
    queryFn: async ({ signal }) =>
      (
        await api.get<{ total_minor: number }>(`/api/v1/catalog/products/${product.id}/quote`, {
          signal,
          params: { variant_id: variant?.id, unit_id: unit?.id, quantity: quantity },
        })
      ).data,
    retry: false,
  });
  const currentQuote = !quote.isFetching && !quote.isError ? quote.data : undefined;
  const image = product.image_url ? publicImagePath(product.image_url) : null;
  return (
    <div>
      <Product
        id={product.id}
        productId={product.id}
        variantId={variant?.id}
        unitId={unit?.id}
        quantity={quantity}
        unitName={unit?.name}
        storeId={product.store.id}
        storeName={product.store.name}
        navClass={`catalog-${product.id}`}
        images={image ? [image] : []}
        title={product.name}
        description={product.description}
        price={
          currentQuote
            ? (currentQuote.total_minor / 100).toLocaleString('en-NG', { minimumFractionDigits: 2 })
            : '—'
        }
        negotiable={product.negotiable && Boolean(currentQuote)}
      />
      {variant && unit && currentQuote && (
        <div className="max-w-[651px] mx-auto p-4">
          <AddToCart
            selection={{
              product_id: product.id,
              variant_id: variant.id,
              unit_id: unit.id,
              quantity: quantity!,
            }}
          />
        </div>
      )}
    </div>
  );
}

export default function LiveCatalogFeed() {
  const products = usePublicCatalog();
  return (
    <section className="w-full" aria-label="Products from stores">
      <h2 className="max-w-[651px] mx-auto mt-6 text-xl font-semibold">Products from stores</h2>
      {products.isPending && (
        <p role="status" className="p-4 text-center">
          Loading products…
        </p>
      )}
      {products.isError && (
        <p role="status" className="p-4 text-center">
          Products could not be loaded.{' '}
          <button onClick={() => void products.refetch()} className="underline">
            Try again
          </button>
        </p>
      )}
      {products.data?.length === 0 && (
        <p className="p-4 text-center">No products are available yet.</p>
      )}
      {products.data?.map((product) => (
        <CatalogCard key={product.id} product={product} />
      ))}
    </section>
  );
}
