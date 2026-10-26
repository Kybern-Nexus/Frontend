let lastProductDetail = null,
  zoomProduct = null,
  zoomIndex = 0;
function productDetailPhotos(p) {
  const primary = p.mediaUrl || 'assets/' + p.image;
  return p.images?.length
    ? p.images.map((x) => (typeof x === 'string' ? { src: x } : x))
    : [{ src: primary }, ...(p.id === 1 ? [{ src: primary, detail: true }] : [])];
}
function productView() {
  const p = product(route[1]);
  if (!p || !published(p)) return notFound();
  const s = store(p.store);
  if (!s || ['INACTIVE', 'SUSPENDED'].includes(s.store_status)) return notFound();
  if (lastProductDetail !== p.id) {
    lastProductDetail = p.id;
    variant = p.variants[0];
    quantity = 1;
  }
  if (p.kind === 'measured') return renderMeasured(p);
  const v = catalogVariants(p).find((v) => v.name === variant) || catalogVariants(p)[0];
  variant = v.name;
  const selected = { ...p, price: v.price, stock: v.stock };
  return productDetailLayout(selected, countedPurchase(selected));
}
function countedPurchase(p) {
  const variants = catalogVariants(product(p.id)).filter((v) => v.active !== false),
    available = availableStock(product(p.id), { variant }),
    paused = store(p.store).accepting === false;
  return `<section class="product-buy-panel"><label class="field-title">Choose your option</label><div class="variant-row product-options">${variants.map((v) => `<button class="variant ${v.name === variant ? 'selected' : ''}" data-action="product-option" data-value="${esc(v.name)}" aria-pressed="${v.name === variant}">${esc(v.name)}${v.stock <= (v.reserved || 0) ? '<small>Unavailable</small>' : ''}</button>`).join('')}</div><label class="field-title" for="product-quantity">Quantity</label><div class="product-quantity-row"><div class="quantity"><button data-action="product-quantity-step" data-delta="-1" aria-label="Decrease quantity">${icon('minus')}</button><input id="product-quantity" type="number" min="1" step="1" value="${quantity}" inputmode="numeric" aria-label="Product quantity"><button data-action="product-quantity-step" data-delta="1" aria-label="Increase quantity">${icon('plus')}</button></div>${pill(available > 0 ? 'Available' : 'Currently unavailable', available > 0 ? 'green' : '')}</div><div class="product-selection-total"><span>Selection total <small>Goods only</small></span><strong id="product-selection-total">${money(p.price * quantity)}</strong></div><p id="product-selection-error" class="inline-error" role="alert"></p><div class="purchase-actions">${p.negotiable ? `<button class="btn full" data-action="negotiate" data-id="${p.id}" ${paused || available <= 0 ? 'disabled' : ''}>${icon('chat')} Talk price with Marts</button>` : ''}<button class="btn full ${p.negotiable ? 'secondary' : ''}" data-action="add-cart" data-id="${p.id}" ${paused || available <= 0 ? 'disabled' : ''}>${icon('bag')} ${p.negotiable ? 'Add at listed price' : 'Add to bag'}</button></div><button class="text-link product-ask" data-action="feed-product-chat" data-id="${p.id}">${icon('chat')} Ask a product question</button><div class="info-box">${p.negotiable ? 'Talking price doesn’t commit you. Review an explicit deal summary before accepting.' : 'This product has a fixed price. You can still ask the store questions.'} Adding to your bag does not secure stock.</div></section>`;
}
function measuredPurchase(p) {
  const m = p.measurement;
  return `<section class="product-buy-panel"><label class="field">Choose your option<select id="measured-variant">${p.variantDetails
    .filter((v) => v.active !== false)
    .map(
      (v) =>
        `<option value="${esc(v.name)}" data-price="${v.price}" data-stock="${v.stock}">${esc(v.name)} · ${money(v.price)} per ${m.basis} ${esc(p.unit)}</option>`
    )
    .join(
      ''
    )}</select></label><div class="form-grid" style="margin-top:20px"><label class="field">Selling measure<select id="buyer-measure"><option value="base">${esc(p.unit)} · base unit</option>${m.custom ? `<option value="custom">${esc(m.custom.name)} · ${esc(m.custom.description)}</option>` : ''}</select></label><label class="field">Quantity<input id="measured-quantity" type="number" min="${m.minimum}" step="${m.increment}" value="${m.minimum}" required></label></div><div class="measure-quote" aria-live="polite"><span id="measure-conversion">${m.minimum} ${esc(p.unit)}</span><strong id="measure-total">—</strong><small id="measure-explanation">Minimum ${m.minimum} ${esc(p.unit)} · increments of ${m.increment}</small></div><p id="measure-error" role="alert" class="inline-error"></p><div class="purchase-actions"><button class="btn full" data-action="measured-add" data-id="${p.id}">Add selected quantity to bag ${icon('bag')}</button></div>${button('Ask about this product', 'ask-measured-store', 'secondary full', p.id)}<div class="info-box" style="margin-top:20px">Measures of this option share the same base stock. Your selected measure and exact conversion stay in your bag. Measured-goods negotiation remains a later prototype step.</div></section>`;
}
function productDetailLayout(p, purchase) {
  const s = store(p.store),
    photos = productDetailPhotos(p),
    related = state.products.filter((x) => x.store === p.store && published(x) && x.id !== p.id),
    available = storefrontAvailable(product(p.id));
  return `<main id="main" class="wrap product-detail-page">${breadcrumbs([['Marketplace', 'explore'], [s.name, 'store/' + s.id], [p.name]])}<div class="product-detail-layout"><section class="product-media-column"><div class="detail-gallery">${feedGallery(p)}</div><div class="product-photo-tools"><span>${photos.length > 1 ? 'Swipe or use arrows to explore photos.' : 'Merchant-supplied product photo.'}</span><button class="text-link" data-action="product-zoom" data-id="${p.id}" data-index="0">Enlarge photo ${icon('plus')}</button></div><div class="product-thumbnails">${photos.map((photo, i) => `<button data-action="product-thumbnail" data-index="${i}" aria-label="View product photo ${i + 1}"><img src="${esc(photo.src)}" alt="${photo.detail ? 'Detail crop of sample photo' : 'Product photo ' + (i + 1)}"></button>`).join('')}</div><div class="product-details-accordions"><details open><summary>Product description</summary><p>${esc(p.description || 'The merchant hasn’t added a description yet. Ask the store before ordering.')}</p></details><details><summary>Details & measurements</summary><dl><div><dt>Category</dt><dd>${esc(p.category)}</dd></div><div><dt>Sold as</dt><dd>${p.kind === 'measured' ? 'Measured goods' : 'Counted items'}</dd></div><div><dt>Price basis</dt><dd>${esc(p.kind === 'measured' ? p.measurement.basis + ' ' + p.unit : '1 ' + p.unit)}</dd></div>${Object.entries(
    p.attributes || {}
  )
    .map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`)
    .join(
      ''
    )}</dl></details><details><summary>Delivery, pickup & buyer support</summary><p>Fulfilment availability, costs and timing are confirmed at checkout. Report incorrect, damaged, defective or materially misrepresented goods from your order. Change-of-mind terms must be disclosed before purchase.</p><p>Payment and stock confirmation are separate from a conversation or adding an item to your bag.</p></details></div></section><section class="product-purchase-column"><a class="product-merchant" href="#store/${s.id}">${storeAvatar(s)}<span><strong>${esc(s.name)}</strong><small>${esc(s.location)}</small></span>${icon('chevron')}</a><div class="flex product-pricing-labels">${pill(p.category)}${pill(p.negotiable ? 'Negotiable' : 'Fixed price', p.negotiable ? 'orange' : '')}</div><h1>${esc(p.name)}</h1>${productReviewSummary(p)}<div class="product-main-price"><strong>${money(p.price)}</strong><span>per ${esc(p.kind === 'measured' ? p.measurement.basis + ' ' + p.unit : p.unit)}</span></div><p class="product-price-note">Listed price · Delivery or collection costs confirmed separately.</p>${s.accepting === false ? '<div class="info-box">This store has paused online orders. You can still browse and ask questions.</div>' : !available ? '<div class="info-box">This product is currently unavailable. Ask the store about its next restock.</div>' : ''}${purchase}<div class="product-safe-note">${icon('shield')}<span>Review your option, quantity and final terms before payment.</span></div></section></div>${productReviewSection(p)}${related.length ? `<section class="section-gap product-related"><div class="section-title"><div><h2>More from ${esc(s.name)}</h2><p>Only products from this store.</p></div><a href="#store/${s.id}" class="text-link">Visit store ${icon('arrow')}</a></div><div class="storefront-product-grid">${related.slice(0, 3).map(storefrontCard).join('')}</div></section>` : ''}</main>`;
}
function prepareProductDetail() {
  if (route[0] !== 'product') return;
  const p = product(route[1]);
  if (!p || !published(p)) return;
  if (p.kind === 'measured' && $('#measured-quantity')) {
    updateMeasureQuote();
    return;
  }
  if ($('#product-quantity')) validateProductSelection();
}
function validateProductSelection() {
  const p = product(route[1]),
    v = catalogVariants(p).find((v) => v.name === variant),
    q = Number($('#product-quantity').value),
    paused = store(p.store).accepting === false;
  quantity = q;
  const valid = Number.isInteger(q) && q > 0 && q <= availableStock(p, { variant }) && !paused;
  $('#product-selection-total').textContent =
    Number.isInteger(q) && q > 0 ? money(q * v.price) : '—';
  $('#product-selection-error').textContent = paused
    ? 'Orders are paused for this store.'
    : !Number.isInteger(q) || q < 1
      ? 'Choose a positive whole-item quantity.'
      : q > availableStock(p, { variant })
        ? 'That selection is unavailable. Try a smaller quantity or another option.'
        : '';
  document
    .querySelectorAll(
      '.product-buy-panel [data-action="add-cart"],.product-buy-panel [data-action="negotiate"]'
    )
    .forEach((b) => (b.disabled = !valid));
}
function openProductZoom() {
  const p = product(zoomProduct),
    photos = productDetailPhotos(p),
    photo = photos[zoomIndex];
  modal(
    p.name,
    `<div class="product-lightbox"><img src="${esc(photo.src)}" alt="${esc(p.name)} · image ${zoomIndex + 1}"><p>${zoomIndex + 1} / ${photos.length}${photo.detail ? ' · Detail crop of the sample photo' : ''}</p></div>`,
    `${photos.length > 1 ? button('Previous', 'product-zoom-prev', 'secondary') + button('Next', 'product-zoom-next', 'secondary') : ''}${button('Done', 'close')}`
  );
}
document.addEventListener('input', (e) => {
  if (e.target.id === 'product-quantity') validateProductSelection();
});
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-action]');
  if (!b) return;
  switch (b.dataset.action) {
    case 'product-option':
      variant = b.dataset.value;
      quantity = 1;
      render();
      break;
    case 'product-quantity-step':
      $('#product-quantity').value = Math.max(
        1,
        Number($('#product-quantity').value || 1) + Number(b.dataset.delta)
      );
      validateProductSelection();
      break;
    case 'product-thumbnail':
      moveGallery($('.product-media-column .post-gallery'), Number(b.dataset.index));
      break;
    case 'product-zoom':
      zoomProduct = Number(b.dataset.id);
      zoomIndex = Number(b.dataset.index);
      openProductZoom();
      break;
    case 'product-zoom-prev': {
      const count = productDetailPhotos(product(zoomProduct)).length;
      zoomIndex = (zoomIndex - 1 + count) % count;
      openProductZoom();
      break;
    }
    case 'product-zoom-next': {
      const count = productDetailPhotos(product(zoomProduct)).length;
      zoomIndex = (zoomIndex + 1) % count;
      openProductZoom();
      break;
    }
  }
});
