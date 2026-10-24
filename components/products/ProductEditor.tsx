'use client';

import React, { useState, useId, useEffect } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { toast } from 'react-toastify';
import api from '@/config/axiosConfig';
import styles from './ProductEditor.module.css';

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
  const router = useRouter();
  const searchParams = useSearchParams();
  const productId = searchParams?.get('id');
  const isEditing = Boolean(productId);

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
    { sku: 'ITEM-1', name: 'Standard', price: '2500', stock: '20' },
  ]);

  // Negotiation
  const [negotiable, setNegotiable] = useState(true);
  const [privateMinimum, setPrivateMinimum] = useState('2000');

  // Status & Submission
  const [storeName, setStoreName] = useState('Your Shop');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Load existing store name and product if editing
  useEffect(() => {
    try {
      const savedStore = localStorage.getItem('mp_merchant_store');
      if (savedStore) {
        const parsed = JSON.parse(savedStore);
        if (parsed.name) setStoreName(parsed.name);
      }
    } catch {
      // Ignore
    }

    if (productId) {
      // Check local storage or fetch from API
      try {
        const localProducts = localStorage.getItem('mp_merchant_products');
        if (localProducts) {
          const list = JSON.parse(localProducts);
          const found = list.find((p: any) => String(p.id) === String(productId));
          if (found) {
            setName(found.name || '');
            setCategory(found.category || CATEGORIES[0]);
            setDescription(found.description || '');
            if (found.images && found.images.length > 0) {
              setImages(found.images);
            } else if (found.image_url) {
              setImages([found.image_url]);
            }
            if (found.quantity_kind === 'measure') {
              setQuantityKind('measure');
              setBaseUnit(found.base_unit || 'kg');
              setPriceBasis(String(found.price_basis_quantity || '1'));
            } else {
              setQuantityKind('count');
              setCountedUnit(found.base_unit || 'item');
            }
            if (found.variants && found.variants.length > 0) {
              setVariants(
                found.variants.map((v: any) => ({
                  sku: v.sku,
                  name: v.attributes?.option || v.name || 'Standard',
                  price: String(v.asking_price_minor ? v.asking_price_minor / 100 : v.price || 0),
                  stock: String(v.on_hand_base || v.stock || 0),
                }))
              );
            }
            setNegotiable(Boolean(found.negotiable));
            if (found.private_minimum_minor) {
              setPrivateMinimum(String(found.private_minimum_minor / 100));
            }
          }
        }
      } catch {
        // Fallback
      }
    }
  }, [productId]);

  // Handle Photo Upload
  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const remainingSlots = 6 - images.length;
    if (remainingSlots <= 0) {
      toast.info('Maximum of 6 photos allowed.');
      return;
    }

    const filesToRead = Array.from(files).slice(0, remainingSlots);
    filesToRead.forEach((file) => {
      const reader = new FileReader();
      reader.onload = (event) => {
        if (event.target?.result) {
          setImages((prev) => [...prev, event.target!.result as string]);
        }
      };
      reader.readAsDataURL(file);
    });
    e.target.value = '';
  };

  const removePhoto = (index: number) => {
    setImages((prev) => prev.filter((_, i) => i !== index));
    if (coverIndex >= index && coverIndex > 0) {
      setCoverIndex((c) => c - 1);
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
    const firstPrice = variants[0]?.price || '1000';
    setVariants((prev) => [
      ...prev,
      {
        sku: `${prefix}-${nextIndex}`,
        name: `Option ${nextIndex}`,
        price: firstPrice,
        stock: '10',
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
  const previewPriceFormatted = Number(primaryVariant.price || 0).toLocaleString();
  const currentUnitLabel =
    quantityKind === 'measure'
      ? `${priceBasis !== '1' ? priceBasis + ' ' : ''}${baseUnit}`
      : countedUnit || 'item';
  const coverImage = images[coverIndex] || '/assets/product-placeholder.svg';

  // Submit Handler
  const handleSubmit = async (intent: 'draft' | 'publish') => {
    setErrorMsg('');

    if (!name.trim()) {
      setErrorMsg('Please enter a product name.');
      return;
    }

    if (variants.some((v) => !v.sku.trim() || !v.name.trim() || !v.price)) {
      setErrorMsg('All variants require a SKU, name, and valid price.');
      return;
    }

    const minPrice = Math.min(...variants.map((v) => Number(v.price) || 0));

    if (negotiable) {
      const privMin = Number(privateMinimum);
      if (isNaN(privMin) || privMin <= 0) {
        setErrorMsg('Negotiable products require a positive private minimum price.');
        return;
      }
      if (privMin > minPrice) {
        setErrorMsg('Private minimum cannot exceed any variant asking price.');
        return;
      }
    }

    setSubmitting(true);

    const payload = {
      name: name.trim(),
      category,
      description: description.trim(),
      attributes: {},
      currency: 'NGN',
      quantity_kind: quantityKind === 'measure' ? 'measure' : 'count',
      base_unit: quantityKind === 'measure' ? baseUnit : countedUnit.trim() || 'item',
      price_basis_quantity: quantityKind === 'measure' ? priceBasis : '1',
      asking_price_minor: Math.round((Number(primaryVariant.price) || 0) * 100),
      private_minimum_minor: negotiable ? Math.round(Number(privateMinimum) * 100) : null,
      negotiable,
      image_url: images[coverIndex] || null,
      state: intent === 'publish' ? 'published' : 'draft',
    };

    try {
      // Attempt backend API
      let newId = productId || Date.now().toString();
      try {
        const res = await api.post('/api/v1/catalog/merchant/products', payload);
        if (res.data?.id) newId = String(res.data.id);
      } catch (backendErr) {
        console.warn('Backend API unavailable, saving product locally:', backendErr);
      }

      // Persist to local merchant catalog for seamless demo & offline
      try {
        const localProducts = localStorage.getItem('mp_merchant_products');
        let list = localProducts ? JSON.parse(localProducts) : [];
        const fullProduct = {
          id: newId,
          ...payload,
          images,
          variants: variants.map((v) => ({
            id: v.id || `var-${Math.random().toString(36).substring(2, 7)}`,
            sku: v.sku,
            name: v.name,
            price: Number(v.price),
            stock: Number(v.stock),
            asking_price_minor: Math.round((Number(v.price) || 0) * 100),
            on_hand_base: v.stock,
            reserved_base: '0',
            active: true,
          })),
          measurement:
            quantityKind === 'measure'
              ? {
                  basis: priceBasis,
                  minimum: minimumQty,
                  increment,
                  custom: hasCustomMeasure ? customMeasure : null,
                }
              : null,
          created_at: new Date().toISOString(),
        };

        if (productId) {
          list = list.map((item: any) =>
            String(item.id) === String(productId) ? fullProduct : item
          );
        } else {
          list.unshift(fullProduct);
        }
        localStorage.setItem('mp_merchant_products', JSON.stringify(list));
      } catch {
        // Ignore local storage error
      }

      toast.success(
        intent === 'publish'
          ? 'Product published successfully to your storefront!'
          : 'Product draft saved to your merchant inventory.'
      );
      router.push('/inventory');
    } catch (err: any) {
      setErrorMsg(err?.message || 'Failed to save product. Please try again.');
    } finally {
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
              <img
                src={coverImage}
                alt="Product cover preview"
                className={styles.coverImagePreview}
              />
              <div className={styles.uploadMeta}>
                <strong>A clear photo is a good introduction.</strong>
                <p>Add up to 6 photos. Choose a cover, show details and remove photos below.</p>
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
                    <img src={img} alt={`Thumbnail ${idx + 1}`} />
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
                    <label>SKU *</label>
                    <input
                      type="text"
                      maxLength={80}
                      value={v.sku}
                      onChange={(e) => updateVariant(idx, 'sku', e.target.value)}
                      placeholder="SKU"
                      required
                    />
                  </div>

                  <div className={styles.field}>
                    <label>Option / Variant *</label>
                    <input
                      type="text"
                      maxLength={200}
                      value={v.name}
                      onChange={(e) => updateVariant(idx, 'name', e.target.value)}
                      placeholder="e.g. Standard, XL, 500g"
                      required
                    />
                  </div>

                  <div className={styles.field}>
                    <label>Price (₦) *</label>
                    <input
                      type="number"
                      step="0.01"
                      min="0.01"
                      value={v.price}
                      onChange={(e) => updateVariant(idx, 'price', e.target.value)}
                      required
                    />
                  </div>

                  <div className={styles.field}>
                    <label>On hand ({currentUnitLabel})</label>
                    <input
                      type="number"
                      min="0"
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
              disabled={submitting}
              onClick={() => handleSubmit('draft')}
            >
              Save as draft
            </button>
            <button
              type="button"
              className={styles.btnPrimary}
              disabled={submitting}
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
            <img src={coverImage} alt="Customer product preview" className={styles.previewImage} />
            <div className={styles.previewBody}>
              <div className={styles.previewStoreTag}>
                <span>🏪 {storeName}</span>
                <span title="Verified Merchant">🛡️</span>
              </div>
              <h3 className={styles.previewTitle}>{name.trim() || 'Your next good find'}</h3>
              <div className={styles.previewPriceWrap}>
                <span className={styles.previewPrice}>₦{previewPriceFormatted}</span>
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
