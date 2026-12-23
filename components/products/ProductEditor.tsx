'use client';

import { InlineAlert } from '@/components/ui/inline-alert';
import { PageLoadingSkeleton } from '@/components/ui/loading-skeletons';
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
import { units, merchantProduct, available } from '@/lib/merchant-catalog';
import ListingVariations from './ListingVariations';
import {
  listingVariants,
  hasProductOptions,
  listingError,
  codeHelp,
  priceHelp,
  type ListingVariant,
} from '@/lib/listing';
import { publicImagePath } from '@/components/media/product-image';
import { MAX_PRODUCT_PHOTOS } from '@/lib/product-media';
import type { Product } from '@/components/products/ProductControls';
import CustomSelect from '../ui/customSelect';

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
        <PageLoadingSkeleton variant="workspace" label="Loading product details…" />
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
  if (!catString) return { main: '', sub: '' };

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
  const initialVariants = useMemo(() => listingVariants(initialProduct), [initialProduct]);
  const [variants, setVariants] = useState<ListingVariant[]>(initialVariants);
  const [multipleOptions, setMultipleOptions] = useState(() => hasProductOptions(initialVariants));
  const [sellingPrice, setSellingPrice] = useState(
    initialProduct ? (initialProduct.asking_price_minor / 100).toFixed(2) : ''
  );
  const [categoryTouched, setCategoryTouched] = useState(false);
  const [errorField, setErrorField] = useState('');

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
  const [photoUploadProgress, setPhotoUploadProgress] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [partial, setPartial] = useState<string | null>(null);
  const [uncertain, setUncertain] = useState(false);
  const locked = useRef(false);

  // Handle Main Category Change
  const handleMainCategoryChange = (newMain: string) => {
    setCategoryTouched(true);
    setMainCategory(newMain);
    setSubCategory('');
  };

  const addPhotoFiles = (rawFiles: File[]) => {
    if (!rawFiles.length) return;

    const availableSlots = MAX_PRODUCT_PHOTOS - images.length;
    if (availableSlots <= 0) {
      notify.error('A product can have up to 10 photos maximum. Remove one before adding more.');
      return;
    }

    const fileList = rawFiles.slice(0, availableSlots);
    if (rawFiles.length > availableSlots) {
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
  };

  const handlePhotoUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (!files || files.length === 0) return;
    addPhotoFiles(Array.from(files));
    event.target.value = '';
  };

  const handlePhotoDrop = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    const files = event.dataTransfer?.files;
    if (files && files.length > 0) {
      addPhotoFiles(Array.from(files));
    }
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

  // Primary variant for preview
  const primaryVariant = variants.find((v) => v.active) || variants[0];
  const shownPrice =
    !multipleOptions && primaryVariant?.priceOverride ? primaryVariant.price : sellingPrice;
  const previewPriceFormatted = (() => {
    try {
      const v = parseFee(shownPrice);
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

  const savePhotos = async (
    productId: string,
    initialVersion: number,
    variantIdByKey: Record<string, string>
  ) => {
    let version = initialVersion;
    const sharedUploads = images.filter((img) => Boolean(img.file));
    const variantUploads = multipleOptions
      ? variants.flatMap((row) =>
          (row.photos ?? [])
            .filter((p) => Boolean(p.file))
            .map((p) => ({ file: p.file!, variantId: variantIdByKey[row.key] }))
            .filter((entry) => Boolean(entry.variantId))
        )
      : [];
    const totalUploads = sharedUploads.length + variantUploads.length;
    let uploadedCount = 0;
    try {
      for (const assetId of deletedAssetIds) {
        await api.delete(`/api/v1/media/merchant/products/${productId}/photos/${assetId}`, {
          params: { expected_version: version },
        });
        version += 1;
      }
      const sharedIds: string[] = [];
      for (const image of images) {
        if (image.file) {
          uploadedCount += 1;
          setPhotoUploadProgress(`Uploading photo ${uploadedCount} of ${totalUploads}…`);
          const form = new FormData();
          form.append('file', image.file);
          form.append('expected_version', String(version));
          form.append('command_id', crypto.randomUUID());
          const uploaded = (await api.post(`/api/v1/media/merchant/products/${productId}`, form))
            .data;
          sharedIds.push(uploaded.id);
          version += 1;
        } else if (image.id) sharedIds.push(image.id);
      }
      const uploadedVariantIds: string[] = [];
      for (const entry of variantUploads) {
        uploadedCount += 1;
        setPhotoUploadProgress(`Uploading photo ${uploadedCount} of ${totalUploads}…`);
        const form = new FormData();
        form.append('file', entry.file);
        form.append('expected_version', String(version));
        form.append('command_id', crypto.randomUUID());
        form.append('variant_id', entry.variantId);
        const uploaded = (await api.post(`/api/v1/media/merchant/products/${productId}`, form))
          .data;
        uploadedVariantIds.push(uploaded.id);
        version += 1;
      }
      const existingVariantIds = multipleOptions
        ? variants.flatMap((row) =>
            (row.photos ?? []).map((p) => p.id).filter((id): id is string => Boolean(id))
          )
        : [];
      const allIds = Array.from(
        new Set([...sharedIds, ...existingVariantIds, ...uploadedVariantIds])
      );
      if (sharedIds.length && allIds.length === sharedIds.length) {
        const cover = sharedIds[Math.min(coverIndex, sharedIds.length - 1)];
        await api.patch(`/api/v1/media/merchant/products/${productId}/gallery`, {
          expected_version: version,
          asset_ids: [cover, ...sharedIds.filter((id) => id !== cover)],
          cover_id: cover,
        });
        version += 1;
      }
      return version;
    } finally {
      setPhotoUploadProgress(null);
    }
  };

  useEffect(() => {
    if (!errorField) return;
    const target = document.getElementById(errorField);
    let parent = target?.parentElement;
    while (parent) {
      if (parent instanceof HTMLDetailsElement) parent.open = true;
      parent = parent.parentElement;
    }
    target?.focus();
    target?.scrollIntoView({ block: 'center', behavior: 'smooth' });
  }, [errorField, errorMsg]);

  const handleSubmit = async (intent: 'draft' | 'publish') => {
    if (locked.current || submitting || partial || uncertain) return;
    setErrorMsg('');
    setErrorField('');
    const fail = (field: string, message: string): never => {
      setErrorField(field);
      throw new Error(message);
    };
    const exactPrice = (value: string, field: string) => {
      try {
        return price(value);
      } catch {
        return fail(
          field,
          'Please enter a selling price greater than zero, with up to two decimal places.'
        );
      }
    };
    const active = variants.filter((v) => v.active);
    let defaultPrice: number;
    let minimum: number | null;
    let formattedCategory: string;
    try {
      if (!name.trim()) fail('product-name', 'Please enter a name for your product.');
      formattedCategory =
        initialProduct && !categoryTouched
          ? initialProduct.category
          : `${mainCategory} > ${subCategory}`;
      if ((!initialProduct || categoryTouched) && (!mainCategory || !subCategory))
        fail('product-main-category', 'Please choose a category and subcategory for your product.');
      defaultPrice = exactPrice(sellingPrice || shownPrice, 'listing-selling-price');
      minimum = privateMinimum.trim() ? exactPrice(privateMinimum, 'private-min') : null;
      if (!active.length) fail('listing-options', 'Please keep at least one product option.');
      const codes = new Set<string>();
      for (const [index, row] of variants.entries()) {
        const code = row.sku.trim();
        if (code && codes.has(code))
          fail(
            `variant-sku-${index}`,
            'This product code is already in use. Please enter a different one.'
          );
        if (code.length > 80)
          fail(
            `variant-sku-${index}`,
            'Please use a product code with no more than 80 characters.'
          );
        if (code) codes.add(code);
        if (!row.active) continue;
        if (multipleOptions && !row.name.trim())
          fail(`variant-name-${index}`, 'Please enter a name for this product option.');
        const amount = row.priceOverride
          ? exactPrice(
              row.price,
              multipleOptions ? `variant-price-${index}` : 'listing-selling-price'
            )
          : defaultPrice;
        const floor = row.minimumOverride
          ? row.minimum.trim()
            ? exactPrice(row.minimum, multipleOptions ? `variant-minimum-${index}` : 'private-min')
            : null
          : minimum;
        if (negotiable && (floor === null || floor > amount))
          fail(
            row.minimumOverride && multipleOptions ? `variant-minimum-${index}` : 'private-min',
            'Set a minimum price for each negotiable option, no higher than its selling price.'
          );
        try {
          const quantity = units(row.stock);
          if (
            quantity < BigInt(0) ||
            quantity > BigInt('1000000000000000000') ||
            (quantityKind === 'count' && quantity % BigInt(1000000) !== BigInt(0))
          )
            throw Error();
        } catch {
          fail(
            `variant-stock-${index}`,
            quantityKind === 'count'
              ? 'Please enter how many items you have available, using a whole number of zero or more.'
              : 'Please enter your available quantity, using zero or more and up to six decimal places.'
          );
        }
      }
      if (units(quantityKind === 'measure' ? priceBasis : '1') <= BigInt(0))
        fail('price-basis', 'Enter the quantity that your selling price covers.');
      if (
        quantityKind === 'measure' &&
        (units(minimumQty) <= BigInt(0) ||
          units(increment) <= BigInt(0) ||
          units(minimumQty) % units(increment) !== BigInt(0))
      )
        fail('minimum-qty', 'Choose a minimum order amount that matches your selling steps.');
      if (
        hasCustomMeasure &&
        (!customMeasure.name.trim() ||
          !customMeasure.description.trim() ||
          units(customMeasure.conversion) <= BigInt(0))
      )
        fail(
          'measure-name',
          'Give your measure a name, describe its size and enter how much it holds.'
        );
    } catch (error) {
      setErrorMsg(error instanceof Error ? error.message : 'Please check the highlighted fields.');
      return;
    }

    locked.current = true;
    setSubmitting(true);
    let savedId = editId;
    let lastIndex = 0;
    try {
      const values = {
        name: name.trim(),
        category: formattedCategory!,
        description: description.trim(),
        asking_price_minor: defaultPrice!,
        private_minimum_minor: minimum!,
        negotiable,
      };
      let product;
      if (isEditing && editId && initialProduct) {
        setPartial(editId);
        product = (
          await api.patch(`/api/v1/catalog/merchant/products/${editId}`, {
            ...values,
            expected_version: initialProduct.version,
          })
        ).data;
      } else {
        try {
          product = (
            await api.post('/api/v1/catalog/merchant/products', {
              ...values,
              quantity_kind: quantityKind,
              base_unit: quantityKind === 'measure' ? baseUnit : countedUnit.trim() || 'item',
              price_basis_quantity: quantityKind === 'measure' ? priceBasis : '1',
            })
          ).data;
        } catch (error) {
          if (!isAxiosError(error) || !error.response || error.response.status >= 500)
            setUncertain(true);
          throw error;
        }
        if (!product?.id) {
          setUncertain(true);
          throw Error('Could not confirm creation. Check your products before trying again.');
        }
        savedId = product.id;
        setPartial(product.id);
      }
      let version: number = product.version;
      const base =
        initialProduct?.base_unit ||
        (quantityKind === 'measure' ? baseUnit : countedUnit.trim() || 'item');
      const variantIdByKey: Record<string, string> = {};
      let resolvedDefaultVariantId: string | null = null;
      for (const [index, row] of variants.entries()) {
        lastIndex = index;
        if (!row.id && !row.active) continue;
        const original = initialProduct?.variants.find((v) => v.id === row.id);
        const amount = row.priceOverride ? price(row.price) : null;
        const floor = row.minimumOverride && row.minimum.trim() ? price(row.minimum) : null;
        let saved: Product['variants'][number] & { product_version: number };
        if (original) {
          const changes: Record<string, unknown> = {};
          if (row.active !== original.active) changes.active = row.active;
          if (row.active) {
            if (row.sku.trim() && row.sku.trim() !== original.sku) changes.sku = row.sku.trim();
            if (JSON.stringify(row.attributes) !== JSON.stringify(original.attributes))
              changes.attributes = row.attributes;
            if (amount !== original.asking_price_override_minor)
              changes.asking_price_minor = amount;
            if (floor !== original.private_minimum_minor) changes.private_minimum_minor = floor;
          }
          if (Object.keys(changes).length) {
            saved = (
              await api.patch(`/api/v1/catalog/merchant/variants/${row.id}`, {
                ...changes,
                expected_version: row.version,
                expected_product_version: version,
              })
            ).data;
            version = saved.product_version;
          } else saved = { ...original, product_version: version };
        } else {
          const sellingUnits = [
            {
              name: base,
              description: '',
              base_units_per_unit: '1',
              minimum_quantity: quantityKind === 'measure' ? minimumQty : '1',
              increment: quantityKind === 'measure' ? increment : '1',
            },
          ];
          if (hasCustomMeasure)
            sellingUnits.push({
              name: customMeasure.name.trim(),
              description: customMeasure.description.trim(),
              base_units_per_unit: customMeasure.conversion,
              minimum_quantity: customMeasure.minimum,
              increment: '1',
            });
          saved = (
            await api.post(`/api/v1/catalog/merchant/products/${savedId}/variants`, {
              sku: row.sku.trim() || undefined,
              attributes: row.attributes,
              asking_price_minor: amount,
              private_minimum_minor: floor,
              units: sellingUnits,
              expected_product_version: version,
            })
          ).data;
          version = saved.product_version;
        }
        variantIdByKey[row.key] = saved.id;
        if (row.active && (row.isDefault || !resolvedDefaultVariantId)) {
          resolvedDefaultVariantId = saved.id;
        }
        if (
          row.active &&
          units(row.stock) !==
            units(original ? available(original.on_hand_base, original.reserved_base) : '0')
        ) {
          const stock = (
            await api.post(`/api/v1/catalog/merchant/variants/${saved.id}/availability`, {
              command_id: crypto.randomUUID(),
              expected_version: saved.version,
              expected_product_version: version,
              available_quantity: row.stock,
            })
          ).data;
          version = stock.product_version;
        }
      }
      version = await savePhotos(savedId!, version, variantIdByKey);
      if (intent === 'publish' || (multipleOptions && resolvedDefaultVariantId))
        await api.patch(`/api/v1/catalog/merchant/products/${savedId}`, {
          expected_version: version,
          ...(multipleOptions && resolvedDefaultVariantId
            ? { default_variant_id: resolvedDefaultVariantId }
            : {}),
          ...(intent === 'publish' ? { state: 'published' } : {}),
        });
      await cache.invalidateQueries({ queryKey: ['catalog'] });
      notify.success(
        intent === 'publish' ? 'Product published to your store.' : 'Product saved as a draft.'
      );
      router.push('/inventory');
    } catch (error) {
      await cache.invalidateQueries({ queryKey: ['catalog'] });
      const detail = isAxiosError(error) ? error.response?.data?.detail : null;
      if (typeof detail === 'string' && detail.includes('product code'))
        setErrorField(`variant-sku-${lastIndex}`);
      setErrorMsg(
        listingError(
          detail,
          error instanceof Error && !isAxiosError(error)
            ? error.message
            : savedId
              ? 'Your draft is saved, but some changes could not be confirmed. Reload it below to continue.'
              : 'Could not confirm creation. Check your products before trying again.'
        )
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
          <h1 className={styles.pageTitle}>{isEditing ? 'Edit your product' : 'Add a product'}</h1>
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
            <h2 className={styles.cardTitle}>Product Information</h2>
            <p className={styles.cardSubtitle}>
              The things a customer needs to know, in your own words.
            </p>

            {initialProduct && !categoryTouched && (
              <p className={styles.cardSubtitle}>Current category: {initialProduct.category}</p>
            )}
            <div className={styles.formGrid}>
              <div className={`${styles.field} ${styles.fullWidth}`}>
                <label htmlFor="product-name">Product name *</label>
                <input
                  id="product-name"
                  type="text"
                  maxLength={150}
                  placeholder="e.g. Stylish Agbada or Hand-woven Basket"
                  value={name}
                  aria-invalid={errorField === 'product-name'}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </div>

              <div className={styles.field}>
                <label htmlFor="product-main-category">Category *</label>
                <CustomSelect
                  id="product-main-category"
                  label="Category"
                  aria-invalid={errorField === 'product-main-category'}
                  value={mainCategory}
                  options={[
                    { value: '', label: 'Choose a category' },
                    ...MAIN_CATEGORIES.map((category) => ({ value: category, label: category })),
                  ]}
                  onChange={handleMainCategoryChange}
                />
              </div>

              <div className={styles.field}>
                <label htmlFor="product-sub-category">Sub-category *</label>
                <CustomSelect
                  id="product-sub-category"
                  label="Subcategory"
                  value={subCategory}
                  options={[
                    { value: '', label: 'Choose a subcategory' },
                    ...(CATEGORY_TAXONOMY[mainCategory] || []).map((sub) => ({
                      value: sub,
                      label: sub,
                    })),
                  ]}
                  onChange={(value) => {
                    setCategoryTouched(true);
                    setSubCategory(value);
                  }}
                />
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
          </section>
          <section className={styles.editorCard}>
            <h2 className={styles.cardTitle}>Product Photos</h2>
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
              <div
                className={styles.uploadMeta}
                onDragOver={(e) => e.preventDefault()}
                onDrop={handlePhotoDrop}
              >
                <strong>Clear photos make a great impression.</strong>
                <p>
                  Select or drag multiple photos at once (up to 10 total), or add one by one. JPG,
                  PNG or WebP up to 8 MB each.
                </p>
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
                  {photoUploadProgress
                    ? photoUploadProgress
                    : images.length > 0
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

          <section className={styles.editorCard}>
            <h2 className={styles.cardTitle}>Pricing</h2>
            <div className={styles.field}>
              <label htmlFor="listing-selling-price">Selling Price (₦)</label>
              <input
                id="listing-selling-price"
                inputMode="decimal"
                value={shownPrice}
                aria-describedby="selling-price-help"
                aria-invalid={errorField === 'listing-selling-price'}
                onChange={(e) => {
                  if (!multipleOptions && primaryVariant.priceOverride)
                    setVariants(
                      variants.map((v) =>
                        v.key === primaryVariant.key ? { ...v, price: e.target.value } : v
                      )
                    );
                  else setSellingPrice(e.target.value);
                }}
              />
              <small id="selling-price-help">
                {priceHelp} Per {currentUnitLabel}.
              </small>
            </div>
          </section>
          <section className={styles.editorCard} id="listing-options">
            <h2 className={styles.cardTitle}>Stock Availability</h2>
            {initialProduct?.variants.some((v) => units(v.reserved_base) > BigInt(0)) && (
              <p className={styles.cardSubtitle}>
                Stock already held for orders is not included in Available Quantity. Changing it
                will not remove those holds.
              </p>
            )}
            <ListingVariations
              rows={variants}
              multiple={multipleOptions}
              onMultiple={setMultipleOptions}
              onChange={setVariants}
              onRemovePhotoAsset={(assetId) =>
                setDeletedAssetIds((prev) => (prev.includes(assetId) ? prev : [...prev, assetId]))
              }
              sellingPrice={sellingPrice}
              minimum={privateMinimum}
              negotiable={negotiable}
              unit={quantityKind === 'measure' ? baseUnit : countedUnit || 'item'}
              errorField={errorField}
            />
          </section>

          {/* Section 04: Negotiation & Boundaries */}
          <section className={styles.editorCard}>
            <h2 className={styles.cardTitle}>Negotiation</h2>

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
                    Your lowest selling price (₦, per {currentUnitLabel})
                  </label>
                  <input
                    id="private-min"
                    type="number"
                    step="0.01"
                    min="0.01"
                    placeholder="e.g. 2000"
                    value={
                      !multipleOptions && primaryVariant.minimumOverride
                        ? primaryVariant.minimum
                        : privateMinimum
                    }
                    onChange={(e) => {
                      if (!multipleOptions && primaryVariant.minimumOverride)
                        setVariants(
                          variants.map((v) =>
                            v.key === primaryVariant.key ? { ...v, minimum: e.target.value } : v
                          )
                        );
                      else setPrivateMinimum(e.target.value);
                    }}
                    aria-invalid={errorField === 'private-min'}
                    required
                  />
                  <small>
                    Only you and Marts can see this. It must not exceed the selling price. Each
                    product option can have its own minimum.
                  </small>
                </div>

                <div className={styles.infoBox}>
                  Marts uses your store’s negotiation style. Product options use this minimum unless
                  you set their own.
                </div>
              </div>
            )}
          </section>

          {/* Section 02: Quantity Kind */}
          <details className={styles.editorCard}>
            <summary className={styles.cardTitle}>Advanced Settings</summary>
            <p className={styles.cardSubtitle}>
              Optional product codes, selling units and measures.
            </p>
            <p className={styles.cardSubtitle}>
              One item, a pair, a kilogram or your own clearly defined measure.
            </p>

            <h3 className={styles.cardTitle}>Product codes</h3>
            <p className={styles.cardSubtitle}>
              Codes are created for you. Add your own only if you already use them.
            </p>
            {variants.map(
              (row, index) =>
                row.active && (
                  <div className={styles.field} key={row.key}>
                    <label htmlFor={`variant-sku-${index}`}>
                      Product Code (Optional)
                      {multipleOptions ? ` — ${row.name || 'New option'}` : ''}
                    </label>
                    <input
                      id={`variant-sku-${index}`}
                      maxLength={80}
                      value={row.sku}
                      placeholder={
                        row.id ? 'Leave unchanged to keep this code' : 'Created automatically'
                      }
                      onChange={(e) =>
                        setVariants(
                          variants.map((v) =>
                            v.key === row.key ? { ...v, sku: e.target.value } : v
                          )
                        )
                      }
                      aria-describedby={`code-help-${index}`}
                      aria-invalid={errorField === `variant-sku-${index}`}
                    />
                    <small id={`code-help-${index}`}>{codeHelp}</small>
                  </div>
                )
            )}
            <h3 className={styles.cardTitle}>How this product is sold</h3>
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
                      ? 'The selling unit cannot be changed after the product is created.'
                      : 'Display name shown to buyers after the price.'}
                  </small>
                </div>
              </div>
            ) : (
              <div>
                <div className={styles.formGrid}>
                  <div className={styles.field}>
                    <label htmlFor="base-unit">Stock is measured in</label>
                    <CustomSelect
                      id="base-unit"
                      label="Stock is measured in"
                      value={baseUnit}
                      disabled={isEditing}
                      onChange={(value) => setBaseUnit(value)}
                      options={[
                        { value: 'kg', label: 'kg (Kilogram)' },
                        { value: 'L', label: 'L (Liter)' },
                        { value: 'm', label: 'm (Meter)' },
                      ]}
                    />
                  </div>

                  <div className={styles.field}>
                    <label htmlFor="price-basis">Quantity covered by this price</label>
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
                    <label htmlFor="increment-qty">Customers can order in steps of</label>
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
                  For example, a minimum of 0.5 kg with steps of 0.5 kg lets customers buy 0.5 kg, 1
                  kg or 1.5 kg. Enter the exact amounts you sell.
                </div>

                {!isEditing && (
                  <details className={styles.customMeasure} open={hasCustomMeasure}>
                    <summary onClick={() => setHasCustomMeasure(!hasCustomMeasure)}>
                      Add your own selling measure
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
                        <label htmlFor="conversion-rate">
                          How much {baseUnit} does one measure hold?
                        </label>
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
          </details>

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
              <div className={styles.checkIcon} aria-hidden="true">
                •
              </div>
              <span>A useful name and description</span>
            </div>
            <div className={styles.checkItem}>
              <div className={styles.checkIcon} aria-hidden="true">
                •
              </div>
              <span>Optional product photos</span>
            </div>
            <div className={styles.checkItem}>
              <div className={styles.checkIcon} aria-hidden="true">
                •
              </div>
              <span>Clear prices and available quantities</span>
            </div>
            <div className={styles.checkItem}>
              <div className={styles.checkIcon} aria-hidden="true">
                •
              </div>
              <span>Private minimum if negotiable</span>
            </div>
            <div className={styles.checkItem}>
              <div className={styles.checkIcon} aria-hidden="true">
                •
              </div>
              <span>Out-of-stock items cannot be purchased</span>
            </div>
          </section>
        </aside>
      </div>
    </div>
  );
}
