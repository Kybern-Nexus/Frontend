'use client';
import { useState } from 'react';
import { InlineAlert } from '@/components/ui/inline-alert';
import CustomSelect from '@/components/ui/customSelect';
import {
  combinations,
  freshVariation,
  priceHelp,
  stockHelp,
  variationHelp,
  type ListingVariant,
} from '@/lib/listing';
import styles from './ProductEditor.module.css';

type Props = {
  rows: ListingVariant[];
  multiple: boolean;
  onMultiple: (value: boolean) => void;
  onChange: (rows: ListingVariant[]) => void;
  onRemovePhotoAsset?: (assetId: string) => void;
  sellingPrice: string;
  minimum: string;
  negotiable: boolean;
  unit: string;
  errorField: string;
};
export default function ListingVariations({
  rows,
  multiple,
  onMultiple,
  onChange,
  onRemovePhotoAsset,
  sellingPrice,
  minimum,
  negotiable,
  unit,
  errorField,
}: Props) {
  const [groups, setGroups] = useState([{ key: 'g-0', name: '', values: '' }]);
  const [message, setMessage] = useState('');
  const [messageError, setMessageError] = useState(false);
  const [collapsing, setCollapsing] = useState(false);
  const [keep, setKeep] = useState('');
  const active = rows.filter((v) => v.active);
  const update = (key: string, values: Partial<ListingVariant>) =>
    onChange(rows.map((v) => (v.key === key ? { ...v, ...values } : v)));
  function choose(value: boolean) {
    if (!value && active.length > 1) {
      setCollapsing(true);
      return;
    }
    setCollapsing(false);
    onMultiple(value);
  }
  function generate() {
    try {
      const options = combinations(groups);
      const newRows: ListingVariant[] = [];
      for (const attributes of options) {
        if (
          rows.some((v) =>
            Object.entries(attributes)
              .filter(([k]) => k !== 'option')
              .every(
                ([k, val]) =>
                  Object.entries(v.attributes)
                    .find(([name]) => name.toLowerCase() === k)?.[1]
                    ?.toLowerCase() === val.toLowerCase()
              )
          )
        )
          continue;
        newRows.push({
          ...freshVariation(crypto.randomUUID()),
          name: attributes.option,
          attributes,
          price: sellingPrice,
        });
      }
      const keepRows = rows.filter(
        (v) =>
          !(
            newRows.length &&
            rows.length === 1 &&
            v.key === 'new-default' &&
            !v.id &&
            v.name === 'Default' &&
            v.stock === '0' &&
            !v.sku &&
            !v.priceOverride &&
            !v.minimumOverride
          )
      );
      onChange([...keepRows, ...newRows]);
      setMessageError(false);
      setMessage(`${newRows.length} new product options added. Existing options are kept.`);
    } catch (error) {
      setMessageError(true);
      setMessage(error instanceof Error ? error.message : 'Check your option names and choices.');
    }
  }
  return (
    <>
      <fieldset className={styles.optionsQuestion}>
        <legend>Does your product come in different options?</legend>
        <p id="options-help" className={styles.cardSubtitle}>
          Examples: Different colours, sizes, flavours or styles.
        </p>
        <label>
          <input
            type="radio"
            name="product-options"
            checked={!multiple && !collapsing}
            onChange={() => choose(false)}
            aria-describedby="options-help"
          />
          No, my product has only one option.
        </label>
        <label>
          <input
            type="radio"
            name="product-options"
            checked={multiple || collapsing}
            onChange={() => choose(true)}
            aria-describedby="options-help"
          />
          Yes, my product has different options.
        </label>
      </fieldset>
      {collapsing && (
        <div className={styles.infoBox}>
          <p>
            Choose the option to keep. Other options will be hidden from new purchases. Existing
            orders and stock history will be kept.
          </p>
          <CustomSelect
            label="Product variation to keep"
            value={keep}
            onChange={setKeep}
            options={[
              { value: '', label: 'Choose an option' },
              ...active.map((v) => ({ value: v.key, label: v.name })),
            ]}
          />
          <button
            type="button"
            className={styles.btnSecondary}
            disabled={!keep}
            onClick={() => {
              onChange(rows.map((v) => ({ ...v, active: v.key === keep })));
              setCollapsing(false);
              onMultiple(false);
            }}
          >
            Keep selected option
          </button>
          <button
            type="button"
            className={styles.btnSecondary}
            onClick={() => setCollapsing(false)}
          >
            Keep different options
          </button>
        </div>
      )}
      {multiple && (
        <>
          <h3 className={styles.cardTitle}>Product Variations</h3>
          <p className={styles.cardSubtitle}>{variationHelp}</p>
          <details className={styles.customMeasure}>
            <summary>Create colour, size or flavour combinations</summary>
            <p className={styles.cardSubtitle}>
              Separate choices with commas. Only missing combinations are added; remove options you
              do not sell below.
            </p>
            {groups.map((group, index) => (
              <div className={styles.optionGroup} key={group.key}>
                <label>
                  Option name
                  <input
                    value={group.name}
                    maxLength={60}
                    placeholder="Colour"
                    onChange={(e) =>
                      setGroups(
                        groups.map((g) =>
                          g.key === group.key ? { ...g, name: e.target.value } : g
                        )
                      )
                    }
                  />
                </label>
                <label>
                  Choices
                  <input
                    value={group.values}
                    placeholder="Black, White, Red"
                    onChange={(e) =>
                      setGroups(
                        groups.map((g) =>
                          g.key === group.key ? { ...g, values: e.target.value } : g
                        )
                      )
                    }
                  />
                </label>
                <button
                  type="button"
                  className={styles.btnSecondary}
                  aria-label={`Remove option group ${index + 1}`}
                  onClick={() => setGroups(groups.filter((g) => g.key !== group.key))}
                >
                  Remove group
                </button>
              </div>
            ))}
            <div className={styles.listingActions}>
              <button
                type="button"
                className={styles.btnSecondary}
                onClick={() =>
                  setGroups([...groups, { key: crypto.randomUUID(), name: '', values: '' }])
                }
              >
                Add another option type
              </button>
              <button type="button" className={styles.btnSecondary} onClick={generate}>
                Create combinations
              </button>
            </div>
            {message && (
              <InlineAlert variant={messageError ? 'error' : 'success'}>{message}</InlineAlert>
            )}
          </details>
        </>
      )}
      <div className={styles.variantRows}>
        {active.map((v) => {
          const index = rows.findIndex((r) => r.key === v.key);
          return (
            <fieldset key={v.key} className={styles.listingOption}>
              {multiple && <legend>{v.name || 'New product option'}</legend>}
              {multiple && (
                <div className={styles.field}>
                  <label htmlFor={`variant-name-${index}`}>Product Variation</label>
                  <input
                    id={`variant-name-${index}`}
                    maxLength={200}
                    value={v.name}
                    aria-invalid={errorField === `variant-name-${index}`}
                    onChange={(e) =>
                      update(v.key, {
                        name: e.target.value,
                        attributes: { ...v.attributes, option: e.target.value },
                      })
                    }
                    placeholder="e.g. Black / Small"
                  />
                </div>
              )}
              {multiple && (
                <div className={styles.field}>
                  <label>
                    <input
                      type="checkbox"
                      checked={!v.priceOverride}
                      onChange={(e) =>
                        update(v.key, {
                          priceOverride: !e.target.checked,
                          price: v.price || sellingPrice,
                        })
                      }
                    />
                    Use the product selling price
                  </label>
                  {v.priceOverride ? (
                    <>
                      <label htmlFor={`variant-price-${index}`}>Selling Price (₦)</label>
                      <input
                        id={`variant-price-${index}`}
                        inputMode="decimal"
                        value={v.price}
                        onChange={(e) => update(v.key, { price: e.target.value })}
                        aria-describedby={`price-help-${index}`}
                        aria-invalid={errorField === `variant-price-${index}`}
                      />
                      <small id={`price-help-${index}`}>{priceHelp}</small>
                    </>
                  ) : (
                    <p>Selling price: ₦{sellingPrice || '—'}</p>
                  )}
                </div>
              )}
              <div className={styles.field}>
                <label htmlFor={`variant-stock-${index}`}>Available Quantity</label>
                <input
                  id={`variant-stock-${index}`}
                  inputMode="decimal"
                  value={v.stock}
                  onChange={(e) => update(v.key, { stock: e.target.value })}
                  aria-describedby={`stock-help-${index}`}
                  aria-invalid={errorField === `variant-stock-${index}`}
                />
                <small id={`stock-help-${index}`}>
                  {stockHelp} ({unit})
                </small>
                {v.stock === '0' && (
                  <small>Out of stock. Customers cannot buy this option until you add stock.</small>
                )}
              </div>
              {multiple && negotiable && (
                <details className={styles.customMeasure} open={v.minimumOverride || undefined}>
                  <summary>Negotiation settings for this option</summary>
                  <label>
                    <input
                      type="checkbox"
                      checked={!v.minimumOverride}
                      onChange={(e) =>
                        update(v.key, {
                          minimumOverride: !e.target.checked,
                          minimum: v.minimum || minimum,
                        })
                      }
                    />
                    Use the product minimum price
                  </label>
                  {v.minimumOverride && (
                    <div className={styles.field}>
                      <label htmlFor={`variant-minimum-${index}`}>
                        Your lowest selling price (₦)
                      </label>
                      <input
                        id={`variant-minimum-${index}`}
                        inputMode="decimal"
                        value={v.minimum}
                        onChange={(e) => update(v.key, { minimum: e.target.value })}
                        aria-invalid={errorField === `variant-minimum-${index}`}
                      />
                      <small>
                        Only you and Marts can see this. It must not exceed this option’s selling
                        price.
                      </small>
                    </div>
                  )}
                </details>
              )}
              {multiple && (
                <div className={styles.field}>
                  <label className="inline-flex items-center gap-2 text-xs font-semibold text-[var(--orange)] cursor-pointer">
                    <input
                      type="radio"
                      name="featured-home-variant"
                      checked={Boolean(v.isDefault)}
                      onChange={() =>
                        onChange(rows.map((r) => ({ ...r, isDefault: r.key === v.key })))
                      }
                    />
                    Featured on home feed (shown first to shoppers)
                  </label>
                </div>
              )}
              {multiple && (
                <div className={styles.field}>
                  <span className="block text-xs font-semibold text-[var(--ink)] mb-1">
                    Option photos ({(v.photos ?? []).length}/5 — first photo is cover)
                  </span>
                  <div className="flex flex-wrap items-center gap-2">
                    {(v.photos ?? []).map((photo, pIdx) => (
                      <div
                        key={photo.id ?? `${v.key}-p-${pIdx}`}
                        className="relative w-16 h-16 rounded-lg overflow-hidden border border-[var(--line)] bg-[var(--paper)]"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={photo.url}
                          alt={`${v.name || 'Variant'} photo ${pIdx + 1}`}
                          className="w-full h-full object-cover"
                        />
                        {pIdx === 0 && (
                          <span className="absolute bottom-0.5 left-0.5 px-1 py-0.2 bg-[var(--orange)] text-white text-[9px] font-bold rounded">
                            Cover
                          </span>
                        )}
                        <button
                          type="button"
                          aria-label={`Remove photo ${pIdx + 1} for ${v.name || 'option'}`}
                          onClick={() => {
                            if (photo.id) onRemovePhotoAsset?.(photo.id);
                            else if (photo.url.startsWith('blob:')) URL.revokeObjectURL(photo.url);
                            update(v.key, {
                              photos: (v.photos ?? []).filter((_, i) => i !== pIdx),
                            });
                          }}
                          className="absolute top-0.5 right-0.5 w-4 h-4 rounded-full bg-black/70 text-white text-[10px] leading-none flex items-center justify-center cursor-pointer"
                        >
                          ×
                        </button>
                      </div>
                    ))}
                    {(v.photos ?? []).length < 5 && (
                      <label className="w-16 h-16 rounded-lg border border-dashed border-[var(--orange)] flex flex-col items-center justify-center text-[10px] font-semibold text-[var(--orange)] cursor-pointer hover:bg-[var(--peach)]/40">
                        <span>+ Photo</span>
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          multiple
                          className="sr-only"
                          onChange={(e) => {
                            const files = Array.from(e.target.files ?? []);
                            e.target.value = '';
                            if (!files.length) return;
                            const existing = v.photos ?? [];
                            const remaining = Math.max(0, 5 - existing.length);
                            const added = files.slice(0, remaining).map((file) => ({
                              url: URL.createObjectURL(file),
                              file,
                            }));
                            update(v.key, { photos: [...existing, ...added] });
                          }}
                        />
                      </label>
                    )}
                  </div>
                </div>
              )}
              {multiple && (
                <button
                  type="button"
                  className={styles.btnSecondary}
                  disabled={active.length === 1}
                  onClick={() =>
                    onChange(
                      v.id
                        ? rows.map((r) => (r.key === v.key ? { ...r, active: false } : r))
                        : rows.filter((r) => r.key !== v.key)
                    )
                  }
                >
                  Remove {v.name || 'option'}
                </button>
              )}
            </fieldset>
          );
        })}
      </div>
      {multiple && (
        <button
          type="button"
          className={styles.addVariantBtn}
          onClick={() =>
            onChange([
              ...rows,
              {
                ...freshVariation(crypto.randomUUID()),
                name: '',
                attributes: {},
                price: sellingPrice,
              },
            ])
          }
        >
          + Add a product variation
        </button>
      )}
      {rows.some((v) => !v.active) && (
        <details className={styles.customMeasure}>
          <summary>Hidden product variations</summary>
          {rows
            .filter((v) => !v.active)
            .map((v) => (
              <p key={v.key}>
                {v.name}{' '}
                <button
                  type="button"
                  className={styles.btnSecondary}
                  onClick={() => {
                    update(v.key, { active: true });
                    onMultiple(true);
                  }}
                >
                  Restore {v.name}
                </button>
              </p>
            ))}
        </details>
      )}
    </>
  );
}
