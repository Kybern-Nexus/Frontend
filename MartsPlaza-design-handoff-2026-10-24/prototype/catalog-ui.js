let inventoryFilter = 'All',
  inventorySearch = '';
function catalogVariantRow(v, i, p) {
  const sku = v.sku || `${p?.id || 'NEW'}-${i + 1}`;
  return `<div class="variant-edit-row catalog-variant" data-variant-row><label class="field">SKU<input name="v-sku" value="${esc(sku)}" maxlength="80" required ${p ? 'readonly' : ''}><small>${p ? 'SKU is fixed after creation.' : 'Unique within this product.'}</small></label><label class="field">Option / variant<input name="v-name" value="${esc(v.name)}" maxlength="200" required></label><label class="field">Selling price (₦)<input name="v-price" type="number" min="0.01" step="0.01" value="${v.price}" required></label><label class="field">On hand<input name="v-stock" type="number" value="${v.stock}" readonly><small>Change stock from inventory.</small></label>${p ? '<span class="caption">Saved variant</span>' : `<button type="button" class="icon-btn" data-action="remove-variant" aria-label="Remove variant ${i + 1}">${icon('close')}</button>`}</div>`;
}
function catalogVariants(p) {
  return p.variantDetails?.length
    ? p.variantDetails
    : p.variants.map((name, i) => ({
        name,
        sku: `${p.id}-${i + 1}`,
        price: p.price,
        stock: i === 0 ? p.stock : 0,
      }));
}
function inventory() {
  const all = state.products.filter((p) => p.store === 1),
    items = all.filter(
      (p) =>
        (inventoryFilter === 'All' ||
          (inventoryFilter === 'Low stock'
            ? catalogVariants(p).some((v) => v.stock < 5)
            : (p.status || 'published') === inventoryFilter.toLowerCase())) &&
        `${p.name} ${catalogVariants(p)
          .map((v) => v.sku)
          .join(' ')}`
          .toLowerCase()
          .includes(inventorySearch.toLowerCase())
    );
  return workspace(
    `<div class="page-top"><div><span class="eyebrow">YOUR SHELVES, ONLINE</span><h1>Products & inventory</h1><p class="subheading">Keep every product, option and stock movement in view.</p></div>${button(icon('plus') + ' Add product', 'add-product')}</div><div class="inventory-summary">${[
      ['Products', all.length],
      ['Published', all.filter((p) => published(p)).length],
      ['Drafts', all.filter((p) => p.status === 'draft').length],
      ['Low-stock variants', all.flatMap(catalogVariants).filter((v) => v.stock < 5).length],
    ]
      .map(([label, value]) => `<div><span>${label}</span><strong>${value}</strong></div>`)
      .join(
        ''
      )}</div><section class="card"><div class="inventory-tools"><nav class="inventory-tabs" aria-label="Inventory filters">${['All', 'Published', 'Draft', 'Archived', 'Low stock'].map((label) => `<button data-action="inventory-filter" data-value="${label}" aria-pressed="${inventoryFilter === label}" class="${inventoryFilter === label ? 'active' : ''}">${label}</button>`).join('')}</nav><form id="inventory-search" class="inventory-search"><input name="query" aria-label="Search products or SKUs" value="${esc(inventorySearch)}" placeholder="Search product or SKU"><button class="btn secondary small">Search</button></form></div><div class="catalog-list">${
      items
        .map(
          (p) =>
            `<article class="catalog-product"><div class="catalog-product-head">${image(p)}<div class="grow"><a href="#product-editor/${p.id}"><h3>${esc(p.name)}</h3></a><div class="flex">${pill(p.status || 'published', p.status === 'draft' ? 'orange' : '')}${pill(p.negotiable ? 'Negotiable' : 'Fixed price')}${pill(p.kind === 'measured' ? 'Measured goods' : 'Counted items')}</div></div><strong>${money(p.price)}</strong></div><details><summary>${catalogVariants(p).length} variant${catalogVariants(p).length === 1 ? '' : 's'} · View stock by SKU</summary><div class="inventory-variants">${catalogVariants(
              p
            )
              .map(
                (v) =>
                  `<div><span><strong>${esc(v.name)}</strong><small>SKU ${esc(v.sku)}</small></span><span>${v.stock} ${esc(p.unit)} on hand<br><small>${v.reserved || 0} reserved · ${Math.max(0, v.stock - (v.reserved || 0))} available</small></span><strong>${money(v.price)}</strong></div>`
              )
              .join(
                ''
              )}</div></details><div class="catalog-actions"><a class="text-link" href="#product-editor/${p.id}">Edit product</a><button class="text-link" data-action="adjust-stock" data-id="${p.id}">Record stock movement</button>${p.status === 'archived' ? '' : `<button class="text-link" data-action="catalog-archive" data-id="${p.id}">Archive</button>`}</div></article>`
        )
        .join('') ||
      '<div class="inventory-empty"><h3>No products match this view.</h3><p>Try another filter or add your first product.</p><button class="btn secondary" data-action="inventory-clear">Show all products</button></div>'
    }</div></section><section class="card section-gap"><h2>Stock movement history</h2><p class="caption">External sales update stock without creating a MartsPlaza payment or commission.</p>${
      state.stockHistory.length
        ? state.stockHistory
            .slice(-15)
            .reverse()
            .map(
              (h) =>
                `<div class="notice-row">${icon('box')}<div><strong>${esc(h.product)} · ${h.delta > 0 ? '+' : ''}${h.delta} ${esc(h.unit || '')}</strong><p>${esc(h.variant || '')} · ${esc(h.reason)} · ${date(h.at)}</p></div></div>`
            )
            .join('')
        : '<p class="caption" style="margin-top:18px">Your restocks, external sales, damage and corrections will appear here.</p>'
    }</section>`
  );
}
function catalogStockModal(id) {
  const p = product(id);
  modal(
    'Record a stock movement',
    `<form id="catalog-stock-form" data-id="${id}" class="stack"><p>${esc(p.name)} · Stock movements are recorded against a specific variant.</p><label class="field">Variant / SKU<select name="variant">${catalogVariants(
      p
    )
      .map(
        (v, i) =>
          `<option value="${i}">${esc(v.sku)} · ${esc(v.name)} · ${v.stock} ${esc(p.unit)} on hand</option>`
      )
      .join(
        ''
      )}</select></label><label class="field">Movement type<select name="kind"><option value="restock">Restock</option><option value="external_sale">External sale</option><option value="damage">Damage / loss</option><option value="correction">Signed correction</option></select></label><label class="field">Quantity in ${esc(p.unit)}<input name="quantity" type="text" inputmode="decimal" required value="1"><small>Use exact decimals, up to six places. Only corrections accept a negative quantity. Counted stock must use whole items.</small></label><label class="field">Reason<input name="reason" required maxlength="500" placeholder="e.g. New stock received"></label><div class="info-box">Reserved stock stays protected. An external sale records stock only; it creates no platform payment.</div><p id="stock-error" role="alert" class="inline-error"></p><button class="btn full">Record sample movement</button></form>`
  );
}
document.addEventListener('change', (e) => {
  if (e.target.name === 'negotiable' && e.target.form?.id === 'advanced-product-form') {
    document
      .querySelectorAll('.private-pricing')
      .forEach((el) => el.classList.toggle('hidden', !e.target.checked));
    e.target.form.elements['private-minimum'].disabled = !e.target.checked;
  }
});
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-action]');
  if (!b) return;
  switch (b.dataset.action) {
    case 'inventory-filter':
      inventoryFilter = b.dataset.value;
      render();
      break;
    case 'inventory-clear':
      inventoryFilter = 'All';
      inventorySearch = '';
      render();
      break;
    case 'catalog-archive':
      modal(
        'Archive this product?',
        `<p>The product will disappear from discovery and your storefront. Its inventory history stays available.</p>`,
        button('Keep product', 'close', 'secondary') +
          button('Archive product', 'catalog-confirm-archive', 'danger', b.dataset.id)
      );
      break;
    case 'catalog-confirm-archive':
      product(b.dataset.id).status = 'archived';
      persist();
      closeModal();
      render();
      break;
  }
});
document.addEventListener('submit', (e) => {
  const f = e.target,
    d = new FormData(f);
  if (f.id === 'inventory-search') {
    e.preventDefault();
    inventorySearch = String(d.get('query')).trim();
    render();
  }
  if (f.id === 'catalog-stock-form') {
    e.preventDefault();
    try {
      const p = product(f.dataset.id),
        variants = catalogVariants(p),
        v = variants[Number(d.get('variant'))],
        text = String(d.get('quantity')),
        kind = d.get('kind');
      if (!/^-?(0|[1-9][0-9]*)(\.[0-9]{1,6})?$/.test(text) || Math.abs(Number(text)) > 1e12)
        throw Error('Use an exact quantity up to six decimal places, within the supported range.');
      const q = Number(text);
      if (!q || (kind !== 'correction' && q < 0))
        throw Error('Use a positive quantity, or a signed nonzero correction.');
      if (p.kind !== 'measured' && !Number.isInteger(q))
        throw Error('Counted stock requires whole items.');
      const delta = ['external_sale', 'damage'].includes(kind) ? -q : q;
      const balance = Math.round((v.stock + delta) * 1e6) / 1e6;
      if (balance < (v.reserved || 0))
        throw Error('Insufficient unreserved stock. Check the variant and quantity.');
      if (balance > 1e12) throw Error('Stock exceeds the supported range.');
      v.stock = balance;
      v.version = (v.version || 1) + 1;
      p.variantDetails = variants;
      p.stock = variants[0].stock;
      p.version = (p.version || 1) + 1;
      state.stockHistory.push({
        product: p.name,
        variant: v.sku,
        unit: p.unit,
        delta,
        reason: kind + ': ' + String(d.get('reason')).trim(),
        at: Date.now(),
      });
      persist();
      closeModal();
      render();
      toast('Sample stock movement recorded.');
    } catch (error) {
      $('#stock-error').textContent = error.message;
    }
  }
});
function prepareCatalogEditor() {
  if (route[0] !== 'product-editor') return;
  const form = $('#advanced-product-form');
  if (!form) return;
  const p = product(form.dataset.id),
    neg = form.elements.negotiable.checked;
  document
    .querySelectorAll('.private-pricing')
    .forEach((el) => el.classList.toggle('hidden', !neg));
  form.elements['private-minimum'].disabled = !neg;
  if (p) {
    for (const name of ['kind', 'base-unit']) {
      const controls = [...form.querySelectorAll(`[name="${name}"]`)];
      const value =
        name === 'kind'
          ? p.kind === 'measured'
            ? 'measured'
            : 'counted'
          : form.elements['base-unit'].value;
      controls.forEach((el) => (el.disabled = true));
      const hidden = document.createElement('input');
      hidden.type = 'hidden';
      hidden.name = name;
      hidden.value = value;
      form.append(hidden);
    }
    for (const name of [
      'unit',
      'price-basis',
      'minimum-qty',
      'increment',
      'measure-name',
      'conversion',
      'measure-description',
      'custom-min',
    ])
      if (form.elements[name]) form.elements[name].readOnly = true;
    const note = document.createElement('p');
    note.className = 'info-box';
    note.textContent =
      'Existing quantity kind, price basis and selling-unit conversions stay fixed. Create a new product for a different stock basis.';
    form.querySelector('#measured-fields').before(note);
  }
  const version = document.createElement('input');
  version.type = 'hidden';
  version.name = 'expected_version';
  version.value = p?.version || 1;
  form.append(version);
}
function catalogCreatePayload(p) {
  return {
    name: p.name,
    category: p.category,
    description: p.description || '',
    attributes: {},
    currency: 'NGN',
    quantity_kind: p.kind === 'measured' ? 'measure' : 'count',
    base_unit: p.unit,
    price_basis_quantity: String(p.measurement?.basis || '1'),
    asking_price_minor: Math.round(p.price * 100),
    private_minimum_minor: p.negotiable
      ? Math.round(state.productPrivate[p.id].minimum * 100)
      : null,
    negotiable: p.negotiable,
  };
}
function catalogVariantPayload(p, v) {
  const units = [
    {
      name: p.unit,
      description: '',
      base_units_per_unit: '1',
      minimum_quantity: String(p.measurement?.minimum || '1'),
      increment: String(p.measurement?.increment || '1'),
    },
  ];
  const custom = p.measurement?.custom;
  if (custom)
    units.push({
      name: custom.name,
      description: custom.description,
      base_units_per_unit: String(custom.conversion),
      minimum_quantity: String(custom.minimum),
      increment: String(custom.minimum),
    });
  return {
    sku: v.sku,
    attributes: { option: v.name },
    asking_price_minor: Math.round(v.price * 100),
    units,
  };
}
