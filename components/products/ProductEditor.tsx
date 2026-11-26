'use client';

import { InlineAlert } from '@/components/ui/inline-alert';
import { Select } from '@/components/ui/select';

import React, { useState, useRef, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { notify } from '@/lib/feedback';
import api from '@/config/axiosConfig';
import styles from './ProductEditor.module.css';
import Image from 'next/image';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { isAxiosError } from 'axios';
import { parseFee, money } from '@/lib/fulfilment';
import { units, merchantProduct } from '@/lib/merchant-catalog';
import { publicImagePath } from '@/components/media/product-image';
import { MAX_PRODUCT_PHOTOS } from '@/lib/product-media';
import type { Product } from '@/components/products/ProductControls';

export const CATEGORY_TAXONOMY: Record<string, string[]> = {
  'Fashion & Apparel': [
    "Men's Clothing",
    "Women's Clothing",
    'Traditional & Native Wear',
    'Shoes & Footwear',
    'Bags & Luggage',
    'Jewelry & Accessories',
    'Watches',
  ],
  'Electronics & Gadgets': [
    'Phones & Tablets',
    'Computers & Laptops',
    'Audio & Headphones',
    'Television & Video',
    'Cameras & Optics',
    'Accessories & Cables',
  ],
  'Beauty & Personal Care': [
    'Skincare',
    'Haircare & Wigs',
    'Fragrances & Perfumes',
    'Makeup & Cosmetics',
    'Bath & Body',
    'Oral Care',
  ],
  'Home, Kitchen & Living': [
    'Furniture',
    'Kitchen & Dining',
    'Bedding & Bath',
    'Home Decor',
    'Lighting',
    'Storage & Organization',
  ],
  'Groceries & Food': [
    'Fresh produce',
    'Grains & legumes',
    'Tubers & roots',
    'Meat & poultry',
    'Fish & seafood',
    'Oils & fats',
    'Spices & seasonings',
    'Snacks & confection',
    'Packaged & canned',
    'Drinks & beverages',
  ],
  'Health & Wellness': [
    'Vitamins & Supplements',
    'First Aid & Medicine',
    'Fitness & Gym Gear',
    'Personal Hygiene',
  ],
  'Baby, Kids & Toys': [
    'Baby Clothing',
    'Kids Clothing',
    'Diapers & Daily Care',
    'Baby Gear',
    'Toys & Games',
  ],
  'Automotive & Industrial': [
    'Car Accessories',
    'Car Parts & Maintenance',
    'Tools & Hardware',
    'Motorcycle & Bike',
  ],
  'Books & Stationery': ['Books & Textbooks', 'Stationery & Office Supplies', 'Arts & Crafts'],
  'Other Goods': ['General Merchandise', 'Handcrafted & Artisan', 'Miscellaneous'],
};

const MAIN_CATEGORIES = Object.keys(CATEGORY_TAXONOMY);

interface VariantRow {
  id?: string;
  sku: string;
  name: string;
  price: string;
  stock: string;
  version?: number;
}

interface ImageItem {
  id?: string;
  url: string;
  file?: File;
}

interface CustomMeasure {
  name: string;
  conversion: string;
  description: string;
  minimum: string;
}

export default function ProductEditor() {
  const params = useSearchParams();
  const id = params.get('id');

  const productQuery = useQuery({
    queryKey: ['catalog', 'detail', id],
    queryFn: () => (id ? merchantProduct(id) : null),
    enabled: Boolean(id),
    retry: false,
  });

  if (id && productQuery.isPending) {
    return (
      <div className={styles.container}>
        <p role="status" className="p-8 text-center text-sm">
          Loading product details…
        </p>
      </div>
    );
  }

  if (id && productQuery.isError) {
    return (
      <div className={styles.container}>
        <div className={styles.pageTop}>
          <Link href="/inventory" className={styles.backLink}>
            ← Back to products
          </Link>
        </div>
        <InlineAlert as="p" role="alert" className={styles.inlineError}>
          Could not load this product. It may have been archived or deleted.
        </InlineAlert>
      </div>
    );
  }

  return (
    <ProductEditorForm
      key={id || 'new'}
      initialProduct={productQuery.data || null}
      editId={id || null}
    />
  );
}

function parseInitialCategory(catString?: string): { main: string; sub: string } {
  if (!catString) {
    const saved =
      typeof window !== 'undefined'
        ? localStorage.getItem('marts_store_category') || MAIN_CATEGORIES[0]
        : MAIN_CATEGORIES[0];
    const main = MAIN_CATEGORIES.includes(saved) ? saved : MAIN_CATEGORIES[0];
    return { main, sub: CATEGORY_TAXONOMY[main][0] };
  }

  if (catString.includes(' > ')) {
    const [m, s] = catString.split(' > ');
    if (CATEGORY_TAXONOMY[m]) {
      return { main: m, sub: s || CATEGORY_TAXONOMY[m][0] };
    }
  }

  if (CATEGORY_TAXONOMY[catString]) {
    return { main: catString, sub: CATEGORY_TAXONOMY[catString][0] };
  }

  // Check if it matches any subcategory
  for (const [m, subs] of Object.entries(CATEGORY_TAXONOMY)) {
    if (subs.includes(catString)) {
      return { main: m, sub: catString };
    }
  }

  return { main: 'Other Goods', sub: 'General Merchandise' };
}

function ProductEditorForm({
  initialProduct,
  editId,
}: {
  initialProduct: Product | null;
  editId: string | null;
}) {
  const router = useRouter();
  const cache = useQueryClient();
  const isEditing = Boolean(initialProduct && editId);

  const store = useQuery({
    queryKey: ['product-editor-store'],
    queryFn: async () => (await api.get('/api/v1/store/store')).data.data,
    retry: false,
  });

  const parsedCat = useMemo(
    () => parseInitialCategory(initialProduct?.category),
    [initialProduct?.category]
  );

  const [name, setName] = useState(initialProduct?.name || '');
  const [mainCategory, setMainCategory] = useState(parsedCat.main);
  const [subCategory, setSubCategory] = useState(parsedCat.sub);
  const [description, setDescription] = useState(initialProduct?.description || '');

  // Photos
  const initialImages = useMemo<ImageItem[]>(() => {
    if (!initialProduct) return [];
    if (initialProduct.images && initialProduct.images.length > 0) {
      return initialProduct.images.map((img) => ({
        id: img.id,
        url: `/api/v1/media/merchant/products/${initialProduct.id}/photos/${img.id}/768.webp`,
      }));
    }
    if (initialProduct.image_url) {
      return [
        {
          url: publicImagePath(initialProduct.image_url) || '/assets/product-placeholder.svg',
        },
      ];
    }
    return [];
  }, [initialProduct]);

  const [images, setImages] = useState<ImageItem[]>(initialImages);
  const [coverIndex, setCoverIndex] = useState(0);
  const [deletedAssetIds, setDeletedAssetIds] = useState<string[]>([]);

  const objectUrls = useRef(new Set<string>());
  useEffect(() => {
    const urls = objectUrls.current;
    return () => {
      for (const url of urls) URL.revokeObjectURL(url);
    };
  }, []);

  // Selling Mode
  const [quantityKind, setQuantityKind] = useState<'count' | 'measure'>(
    (initialProduct?.quantity_kind as 'count' | 'measure') || 'count'
  );
  const [countedUnit, setCountedUnit] = useState(
    initialProduct?.quantity_kind === 'count' ? initialProduct.base_unit : 'item'
  );
  const [baseUnit, setBaseUnit] = useState(
    initialProduct?.quantity_kind === 'measure' ? initialProduct.base_unit : 'kg'
  );
  const [priceBasis, setPriceBasis] = useState(initialProduct?.price_basis_quantity || '1');
  const [minimumQty, setMinimumQty] = useState(
    initialProduct?.variants[0]?.units.find((u) => u.base_units_per_unit === '1')
      ?.minimum_quantity || '0.5'
  );
  const [increment, setIncrement] = useState(
    initialProduct?.variants[0]?.units.find((u) => u.base_units_per_unit === '1')?.increment ||
      '0.25'
  );

  // Custom Measure
  const [hasCustomMeasure, setHasCustomMeasure] = useState(false);
  const [customMeasure, setCustomMeasure] = useState<CustomMeasure>({
    name: '',
    conversion: '',
    description: '',
    minimum: '1',
  });

  // Variants
  const initialVariants = useMemo<VariantRow[]>(() => {
    if (initialProduct?.variants && initialProduct.variants.length > 0) {
      return initialProduct.variants.map((v) => ({
        id: v.id,
        sku: v.sku,
        name: v.attributes?.option || v.sku || 'Standard',
        price: (v.asking_price_minor / 100).toFixed(2),
        stock: v.on_hand_base,
        version: v.version,
      }));
    }
    return [{ sku: '', name: 'Standard', price: '', stock: '0' }];
  }, [initialProduct]);

  const [variants, setVariants] = useState<VariantRow[]>(initialVariants);

  // Negotiation
  const [negotiable, setNegotiable] = useState(initialProduct ? initialProduct.negotiable : true);
  const [privateMinimum, setPrivateMinimum] = useState(
    initialProduct?.private_minimum_minor
      ? (initialProduct.private_minimum_minor / 100).toFixed(2)
      : ''
  );

  // Status & Submission
  const storeName = store.data?.store_name || 'Your store';
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [partial, setPartial] = useState<string | null>(null);
  const [uncertain, setUncertain] = useState(false);
  const locked = useRef(false);

  // Handle Main Category Change
  const handleMainCategoryChange = (newMain: string) => {
    setMainCategory(newMain);
    const subList = CATEGORY_TAXONOMY[newMain] || [];
    setSubCategory(subList[0] || 'General Merchandise');
  };

  const handlePhotoUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (!files || files.length === 0) return;

    const availableSlots = MAX_PRODUCT_PHOTOS - images.length;
    if (availableSlots <= 0) {
      notify.error('A product can have up to 10 photos maximum. Remove one before adding more.');
      return;
    }

    const fileList = Array.from(files).slice(0, availableSlots);
    if (files.length > availableSlots) {
      notify.info(`Added ${availableSlots} photos (maximum of 10 reached).`);
    }

    const newItems: ImageItem[] = [];
    for (const file of fileList) {
      if (file.size > 8 * 1024 * 1024) {
        notify.error(`${file.name} exceeds 8 MB.`);
        continue;
      }
      if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
        notify.error(`${file.name} must be JPG, PNG or WebP.`);
        continue;
      }
      const url = URL.createObjectURL(file);
      objectUrls.current.add(url);
      newItems.push({ url, file });
    }

    if (newItems.length > 0) {
      setImages((prev) => [...prev, ...newItems]);
    }
    event.target.value = '';
  };

  const removePhoto = (index: number) => {
    const item = images[index];
    if (item?.id) {
      setDeletedAssetIds((prev) => [...prev, item.id!]);
    } else if (item?.url?.startsWith('blob:')) {
      URL.revokeObjectURL(item.url);
      objectUrls.current.delete(item.url);
    }
    setImages((prev) => prev.filter((_, i) => i !== index));
    if (coverIndex >= index && coverIndex > 0) {
      setCoverIndex((prev) => prev - 1);
    }
  };

  // Variant operations
  const addVariant = () => {
    const nextIndex = variants.length + 1;
    const prefix = name
      ? name
          .toUpperCase()
          .slice(0, 4)
          .replace(/[^A-Z0-9]/g, 'ITEM')
      : 'ITEM';
    const firstPrice = variants[0]?.price || '';
    setVariants((prev) => [
      ...prev,
      {
        sku: `${prefix}-${nextIndex}`,
        name: `Option ${nextIndex}`,
        price: firstPrice,
        stock: '0',
      },
    ]);
  };

  const updateVariant = (index: number, key: keyof VariantRow, val: string) => {
    setVariants((prev) => {
      const next = [...prev];
      next[index] = { ...next[index], [key]: val };
      return next;
    });
  };

  const removeVariant = (index: number) => {
    if (variants.length <= 1) return;
    setVariants((prev) => prev.filter((_, i) => i !== index));
  };

  // Primary variant for preview
  const primaryVariant = variants[0] || { price: '0', stock: '0' };
  const previewPriceFormatted = (() => {
    try {
      const v = parseFee(primaryVariant.price);
      return v === null ? '—' : money(v);
    } catch {
      return '—';
    }
  })();
  const currentUnitLabel =
    quantityKind === 'measure'
      ? `${priceBasis !== '1' ? priceBasis + ' ' : ''}${baseUnit}`
      : countedUnit || 'item';
  const coverImage = images[coverIndex]?.url || '/assets/product-placeholder.svg';

  function price(value: string) {
    const n = parseFee(value);
    if (n === null || n <= 0)
      throw new Error('Enter a positive price with at most two decimal places.');
    return n;
  }

  const savePhotos = async (productId: string, initialVersion: number) => {
    let version = initialVersion;
    for (const assetId of deletedAssetIds) {
      await api.delete(`/api/v1/media/merchant/products/${productId}/photos/${assetId}`, {
        params: { expected_version: version },
      });
      version += 1;
    }
    const ids: string[] = [];
    for (const image of images) {
      if (image.file) {
        const form = new FormData();
        form.append('file', image.file);
        form.append('expected_version', String(version));
        form.append('command_id', crypto.randomUUID());
        const uploaded = (await api.post(`/api/v1/media/merchant/products/${productId}`, form))
          .data;
        ids.push(uploaded.id);
        version += 1;
      } else if (image.id) ids.push(image.id);
    }
    if (ids.length) {
      const cover = ids[Math.min(coverIndex, ids.length - 1)];
      await api.patch(`/api/v1/media/merchant/products/${productId}/gallery`, {
        expected_version: version,
        asset_ids: [cover, ...ids.filter((id) => id !== cover)],
        cover_id: cover,
      });
      version += 1;
    }
    return version;
  };

  const handleSubmit = async (intent: 'draft' | 'publish') => {
    if (locked.current || submitting || partial || uncertain) return;
    setErrorMsg('');

    const formattedCategory = `${mainCategory} > ${subCategory}`;

    // EDIT MODE
    if (isEditing && editId && initialProduct) {
      locked.current = true;
      setSubmitting(true);
      try {
        if (!name.trim()) throw new Error('Enter a product name.');
        const minimum = negotiable ? price(privateMinimum) : null;
        if (!variants.length || new Set(variants.map((v) => v.sku.trim())).size !== variants.length)
          throw new Error('Give every variant a distinct SKU.');

        for (const v of variants) {
          if (!v.sku.trim() || !v.name.trim())
            throw new Error('Every variant needs a SKU and option name.');
          if (minimum !== null && minimum > price(v.price))
            throw new Error('Private minimum cannot exceed a variant asking price.');
          if (!v.id && units(v.stock) < BigInt(0))
            throw new Error('Opening stock must be nonnegative.');
        }
        // Keep incomplete multi-request edits off the storefront. Any failure
        // stops here and requires reloading the durable product before retry.
        setPartial(editId);
        const saved = (
          await api.patch(`/api/v1/catalog/merchant/products/${editId}`, {
            expected_version: initialProduct.version,
            name: name.trim(),
            description: description.trim(),
            category: formattedCategory,
            asking_price_minor: price(variants[0].price),
            private_minimum_minor: minimum,
            negotiable,
            state: 'draft',
          })
        ).data;
        let version = saved.version;
        for (const v of variants) {
          if (v.id) {
            await api.patch(`/api/v1/catalog/merchant/variants/${v.id}`, {
              expected_version: v.version,
              asking_price_minor: price(v.price),
              attributes: { option: v.name.trim() },
            });
            version += 1;
          } else {
            const base = initialProduct.base_unit;
            const created = (
              await api.post(`/api/v1/catalog/merchant/products/${editId}/variants`, {
                sku: v.sku.trim(),
                attributes: { option: v.name.trim() },
                asking_price_minor: price(v.price),
                units: [
                  {
                    name: base,
                    description: '',
                    base_units_per_unit: '1',
                    minimum_quantity: quantityKind === 'measure' ? minimumQty : '1',
                    increment: quantityKind === 'measure' ? increment : '1',
                  },
                ],
              })
            ).data;
            version += 1;
            if (units(v.stock) > BigInt(0)) {
              await api.post(`/api/v1/catalog/merchant/variants/${created.id}/movements`, {
                command_id: crypto.randomUUID(),
                unit_id: created.units.find((u: { name: string }) => u.name === base).id,
                kind: 'restock',
                quantity: v.stock,
                reason: 'Opening stock',
                expected_version: created.version,
              });
              version += 1;
            }
          }
        }
        version = await savePhotos(editId, version);
        if (intent === 'publish')
          await api.patch(`/api/v1/catalog/merchant/products/${editId}`, {
            expected_version: version,
            state: 'published',
          });
        await cache.invalidateQueries({ queryKey: ['catalog'] });
        notify.success(
          intent === 'publish' ? 'Product published to storefront.' : 'Product draft updated.'
        );
        router.push('/inventory');
      } catch (error) {
        await cache.invalidateQueries({ queryKey: ['catalog'] });
        const detail = isAxiosError(error) ? error.response?.data?.detail : null;
        setErrorMsg(
          typeof detail === 'string'
            ? detail
            : error instanceof Error
              ? error.message
              : 'Could not update product. Please check the values and retry.'
        );
      } finally {
        locked.current = false;
        setSubmitting(false);
      }
      return;
    }

    // CREATE MODE
    let payload;
    let variantPayloads;
    try {
      if (!name.trim()) throw new Error('Enter a product name.');
      const minimum = negotiable ? price(privateMinimum) : null;
      if (!variants.length || new Set(variants.map((v) => v.sku.trim())).size !== variants.length)
        throw new Error('Give every variant a distinct SKU.');
      variantPayloads = variants.map((v) => {
        if (!v.sku.trim() || !v.name.trim())
          throw new Error('Every variant requires a SKU and option name.');
        const amount = price(v.price);
        if (minimum !== null && minimum > amount)
          throw new Error('Private minimum cannot exceed a variant asking price.');
        const stock = units(v.stock);
        if (
          stock < BigInt(0) ||
          (quantityKind === 'count' && stock % BigInt(1000000) !== BigInt(0))
        )
          throw new Error(
            'Opening stock must be nonnegative; counted items require whole quantities.'
          );
        const base = quantityKind === 'measure' ? baseUnit : countedUnit.trim() || 'item';
        if (!base) throw new Error('Enter the base stock unit.');
        const min = quantityKind === 'measure' ? minimumQty : '1';
        const step = quantityKind === 'measure' ? increment : '1';
        if (
          units(min) <= BigInt(0) ||
          units(step) <= BigInt(0) ||
          units(min) % units(step) !== BigInt(0)
        )
          throw new Error('Minimum quantity must be a positive multiple of the increment.');
        const sellingUnits = [
          {
            name: base,
            description: '',
            base_units_per_unit: '1',
            minimum_quantity: min,
            increment: step,
          },
        ];
        if (hasCustomMeasure) {
          if (
            !customMeasure.name.trim() ||
            !customMeasure.description.trim() ||
            units(customMeasure.conversion) <= BigInt(0)
          )
            throw new Error(
              'Custom measures need an explicit name, conversion and size description.'
            );
          sellingUnits.push({
            name: customMeasure.name.trim(),
            description: customMeasure.description.trim(),
            base_units_per_unit: customMeasure.conversion,
            minimum_quantity: customMeasure.minimum,
            increment: '1',
          });
        }
        return {
          sku: v.sku.trim(),
          attributes: { option: v.name.trim() },
          asking_price_minor: amount,
          units: sellingUnits,
        };
      });
      payload = {
        name: name.trim(),
        category: formattedCategory,
        description: description.trim(),
        quantity_kind: quantityKind,
        base_unit: quantityKind === 'measure' ? baseUnit : countedUnit.trim() || 'item',
        price_basis_quantity: quantityKind === 'measure' ? priceBasis : '1',
        asking_price_minor: price(variants[0].price),
        private_minimum_minor: minimum,
        negotiable,
      };
      if (units(payload.price_basis_quantity) <= BigInt(0))
        throw new Error('Price basis must be positive.');
    } catch (error) {
      setErrorMsg(error instanceof Error ? error.message : 'Check the fields.');
      return;
    }

    locked.current = true;
    setSubmitting(true);
    try {
      let product;
      try {
        product = (await api.post('/api/v1/catalog/merchant/products', payload)).data;
      } catch (error) {
        if (!isAxiosError(error) || !error.response || error.response.status >= 500)
          setUncertain(true);
        throw error;
      }
      if (!product?.id) {
        setUncertain(true);
        throw new Error(
          'Could not confirm creation. Check inventory before creating another product.'
        );
      }
      setPartial(product.id);
      let version = product.version;
      for (let i = 0; i < variantPayloads.length; i++) {
        const v = (
          await api.post(
            `/api/v1/catalog/merchant/products/${product.id}/variants`,
            variantPayloads[i]
          )
        ).data;
        version += 1;
        if (units(variants[i].stock) > BigInt(0)) {
          await api.post(`/api/v1/catalog/merchant/variants/${v.id}/movements`, {
            command_id: crypto.randomUUID(),
            unit_id: v.units.find((u: { name: string }) => u.name === payload.base_unit).id,
            kind: 'restock',
            quantity: variants[i].stock,
            reason: 'Opening stock',
            expected_version: v.version,
          });
          version += 1;
        }
      }
      version = await savePhotos(product.id, version);
      if (intent === 'publish')
        await api.patch(`/api/v1/catalog/merchant/products/${product.id}`, {
          expected_version: version,
          state: 'published',
        });
      await cache.invalidateQueries({ queryKey: ['catalog'] });
      notify.success(
        intent === 'publish' ? 'Product published to store.' : 'Product saved as draft.'
      );
      router.push('/inventory');
    } catch (error) {
      const detail = isAxiosError(error) ? error.response?.data?.detail : null;
      setErrorMsg(
        typeof detail === 'string'
          ? detail
          : partial
            ? 'Your draft is saved, but setup is incomplete. Continue editing it below.'
            : error instanceof Error && !isAxiosError(error)
              ? error.message
              : 'Could not confirm creation. Check inventory before retrying.'
      );
    } finally {
      locked.current = false;
      setSubmitting(false);
    }
  };

  return (
    <div className={styles.container}>
      {/* Top Header */}
      <div className={styles.pageTop}>
        <div>
          <span className={styles.eyebrow}>YOUR SHELF. YOUR WAY.</span>
          <h1 className={styles.pageTitle}>
            {isEditing ? 'Make the details count.' : 'Something good to put out there.'}
          </h1>
          <p className={styles.subheading}>
            Useful information makes a better conversation—and a clearer purchase.
          </p>
        </div>
        <Link href="/inventory" className={styles.backLink}>
          ← Back to products
        </Link>
      </div>

      <div className={styles.editorLayout}>
        {/* Main Stack */}
        <div className={styles.mainStack}>
          {/* Section 01: Basics */}
          <section className={styles.editorCard}>
            <div className={styles.sectionNumber}>01</div>
            <h2 className={styles.cardTitle}>Start with the good stuff.</h2>
            <p className={styles.cardSubtitle}>
              The things a customer needs to know, in your own words.
            </p>

            <div className={styles.formGrid}>
              <div className={`${styles.field} ${styles.fullWidth}`}>
                <label htmlFor="product-name">Product name *</label>
                <input
                  id="product-name"
                  type="text"
                  maxLength={150}
                  placeholder="e.g. Stylish Agbada or Hand-woven Basket"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </div>

              <div className={styles.field}>
                <label htmlFor="product-main-category">Category *</label>
                <Select
                  id="product-main-category"
                  value={mainCategory}
                  onChange={(e) => handleMainCategoryChange(e.target.value)}
                >
                  {MAIN_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </Select>
              </div>

              <div className={styles.field}>
                <label htmlFor="product-sub-category">Sub-category *</label>
                <Select
                  id="product-sub-category"
                  value={subCategory}
                  onChange={(e) => setSubCategory(e.target.value)}
                >
                  {(CATEGORY_TAXONOMY[mainCategory] || []).map((sub) => (
                    <option key={sub} value={sub}>
                      {sub}
                    </option>
                  ))}
                </Select>
              </div>

              <div className={styles.field}>
                <label htmlFor="product-sku-hint">SKU Prefix</label>
                <input
                  id="product-sku-hint"
                  type="text"
                  placeholder="Auto-generated based on name"
                  value={name
                    .toUpperCase()
                    .slice(0, 4)
                    .replace(/[^A-Z0-9]/g, 'ITEM')}
                  readOnly
                />
                <small>Helps you track variants in warehouse/stock.</small>
              </div>

              <div className={`${styles.field} ${styles.fullWidth}`}>
                <label htmlFor="product-description">Description</label>
                <textarea
                  id="product-description"
                  rows={4}
                  maxLength={5000}
                  placeholder="Describe material, sizing, origin, care, or what makes it special…"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                />
              </div>
            </div>

            {/* Photos Upload */}
            <div className={styles.imageUploadArea}>
              <Image
                width={640}
                height={480}
                unoptimized
                src={coverImage}
                alt="Product cover preview"
                className={styles.coverImagePreview}
              />
              <div className={styles.uploadMeta}>
                <strong>Clear photos make a great impression.</strong>
                <p>Upload up to 10 photos. JPG, PNG or WebP up to 8 MB each.</p>
                <label className={styles.uploadBtn}>
                  <span>+</span> Add product photos
                  <input
                    type="file"
                    multiple
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handlePhotoUpload}
                    hidden
                  />
                </label>
                <span className={styles.photoStatus}>
                  {images.length > 0
                    ? `${images.length} of 10 photos added. Click any photo below to set as cover.`
                    : 'Add up to 10 photos. First photo is the cover.'}
                </span>
              </div>
            </div>

            {/* Thumbnail Gallery */}
            {images.length > 0 && (
              <div className={styles.photoThumbnails}>
                {images.map((img, idx) => (
                  <div
                    key={idx}
                    className={`${styles.thumbnailCard} ${coverIndex === idx ? styles.activeCover : ''}`}
                  >
                    <button
                      type="button"
                      aria-label={`Use photo ${idx + 1} as cover`}
                      aria-pressed={coverIndex === idx}
                      onClick={() => setCoverIndex(idx)}
                      className="block h-full w-full border-0 bg-transparent p-0 cursor-pointer"
                    >
                      <Image
                        width={640}
                        height={480}
                        unoptimized
                        src={img.url}
                        alt={`Product photo ${idx + 1}`}
                      />
                    </button>
                    {coverIndex === idx && <span className={styles.coverBadge}>Cover</span>}
                    <button
                      type="button"
                      className={styles.removePhotoBtn}
                      onClick={(e) => {
                        e.stopPropagation();
                        removePhoto(idx);
                      }}
                      aria-label={`Remove photo ${idx + 1}`}
                      title="Remove photo"
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Section 02: Quantity Kind */}
          <section className={styles.editorCard}>
            <div className={styles.sectionNumber}>02</div>
            <h2 className={styles.cardTitle}>How do you sell it?</h2>
            <p className={styles.cardSubtitle}>
              One item, a pair, a kilogram or your own clearly defined measure.
            </p>

            <div className={styles.typePicker}>
              <label
                className={`${styles.typeChoice} ${quantityKind === 'count' ? styles.typeChoiceActive : ''}`}
              >
                <input
                  type="radio"
                  name="quantityKind"
                  value="count"
                  disabled={isEditing}
                  checked={quantityKind === 'count'}
                  onChange={() => setQuantityKind('count')}
                />
                <div className={styles.typeIcon}>📦</div>
                <div className={styles.typeChoiceText}>
                  <strong>Counted items</strong>
                  <small>Whole pieces, pairs, packs and more.</small>
                </div>
              </label>

              <label
                className={`${styles.typeChoice} ${quantityKind === 'measure' ? styles.typeChoiceActive : ''}`}
              >
                <input
                  type="radio"
                  name="quantityKind"
                  value="measure"
                  disabled={isEditing}
                  checked={quantityKind === 'measure'}
                  onChange={() => setQuantityKind('measure')}
                />
                <div className={styles.typeIcon}>🌿</div>
                <div className={styles.typeChoiceText}>
                  <strong>Measured goods</strong>
                  <small>Weight, volume and merchant-defined units.</small>
                </div>
              </label>
            </div>

            {quantityKind === 'count' ? (
              <div className={styles.formGrid}>
                <div className={styles.field}>
                  <label htmlFor="counted-unit">Unit label</label>
                  <input
                    id="counted-unit"
                    type="text"
                    maxLength={40}
                    disabled={isEditing}
                    placeholder="item, pair, pack, carton…"
                    value={countedUnit}
                    onChange={(e) => setCountedUnit(e.target.value)}
                  />
                  <small>
                    {isEditing
                      ? 'Base unit is locked after product creation.'
                      : 'Display name shown to buyers after the price.'}
                  </small>
                </div>
              </div>
            ) : (
              <div>
                <div className={styles.formGrid}>
                  <div className={styles.field}>
                    <label htmlFor="base-unit">Base stock unit</label>
                    <Select
                      id="base-unit"
                      disabled={isEditing}
                      value={baseUnit}
                      onChange={(e) => setBaseUnit(e.target.value)}
                    >
                      <option value="kg">kg (Kilogram)</option>
                      <option value="L">L (Liter)</option>
                      <option value="m">m (Meter)</option>
                    </Select>
                  </div>

                  <div className={styles.field}>
                    <label htmlFor="price-basis">Price basis quantity</label>
                    <input
                      id="price-basis"
                      type="number"
                      step="0.000001"
                      min="0.000001"
                      disabled={isEditing}
                      value={priceBasis}
                      onChange={(e) => setPriceBasis(e.target.value)}
                    />
                    <small>Price is calculated per this quantity.</small>
                  </div>

                  <div className={styles.field}>
                    <label htmlFor="minimum-qty">Minimum buyer quantity</label>
                    <input
                      id="minimum-qty"
                      type="number"
                      step="0.000001"
                      min="0.000001"
                      disabled={isEditing}
                      value={minimumQty}
                      onChange={(e) => setMinimumQty(e.target.value)}
                    />
                  </div>

                  <div className={styles.field}>
                    <label htmlFor="increment-qty">Allowed increment</label>
                    <input
                      id="increment-qty"
                      type="number"
                      step="0.000001"
                      min="0.000001"
                      disabled={isEditing}
                      value={increment}
                      onChange={(e) => setIncrement(e.target.value)}
                    />
                  </div>
                </div>

                <div className={styles.infoBox}>
                  Prices are per the base-unit quantity you specify. Allowed quantities must be
                  multiples of the increment, at or above the minimum.
                </div>

                {!isEditing && (
                  <details className={styles.customMeasure} open={hasCustomMeasure}>
                    <summary onClick={() => setHasCustomMeasure(!hasCustomMeasure)}>
                      Add a merchant-defined measure
                      <span className={styles.optionalBadge}>Optional</span>
                    </summary>
                    <p className={styles.subheading} style={{ marginTop: 8, marginBottom: 16 }}>
                      A cup, bucket or scoop needs your exact conversion. Marts must never guess it.
                    </p>
                    <div className={styles.formGrid}>
                      <div className={styles.field}>
                        <label htmlFor="measure-name">Measure name</label>
                        <input
                          id="measure-name"
                          placeholder="e.g. Cup, Bucket"
                          maxLength={30}
                          value={customMeasure.name}
                          onChange={(e) =>
                            setCustomMeasure({ ...customMeasure, name: e.target.value })
                          }
                        />
                      </div>
                      <div className={styles.field}>
                        <label htmlFor="conversion-rate">Base units per measure ({baseUnit})</label>
                        <input
                          id="conversion-rate"
                          type="number"
                          step="0.000001"
                          placeholder="e.g. 0.25"
                          value={customMeasure.conversion}
                          onChange={(e) =>
                            setCustomMeasure({ ...customMeasure, conversion: e.target.value })
                          }
                        />
                      </div>
                      <div className={`${styles.field} ${styles.fullWidth}`}>
                        <label htmlFor="measure-desc">Explain its size</label>
                        <input
                          id="measure-desc"
                          placeholder="e.g. One standard painter bucket holds 4.2 kg"
                          maxLength={120}
                          value={customMeasure.description}
                          onChange={(e) =>
                            setCustomMeasure({ ...customMeasure, description: e.target.value })
                          }
                        />
                      </div>
                    </div>
                  </details>
                )}
              </div>
            )}
          </section>

          {/* Section 03: Variants & Pricing */}
          <section className={styles.editorCard}>
            <div className={styles.sectionNumber}>03</div>
            <h2 className={styles.cardTitle}>Every variant, clearly priced.</h2>
            <p className={styles.cardSubtitle}>
              Different colors, sizes or grades can have their own stock and asking price. Each
              variant has a unique SKU and independent stock.
            </p>

            <div className={styles.variantRows}>
              {variants.map((v, idx) => (
                <div key={idx} className={styles.variantEditRow}>
                  <div className={styles.field}>
                    <label htmlFor={`variant-sku-${idx}`}>SKU *</label>
                    <input
                      type="text"
                      maxLength={80}
                      id={`variant-sku-${idx}`}
                      value={v.sku}
                      disabled={Boolean(v.id)}
                      onChange={(e) => updateVariant(idx, 'sku', e.target.value)}
                      placeholder="SKU"
                      required
                    />
                  </div>

                  <div className={styles.field}>
                    <label htmlFor={`variant-name-${idx}`}>Option / Variant *</label>
                    <input
                      type="text"
                      maxLength={200}
                      id={`variant-name-${idx}`}
                      value={v.name}
                      onChange={(e) => updateVariant(idx, 'name', e.target.value)}
                      placeholder="e.g. Standard, XL, Red"
                      required
                    />
                  </div>

                  <div className={styles.field}>
                    <label htmlFor={`variant-price-${idx}`}>Price (₦) *</label>
                    <input
                      type="number"
                      step="0.01"
                      min="0.01"
                      id={`variant-price-${idx}`}
                      value={v.price}
                      onChange={(e) => updateVariant(idx, 'price', e.target.value)}
                      required
                    />
                  </div>

                  <div className={styles.field}>
                    <label htmlFor={`variant-stock-${idx}`}>On hand ({currentUnitLabel})</label>
                    <input
                      type="number"
                      min="0"
                      id={`variant-stock-${idx}`}
                      value={v.stock}
                      disabled={isEditing && Boolean(v.id)}
                      onChange={(e) => updateVariant(idx, 'stock', e.target.value)}
                    />
                    {isEditing && Boolean(v.id) && (
                      <small>Record stock movements from inventory.</small>
                    )}
                  </div>

                  <button
                    type="button"
                    className={styles.removeVariantBtn}
                    onClick={() => removeVariant(idx)}
                    disabled={variants.length <= 1 || Boolean(v.id)}
                    title={v.id ? 'Existing variants cannot be deleted here' : 'Remove variant'}
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>

            <button type="button" className={styles.addVariantBtn} onClick={addVariant}>
              <span>+</span> Add another variant
            </button>
          </section>

          {/* Section 04: Negotiation & Boundaries */}
          <section className={styles.editorCard}>
            <div className={styles.sectionNumber}>04</div>
            <h2 className={styles.cardTitle}>Give Marts clear boundaries.</h2>

            <div className={styles.settingRow}>
              <div className={styles.settingInfo}>
                <strong>Allow customers to negotiate</strong>
                <small>Private minimums stay strictly inside merchant tools.</small>
              </div>
              <input
                type="checkbox"
                className={styles.switch}
                checked={negotiable}
                onChange={(e) => setNegotiable(e.target.checked)}
                aria-label="Allow customers to negotiate"
              />
            </div>

            {negotiable && (
              <div style={{ marginTop: 16 }}>
                <div className={styles.field}>
                  <label htmlFor="private-min">
                    Product private minimum (₦, per {currentUnitLabel}) *
                  </label>
                  <input
                    id="private-min"
                    type="number"
                    step="0.01"
                    min="0.01"
                    placeholder="e.g. 2000"
                    value={privateMinimum}
                    onChange={(e) => setPrivateMinimum(e.target.value)}
                    required
                  />
                  <small>
                    Required for negotiable products. It must be positive and no higher than any
                    variant asking price.
                  </small>
                </div>

                <div className={styles.infoBox}>
                  Negotiation style and stock policy inherit your store defaults. Per-variant
                  minimum overrides remain a later editor refinement; this product minimum is used
                  across its variants.
                </div>
              </div>
            )}
          </section>

          {/* Error Message if any */}
          {partial && !submitting && (
            <a href={`/add-product?id=${partial}`} className={styles.backLink}>
              Reload saved product before continuing
            </a>
          )}
          {uncertain && (
            <InlineAlert as="p" role="alert">
              Some changes may have been saved. Reload the product or check inventory before trying
              again.
            </InlineAlert>
          )}
          {store.isError && (
            <InlineAlert as="p" role="alert">
              Could not load your store. <Link href="/create-store">Check store setup</Link>
            </InlineAlert>
          )}
          {errorMsg && (
            <InlineAlert as="div" className={styles.inlineError} role="alert">
              {errorMsg}
            </InlineAlert>
          )}

          {/* Save Bar */}
          <div className={styles.editorSaveBar}>
            <button
              type="button"
              className={styles.btnSecondary}
              disabled={
                submitting ||
                Boolean(partial) ||
                uncertain ||
                (isEditing && initialProduct?.state === 'published')
              }
              onClick={() => handleSubmit('draft')}
            >
              {isEditing ? 'Save draft changes' : 'Save as draft'}
            </button>
            <button
              type="button"
              className={styles.btnPrimary}
              disabled={submitting || Boolean(partial) || uncertain}
              onClick={() => handleSubmit('publish')}
            >
              {submitting
                ? 'Saving…'
                : isEditing
                  ? initialProduct?.state === 'published'
                    ? 'Save published product →'
                    : 'Publish product →'
                  : 'Publish product →'}
            </button>
          </div>
        </div>

        {/* Right Preview Sidebar */}
        <aside className={styles.editorPreview}>
          <span className={styles.miniLabel}>A LITTLE LOOK FROM THE OTHER SIDE</span>

          <div className={styles.previewProductCard}>
            <Image
              width={640}
              height={480}
              unoptimized
              src={coverImage}
              alt="Customer product preview"
              className={styles.previewImage}
            />
            <div className={styles.previewBody}>
              <div className={styles.previewStoreTag}>
                <span>🏪 {storeName}</span>
              </div>
              <h3 className={styles.previewTitle}>{name.trim() || 'Your next good find'}</h3>
              <div className={styles.previewPriceWrap}>
                <span className={styles.previewPrice}>{previewPriceFormatted}</span>
                <span className={styles.previewUnit}> / {currentUnitLabel}</span>
              </div>
              <p className={styles.previewNote}>
                Asking price shown publicly. Your private pricing stays in merchant settings.
              </p>
            </div>
          </div>

          <section className={styles.listingChecklist}>
            <h3>Before it goes on the shelf</h3>
            <div className={styles.checkItem}>
              <div className={styles.checkIcon}>✓</div>
              <span>A useful name and description</span>
            </div>
            <div className={styles.checkItem}>
              <div className={styles.checkIcon}>✓</div>
              <span>Optional product photos</span>
            </div>
            <div className={styles.checkItem}>
              <div className={styles.checkIcon}>✓</div>
              <span>Valid prices, variants and stock units</span>
            </div>
            <div className={styles.checkItem}>
              <div className={styles.checkIcon}>✓</div>
              <span>Private minimum if negotiable</span>
            </div>
            <div className={styles.checkItem}>
              <div className={styles.checkIcon}>✓</div>
              <span>No preorders for first release</span>
            </div>
          </section>
        </aside>
      </div>
    </div>
  );
}
