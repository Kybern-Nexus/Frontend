'use client';

import React, { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { toast } from 'react-toastify';
import api from '@/config/axiosConfig';
import styles from './ProductEditor.module.css';
import Image from 'next/image';
import { useQuery } from '@tanstack/react-query';
import { isAxiosError } from 'axios';
import { parseFee, money } from '@/lib/fulfilment';
import { units } from '@/lib/merchant-catalog';
import ExistingProduct from './ExistingProduct';

interface VariantRow {
  id?: string;
  sku: string;
  name: string;
  price: string;
  stock: string;
}

interface CustomMeasure {
  name: string;
  conversion: string;
  description: string;
  minimum: string;
}

const CATEGORIES = [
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
  'Household goods',
  'Other goods',
];

export default function ProductEditor() {
  const params = useSearchParams();
  const id = params.get('id');
  return id ? <ExistingProduct key={id} id={id} /> : <NewProductEditor />;
}
function NewProductEditor() {
  const router = useRouter();
  const isEditing = false;
  const store = useQuery({
    queryKey: ['product-editor-store'],
    queryFn: async () => (await api.get('/api/v1/store/store')).data.data,
    retry: false,
  });
  const created = useRef<string | null>(null);
  const locked = useRef(false);
  const [partial, setPartial] = useState<string | null>(null);
  const [uncertain, setUncertain] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const preview = useRef<string | null>(null);
  useEffect(
    () => () => {
      if (preview.current) URL.revokeObjectURL(preview.current);
    },
    []
  );
  // Form State
  const [name, setName] = useState('');
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [description, setDescription] = useState('');
  const [images, setImages] = useState<string[]>([]);
  const [coverIndex, setCoverIndex] = useState(0);

  // Selling Mode
  const [quantityKind, setQuantityKind] = useState<'count' | 'measure'>('count');
  const [countedUnit, setCountedUnit] = useState('item');
  const [baseUnit, setBaseUnit] = useState('kg');
  const [priceBasis, setPriceBasis] = useState('1');
  const [minimumQty, setMinimumQty] = useState('0.5');
  const [increment, setIncrement] = useState('0.25');

  // Custom Measure
  const [hasCustomMeasure, setHasCustomMeasure] = useState(false);
  const [customMeasure, setCustomMeasure] = useState<CustomMeasure>({
    name: '',
    conversion: '',
    description: '',
    minimum: '1',
  });

  // Variants
  const [variants, setVariants] = useState<VariantRow[]>([
    { sku: '', name: 'Standard', price: '', stock: '0' },
  ]);

  // Negotiation
  const [negotiable, setNegotiable] = useState(true);
  const [privateMinimum, setPrivateMinimum] = useState('');

  // Status & Submission
  const storeName = store.data?.store_name || 'Your store';
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handlePhotoUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (
      file.size > 8 * 1024 * 1024 ||
      !['image/jpeg', 'image/png', 'image/webp'].includes(file.type)
    ) {
      setErrorMsg('Choose JPEG, PNG or WebP up to 8 MiB.');
      return;
    }
    if (preview.current) URL.revokeObjectURL(preview.current);
    const url = URL.createObjectURL(file);
    preview.current = url;
    setSelectedFile(file);
    setImages([url]);
    setCoverIndex(0);
  };
  const removePhoto = (_index: number) => {
    if (preview.current) URL.revokeObjectURL(preview.current);
    preview.current = null;
    setImages([]);
    setSelectedFile(null);
    setCoverIndex(0);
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
  const coverImage = images[coverIndex] || '/assets/product-placeholder.svg';

  function price(value: string) {
    const n = parseFee(value);
    if (n === null || n <= 0)
      throw new Error('Enter a positive price with at most two decimal places.');
    return n;
  }
  const handleSubmit = async (intent: 'draft' | 'publish') => {
    if (locked.current || created.current || uncertain || !store.data) return;
    setErrorMsg('');
    let payload;
    let variantPayloads;
    try {
      if (!name.trim() || !category.trim()) throw new Error('Enter a product name and category.');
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
        const base = quantityKind === 'measure' ? baseUnit : countedUnit.trim();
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
        category,
        description: description.trim(),
        quantity_kind: quantityKind,
        base_unit: quantityKind === 'measure' ? baseUnit : countedUnit.trim(),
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
      created.current = product.id;
      setPartial(product.id);
      for (let i = 0; i < variantPayloads.length; i++) {
        const v = (
          await api.post(
            `/api/v1/catalog/merchant/products/${product.id}/variants`,
            variantPayloads[i]
          )
        ).data;
        if (units(variants[i].stock) > BigInt(0))
          await api.post(`/api/v1/catalog/merchant/variants/${v.id}/movements`, {
            command_id: crypto.randomUUID(),
            unit_id: v.units.find((u: { name: string }) => u.name === payload.base_unit).id,
            kind: 'restock',
            quantity: variants[i].stock,
            reason: 'Opening stock',
            expected_version: v.version,
          });
      }
      if (selectedFile) {
        const form = new FormData();
        form.append('file', selectedFile);
        await api.post(`/api/v1/media/merchant/products/${product.id}`, form);
      }
      if (intent === 'publish') {
        const latest = (await api.get(`/api/v1/catalog/merchant/products/${product.id}`)).data;
        await api.patch(`/api/v1/catalog/merchant/products/${product.id}`, {
          expected_version: latest.version,
          state: 'published',
        });
      }
      toast.success(intent === 'publish' ? 'Product published.' : 'Draft saved.');
      router.replace(`/add-product?id=${product.id}`);
    } catch (error) {
      const detail = isAxiosError(error) ? error.response?.data?.detail : null;
      setErrorMsg(
        typeof detail === 'string'
          ? detail
          : created.current
            ? 'Your draft is saved, but setup is incomplete. Continue editing it below; no second product will be created.'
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
          <span className={styles.eyebrow}>Your shelf. Your way.</span>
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
                  placeholder="e.g. Fresh Yam Tubers or Hand-woven Basket"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </div>

              <div className={styles.field}>
                <label htmlFor="product-category">Category *</label>
                <select
                  id="product-category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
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
                  placeholder="Describe freshness, origin, sizing, care, or what makes it special…"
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
                unoptimized={Boolean(selectedFile)}
                src={coverImage}
                alt="Product cover preview"
                className={styles.coverImagePreview}
              />
              <div className={styles.uploadMeta}>
                <strong>A clear photo is a good introduction.</strong>
                <p>Upload one managed cover image. More product photos will be supported later.</p>
                <label className={styles.uploadBtn}>
                  <span>+</span> Add product photos
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handlePhotoUpload}
                    hidden
                  />
                </label>
                <span className={styles.photoStatus}>
                  {images.length > 0
                    ? `${images.length} photo${images.length > 1 ? 's' : ''} uploaded. First photo is the cover.`
                    : 'Photo needed before publishing.'}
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
                    onClick={() => setCoverIndex(idx)}
                    title="Click to set as cover photo"
                  >
                    <Image
                      width={640}
                      height={480}
                      unoptimized={Boolean(selectedFile)}
                      src={img}
                      alt={`Thumbnail ${idx + 1}`}
                    />
                    {coverIndex === idx && <span className={styles.coverBadge}>Cover</span>}
                    <button
                      type="button"
                      className={styles.removePhotoBtn}
                      onClick={(e) => {
                        e.stopPropagation();
                        removePhoto(idx);
                      }}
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
                    placeholder="item, pair, pack, carton…"
                    value={countedUnit}
                    onChange={(e) => setCountedUnit(e.target.value)}
                  />
                  <small>Display name shown to buyers after the price.</small>
                </div>
              </div>
            ) : (
              <div>
                <div className={styles.formGrid}>
                  <div className={styles.field}>
                    <label htmlFor="base-unit">Base stock unit</label>
                    <select
                      id="base-unit"
                      value={baseUnit}
                      onChange={(e) => setBaseUnit(e.target.value)}
                    >
                      <option value="kg">kg (Kilogram)</option>
                      <option value="L">L (Liter)</option>
                      <option value="m">m (Meter)</option>
                    </select>
                  </div>

                  <div className={styles.field}>
                    <label htmlFor="price-basis">Price basis quantity</label>
                    <input
                      id="price-basis"
                      type="number"
                      step="0.000001"
                      min="0.000001"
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
                      value={increment}
                      onChange={(e) => setIncrement(e.target.value)}
                    />
                  </div>
                </div>

                <div className={styles.infoBox}>
                  Prices are per the base-unit quantity you specify. Allowed quantities must be
                  multiples of the increment, at or above the minimum.
                </div>

                {/* Collapsible custom measure */}
                <details className={styles.customMeasure} open={hasCustomMeasure}>
                  <summary onClick={() => setHasCustomMeasure(!hasCustomMeasure)}>
                    Add a merchant-defined measure
                    <span className={styles.optionalBadge}>Optional</span>
                  </summary>
                  <p className={styles.subheading} style={{ marginTop: 8, marginBottom: 16 }}>
                    A cup, bucket or scoop needs your exact conversion. PricePal must never guess
                    it.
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
                      placeholder="e.g. Standard, XL, 500g"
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
                      onChange={(e) => updateVariant(idx, 'stock', e.target.value)}
                    />
                  </div>

                  <button
                    type="button"
                    className={styles.removeVariantBtn}
                    onClick={() => removeVariant(idx)}
                    disabled={variants.length <= 1}
                    title="Remove variant"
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

          {/* Section 04: Negotiation & PricePal */}
          <section className={styles.editorCard}>
            <div className={styles.sectionNumber}>04</div>
            <h2 className={styles.cardTitle}>Give PricePal clear boundaries.</h2>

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
            <Link href={`/add-product?id=${partial}`} className={styles.backLink}>
              Continue editing your saved draft
            </Link>
          )}
          {uncertain && (
            <p role="alert">
              The save response is uncertain. Check inventory before attempting another creation.
            </p>
          )}
          {store.isError && (
            <p role="alert">
              Could not load your store. <Link href="/create-store">Check store setup</Link>
            </p>
          )}
          {errorMsg && (
            <div className={styles.inlineError} role="alert">
              {errorMsg}
            </div>
          )}

          {/* Save Bar */}
          <div className={styles.editorSaveBar}>
            <button
              type="button"
              className={styles.btnSecondary}
              disabled={submitting || !store.data || Boolean(partial) || uncertain}
              onClick={() => handleSubmit('draft')}
            >
              Save as draft
            </button>
            <button
              type="button"
              className={styles.btnPrimary}
              disabled={submitting || !store.data || Boolean(partial) || uncertain}
              onClick={() => handleSubmit('publish')}
            >
              {submitting
                ? 'Saving…'
                : isEditing
                  ? 'Update published product →'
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
              unoptimized={Boolean(selectedFile)}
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
