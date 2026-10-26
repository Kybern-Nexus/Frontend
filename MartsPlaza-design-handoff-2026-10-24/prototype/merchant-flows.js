/* Second prototype slice: merchant activation, exact-unit editing and returns. */
let setupStep = 1,
  editorMedia = '',
  editorId = null;
function ensureExpandedState() {
  state.profile ??= {
    name: 'Everyday Living',
    description: stores[0].description,
    address: stores[0].address,
    location: 'Ikeja, Lagos',
    hours: 'Monday–Saturday · 9:00 am–6:00 pm WAT',
    owner: 'Amara',
    presence: 'Away',
    accepting: true,
    pickup: true,
    delivery: true,
    slug: 'everyday-living',
    complete: false,
  };
  state.productPrivate ??= {};
  state.returnCases ??= {};
}
function storeProfile() {
  schemaStoreProfile();
  return {
    ...stores[0],
    ...state.profile,
    accepting: state.profile.accepting && state.profile.store_status === 'ACTIVE',
    initials: state.profile.name
      .split(/\s+/)
      .map((x) => x[0])
      .slice(0, 2)
      .join('')
      .toLowerCase(),
  };
}
function published(p) {
  return p.status !== 'draft' && p.status !== 'archived';
}
function availableStock(p, c) {
  const v = p.variantDetails?.find((v) => v.name === c.variant);
  return v ? Math.max(0, v.stock - (v.reserved || 0)) : p.stock;
}
function selectedProduct(id) {
  const p = product(id);
  if (!p) return p;
  const v = p.variantDetails?.find((v) => v.name === variant);
  return v ? { ...p, price: v.price, stock: v.stock } : p;
}
function measuredChat(p, value) {
  seedConversation(p);
  state.messages[p.store].push(
    { who: 'buyer', text: value },
    {
      who: 'assistant',
      text: 'For this measured product, your selection needs an exact unit and quantity. You can use the product page to choose a measured quantity and buy at listed terms. This preview does not yet create negotiated measured-goods offers; a merchant can answer product questions here.',
    }
  );
  persist();
  render();
}
function consumeSampleStock(c, sign) {
  const p = product(c.id),
    v = p.variantDetails?.find((v) => v.name === c.variant);
  if (v) {
    v.stock = Math.round((v.stock + sign * c.qty) * 1e6) / 1e6;
    p.stock = p.variantDetails[0].stock;
  } else p.stock = Math.round((p.stock + sign * c.qty) * 1e6) / 1e6;
}
function addSelectedToCart(id, agreed = false) {
  const p = product(id),
    o = state.offers[id],
    v = agreed ? o?.variant : p.variants.includes(variant) ? variant : p.variants[0];
  if (store(p.store).accepting === false) return toast('This store has paused online orders.');
  const q = agreed ? o?.qty : quantity,
    price = agreed ? o?.price : (p.variantDetails?.find((x) => x.name === v)?.price ?? p.price),
    stock = availableStock(p, { variant: v });
  if (!Number.isFinite(q) || q <= 0 || q > stock)
    return toast('That variant does not have the requested quantity available.');
  const old = state.cart.find((c) => c.id === p.id),
    line = {
      id: p.id,
      qty: agreed ? q : Math.min(stock, q + (old?.variant === v ? old.qty : 0)),
      price,
      variant: v,
      agreed,
      expires: agreed ? o.expires : null,
      reservationExpires:
        agreed && state.settings.reserve && p.store === 1 ? Date.now() + 1800000 : null,
    };
  state.cart = state.cart.filter((c) => c.id !== p.id);
  state.cart.push(line);
  persist();
  render();
  toast('Selection added to your bag. Payment secures stock.');
}
function measuredCartLine(c, editable) {
  const p = product(c.id);
  return `<div class="cart-line">${image(p)}<div class="grow"><a href="#product/${p.id}"><h3>${esc(p.name)}</h3></a><p>${esc(c.variant)} · ${esc(c.selection || c.qty + ' ' + p.unit)}</p><p class="caption">${money(c.price)} per ${esc(p.unit)}</p>${editable ? `<a class="text-link" href="#product/${p.id}">Change measured selection</a>` : ''}</div><div><strong class="product-price">${money(c.price * c.qty)}</strong>${editable ? `<br><button class="text-link" data-action="remove-cart" data-id="${p.id}">Remove</button>` : ''}</div></div>`;
}
function computeAvailableProceeds() {
  let sum = 0;
  for (const o of state.orders.filter((o) => o.store === 1 && o.status === 'Completed')) {
    let goods = o.items.reduce((a, c) => a + c.price * c.qty, 0);
    if (o.disputed || o.refundStatus === 'Completed') {
      const line = o.items.find((c) => c.id === o.disputeItem);
      if (line) goods -= line.price * o.disputeQty;
    }
    sum += goods;
  }
  return Math.max(0, sum - (state.payout || 0));
}
function measurement(q, conversion = 1) {
  const parse = (x) => {
    const s = String(x);
    if (!/^\d+(\.\d{1,6})?$/.test(s)) throw Error('Use a positive decimal with up to six places.');
    const [a, b = ''] = s.split('.');
    return BigInt(a) * 1000000n + BigInt(b.padEnd(6, '0'));
  };
  const a = parse(q),
    b = parse(conversion);
  if (a <= 0n || b <= 0n) throw Error('Quantity and conversion must be positive.');
  const n = a * b;
  if (n % 1000000n !== 0n) throw Error('This conversion needs more than six decimal places.');
  return Number(n / 1000000n) / 1000000;
}
function field(label, name, value = '', extra = '') {
  return `<label class="field">${label}<input name="${name}" value="${esc(value)}" ${extra}></label>`;
}
function editor() {
  const p = route[1] === 'new' ? null : product(route[1]);
  if (route[1] !== 'new' && (!p || p.store !== 1))
    return workspace(
      '<div class="card"><h2>This product belongs to another store.</h2><a href="#inventory" class="text-link">Back to your inventory</a></div>'
    );
  if (editorId !== route[1]) {
    editorId = route[1];
    editorMedia = p?.mediaUrl || p?.image || '';
    editorImages = p?.images?.length
      ? p.images.map((x) => (typeof x === 'string' ? x : x.src))
      : editorMedia
        ? [editorMedia]
        : [];
  }
  const privateData = state.productPrivate[p?.id] || {},
    m = p?.measurement || {};
  const row = (v, i) => catalogVariantRow(v, i, p);
  const variants = p?.variantDetails ||
    p?.variants.map((name, i) => ({ name, price: p.price, stock: i === 0 ? p.stock : 0 })) || [
      { name: 'Standard', price: '', stock: 0 },
    ];
  return workspace(
    `<div class="page-top"><div><span class="eyebrow">Your shelf. Your way.</span><h1>${p ? 'Make the details count.' : 'Something good to put out there.'}</h1><p class="subheading">Useful information makes a better conversation—and a clearer purchase.</p></div><a class="text-link" href="#inventory">Back to products ${icon('arrow')}</a></div><form id="advanced-product-form" data-id="${p?.id || ''}" class="editor-layout"><div class="stack"><section class="card editor-card"><div class="section-number">01</div><h2>Start with the good stuff.</h2><p>The things a customer needs to know, in your own words.</p><div class="form-grid">${field('Product name', 'name', p?.name || '', 'required maxlength="150"')}<label class="field">Category<select name="category">${[...new Set([...categories.slice(1).map(([c]) => c), 'Other goods'])].map((c) => `<option ${p?.category === c ? 'selected' : ''}>${c}</option>`).join('')}</select></label><label class="field full">Description<textarea name="description" maxlength="5000">${esc(p?.description || '')}</textarea></label></div><div class="image-upload-area"><img id="editor-image" src="${esc(mediaSource(editorMedia || 'product-placeholder.svg'))}" alt="Product photo preview"><div><strong>A clear photo is a good introduction.</strong><p>Add up to 6 photos. Choose a cover, show details and remove photos below. Files stay in this browser preview.</p><label class="btn secondary small">${icon('plus')} Add product photos<input id="product-photo-upload" type="file" multiple accept="image/jpeg,image/png,image/webp" hidden></label><small id="photo-status">${editorMedia ? 'Photos selected. First photo is the cover.' : 'Photo needed before publishing.'}</small></div></div><p class="caption">Gallery preview: multiple photos are approved design scope and require a backend gallery extension. The current media API supports one cover image.</p><div id="photo-thumbnails" class="photo-thumbnails">${photoThumbs()}</div></section><section class="card editor-card"><div class="section-number">02</div><h2>How do you sell it?</h2><p>One item, a pair, a kilogram or your own clearly defined measure.</p><div class="type-picker"><label class="type-choice"><input type="radio" name="kind" value="counted" ${p?.kind !== 'measured' ? 'checked' : ''}><span>${icon('box')}<strong>Counted items</strong><small>Whole pieces, pairs, packs and more.</small></span></label><label class="type-choice"><input type="radio" name="kind" value="measured" ${p?.kind === 'measured' ? 'checked' : ''}><span>${icon('leaf')}<strong>Measured goods</strong><small>Weight, volume and merchant-defined units.</small></span></label></div><div id="measured-fields" class="measurement-fields ${p?.kind === 'measured' ? '' : 'hidden'}"><div class="form-grid"><label class="field">Base stock unit<select name="base-unit">${['kg', 'L', 'm'].map((u) => `<option ${p?.unit === u ? 'selected' : ''}>${u}</option>`).join('')}</select></label>${field('Price basis quantity', 'price-basis', m.basis || '1', 'type="number" min="0.000001" step="0.000001"')}${field('Minimum buyer quantity', 'minimum-qty', m.minimum || '0.5', 'type="number" min="0.000001" step="0.000001"')}${field('Allowed increment', 'increment', m.increment || '0.25', 'type="number" min="0.000001" step="0.000001"')}</div><div class="info-box">Prices are per the base-unit quantity you specify. Allowed quantities must be multiples of the increment, at or above the minimum.</div><details class="custom-measure" ${m.custom ? 'open' : ''}><summary>Add a merchant-defined measure <span>Optional</span></summary><p>A cup, bucket or scoop needs your exact conversion. Marts must never guess it.</p><div class="form-grid">${field('Measure name', 'measure-name', m.custom?.name || '', 'placeholder="e.g. Cup" maxlength="30"')}${field('Base units per measure', 'conversion', m.custom?.conversion || '', 'type="number" min="0.000001" step="0.000001" placeholder="e.g. 0.25"')}${field('Explain its size', 'measure-description', m.custom?.description || '', 'maxlength="120" placeholder="e.g. One level cup weighs 0.25 kg"')}${field('Minimum / increment in this measure', 'custom-min', m.custom?.minimum || '1', 'type="number" min="0.000001" step="0.000001"')}</div></details></div><label class="field" id="counted-unit-field">Unit label<input name="unit" value="${esc(p?.kind === 'measured' ? 'item' : p?.unit || 'item')}" maxlength="40" placeholder="item, pair, pack…"></label></section><section class="card editor-card"><div class="section-number">03</div><h2>Every variant, clearly priced.</h2><p>Different colors, sizes or grades can have their own stock and asking price. Each variant has a unique SKU and independent stock. Save the product first, then record stock movements from inventory.</p><div id="variant-rows">${variants.map(row).join('')}</div><button class="text-link" type="button" data-action="add-variant">${icon('plus')} Add another variant</button></section><section class="card editor-card"><div class="section-number">04</div><h2>Give Marts clear boundaries.</h2><label class="setting-row"><span><strong>Allow customers to negotiate</strong><small>Private minimums stay in merchant tools.</small></span><input type="checkbox" class="switch" name="negotiable" ${p?.negotiable ? 'checked' : ''}></label><label class="field private-pricing ${p && !p.negotiable ? 'hidden' : ''}" style="margin-top:20px">Product private minimum (₦, per price basis)<input name="private-minimum" ${p && !p.negotiable ? 'disabled' : ''} type="number" min="0.01" step="0.01" value="${privateData.minimum ?? (p?.negotiable ? Math.ceil(p.price * 0.9) : '')}"><small>Required for negotiable products. It must be positive and no higher than any variant asking price. Equality leaves no automatic discount room.</small></label><div class="info-box private-pricing ${p && !p.negotiable ? 'hidden' : ''}">Negotiation style and stock policy inherit your store defaults. Per-variant minimum overrides remain a later editor refinement; this product minimum is used across its variants.</div></section><div id="editor-error" class="inline-error" role="alert"></div><div class="editor-save-bar"><button class="btn secondary" type="submit" name="intent" value="draft">Save as draft</button><button class="btn" type="submit" name="intent" value="publish">${p?.status === 'archived' ? 'Republish sample product' : p?.status === 'draft' || !p ? 'Publish sample product' : 'Save published product'} ${icon('arrow')}</button></div></div><aside class="editor-preview"><span class="mini-label">A LITTLE LOOK FROM THE OTHER SIDE</span><div class="preview-product-card"><img id="preview-product-image" src="${esc(mediaSource(editorMedia || 'product-placeholder.svg'))}" alt="Customer product preview"><div><a href="#store/1" class="caption">${esc(store(1).name)} ${icon('shield')}</a><h3 id="preview-product-title">${esc(p?.name || 'Your next good find')}</h3><strong id="preview-product-price">${money(p?.price || 0)}</strong><span id="preview-product-unit" class="caption"> / ${esc(p?.unit || 'item')}</span><p>Asking price shown publicly. Your private pricing stays in merchant settings.</p></div></div><section class="listing-checklist"><h3>Before it goes on the shelf</h3><p>${icon('check')} A useful name and description</p><p>${icon('check')} Optional product photos</p><p>${icon('check')} Valid prices, variants and stock units</p><p>${icon('check')} Private minimum if negotiable</p><p>${icon('check')} No preorders for first release</p></section><div class="info-box">This editor is a browser prototype. Exact decimal rules are demonstrated; production catalog authority belongs on the backend.</div></aside></form>`
  );
}
function renderMeasured(p) {
  return productDetailLayout(p, measuredPurchase(p));
}
function currentMeasurement(p) {
  const m = p.measurement,
    custom = $('#buyer-measure').value === 'custom',
    raw = $('#measured-quantity').value;
  const min = Number(custom ? m.custom.minimum : m.minimum),
    increment = Number(custom ? m.custom.minimum : m.increment),
    q = Number(raw);
  if (!Number.isFinite(q) || q < min)
    throw Error('Choose at least ' + min + ' ' + (custom ? m.custom.name : p.unit) + '.');
  if (Math.abs(q / increment - Math.round(q / increment)) > 1e-7)
    throw Error('Use increments of ' + increment + ' ' + (custom ? m.custom.name : p.unit) + '.');
  const baseQty = measurement(raw, custom ? m.custom.conversion : '1'),
    v = p.variantDetails.find((v) => v.name === $('#measured-variant').value);
  if (baseQty > v.stock - (v.reserved || 0))
    throw Error('That quantity is unavailable. Try a smaller quantity or another option.');
  if (store(p.store).accepting === false) throw Error('This store has paused online orders.');
  const totalKobo = Math.round((Math.round(v.price * 100) * baseQty) / Number(m.basis));
  return {
    baseQty,
    unitPrice: v.price / Number(m.basis),
    total: totalKobo / 100,
    variant: v.name,
    selection:
      q + ' ' + (custom ? m.custom.name : p.unit) + (custom ? ' = ' + baseQty + ' ' + p.unit : ''),
  };
}
function updateMeasureQuote() {
  const p = product(route[1]),
    selected = p.variantDetails.find((v) => v.name === $('#measured-variant')?.value);
  if (selected && $('.product-main-price>strong'))
    $('.product-main-price>strong').textContent = money(selected.price);
  try {
    const q = currentMeasurement(p);
    $('#measure-conversion').textContent = q.selection;
    $('#measure-total').textContent = money(q.total);
    $('#measure-error').textContent = '';
    document.querySelector('[data-action=measured-add]').disabled = false;
  } catch (e) {
    $('#measure-error').textContent = e.message;
    $('#measure-total').textContent = '—';
    document.querySelector('[data-action=measured-add]').disabled = true;
  }
}
function returnEligible(o) {
  return o?.disputed && /refund/i.test(o.resolution || '');
}
function refundReady(o) {
  return (
    o.reviewComplete &&
    (!o.resolution.startsWith('Return-required') || o.returnReceived) &&
    !o.returnProblem &&
    o.bankConfirmed
  );
}
function legacyReturns() {
  const o = state.orders.find((o) => o.id === route[1]);
  if (!o) return notFound();
  if (!returnEligible(o) && !o.refundStatus)
    return `<main class="wrap" id="main">${empty('A return starts with a clear resolution.', 'Report the affected items from your order, then review the agreed outcome. Return eligibility and who pays depend on the issue and disclosed policy.', 'Go to orders', 'orders', 'box')}</main>`;
  const item = product(o.disputeItem),
    requiresReturn = o.resolution.startsWith('Return-required'),
    complete = o.refundStatus === 'Completed',
    needsReturn = requiresReturn && !o.returnReceived;
  const gates = [
    [
      'Decision review',
      o.reviewComplete,
      'The 48-hour review window must finish, with no accepted review still open.',
    ],
    [
      'Return conditions',
      !requiresReturn || o.returnReceived,
      requiresReturn
        ? 'Merchant receipt confirmation is required; verified return delivery starts its separate three-day window.'
        : 'Return was explicitly waived in the sample decision.',
    ],
    [
      'Confirmed bank beneficiary',
      o.bankConfirmed,
      'Bank details stay in a focused private form, outside the conversation.',
    ],
  ];
  return `<main class="wrap" id="main">${breadcrumbs([['Orders', 'orders'], [o.id, 'order/' + o.id], ['Return & refund']])}<div class="page-top"><div><span class="eyebrow">A clear way forward</span><h1>${complete ? 'A resolution, reached.' : 'Let’s make this right.'}</h1><p class="subheading">${esc(store(o.store).name)} · ${o.id} · affected items only</p></div>${pill(complete ? 'Sample refund completed' : o.returnProblem ? 'Return issue · funds held' : 'Affected funds held', complete ? 'green' : 'orange')}</div><div class="return-layout"><section class="stack"><div class="card"><div class="resolution-heading"><span class="task-icon">${icon(complete ? 'check' : 'shield')}</span><div><h2>${esc(o.resolution)}</h2><p>${esc(o.disputeReason)} · ${o.disputeQty} ${esc(item.unit)}${o.disputeQty > 1 ? 's' : ''}</p></div></div><div class="return-product">${image(item)}<div><strong>${esc(item.name)}</strong><p>Original order quantity: ${o.items.find((c) => c.id === item.id).qty}<br>Affected quantity: ${o.disputeQty}</p></div><strong>${money(o.items.find((c) => c.id === item.id).price * o.disputeQty)}</strong></div><p class="caption">Illustrative goods amount only. Delivery, fees and discounts need their own approved allocation rules.</p></div><div class="card"><h2>What happens next</h2><ul class="return-steps"><li class="${o.reviewComplete ? 'done' : 'current'}"><span>${o.reviewComplete ? icon('check') : '1'}</span><div><h3>Review the decision</h3><p>You and the merchant can submit new evidence during the 48-hour review window. Accepted review evidence keeps affected funds held.</p><small>${o.reviewComplete ? 'Review completed in this walkthrough.' : 'Decision review until ' + date(o.reviewDeadline || Date.now() + 172800000)}</small>${!o.reviewComplete ? button('Submit new review evidence', 'review-evidence', 'secondary small', o.id) : ''}</div></li>${requiresReturn ? `<li class="${o.returnReceived ? 'done' : o.returnStatus ? 'current' : ''}"><span>${o.returnReceived ? icon('check') : '2'}</span><div><h3>${o.returnReceived ? 'Returned goods confirmed' : o.returnStatus === 'Delivered' ? 'Return delivery verified' : o.returnStatus === 'In transit' ? 'Your return is on its way' : 'Arrange the return'}</h3><p>${o.returnReceived ? 'The merchant confirmed receipt of the returned quantity.' : o.returnStatus === 'Delivered' ? 'The merchant has three days from verified return delivery to confirm or report a problem.' : o.returnStatus === 'In transit' ? 'Sending the return does not start the merchant’s confirmation clock. Verified delivery does.' : 'Use the agreed return arrangement. For incorrect, defective, damaged or materially misrepresented goods, the buyer does not pay return delivery.'}</p>${o.returnDeadline ? `<small>Merchant confirmation by ${date(o.returnDeadline)}</small>` : ''}${!o.returnStatus ? button('Record sample return arrangement', 'arrange-return', 'secondary small', o.id) : ''}${o.returnProblem ? `<div class="info-box warning">The merchant reported an issue with the return. Funds remain held for human review; refund automation is paused.</div>` : ''}</div></li>` : `<li class="done"><span>${icon('check')}</span><div><h3>No return needed</h3><p>The sample support decision explicitly waived the return. That does not bypass review or beneficiary confirmation.</p></div></li>`}<li class="${o.bankConfirmed ? 'done' : o.reviewComplete && !needsReturn ? 'current' : ''}"><span>${o.bankConfirmed ? icon('check') : '3'}</span><div><h3>Confirm the refund beneficiary</h3><p>Use the secure refund form rather than posting account details in chat.</p>${o.bankConfirmed ? `<small>Sample beneficiary confirmed: Tomi Ade · account ending 0000</small>` : `<a class="btn secondary small" href="#refund/${o.id}">Open sample refund form ${icon('arrow')}</a>`}</div></li><li class="${complete ? 'done' : refundReady(o) ? 'current' : ''}"><span>${complete ? icon('check') : '4'}</span><div><h3>${complete ? 'Sample refund completed' : 'Financial partner processes the refund'}</h3><p>${complete ? 'The simulated refund concerns the affected goods only. No actual bank transfer occurred.' : 'All applicable review, return and beneficiary conditions must be met before a refund instruction proceeds.'}</p>${refundReady(o) && !complete ? button('Simulate refund completion', 'complete-refund', 'small', o.id) : ''}</div></li></ul></div></section><aside class="stack"><div class="card"><h3>Before a refund can proceed</h3><div class="refund-gates">${gates.map(([label, done, desc]) => `<div class="refund-gate">${icon(done ? 'check' : 'clock')}<div><strong>${label}</strong><small>${desc}</small></div></div>`).join('')}</div></div><div class="card demo-controls"><span class="demo-tag">${icon('info')} Walkthrough controls</span><p>Move time and external events forward to explore the design. These do not change any real order.</p>${!o.reviewComplete ? button('Simulate review window complete', 'review-complete', 'secondary small', o.id) : ''}${requiresReturn && !o.returnReceived ? `${button('Simulate verified return delivery', 'return-delivered', 'secondary small', o.id)}${o.returnStatus === 'Delivered' ? button('Merchant confirms return', 'return-received', 'secondary small', o.id) + button('Merchant reports return problem', 'return-problem', 'ghost small', o.id) : ''}` : ''}<a href="#order/${o.id}" class="text-link">Back to order ${icon('arrow')}</a></div></aside></div></main>`;
}
function refundForm() {
  const o = state.orders.find((o) => o.id === route[1]);
  if (!o || !returnEligible(o)) return notFound();
  return `<main class="wrap" id="main">${breadcrumbs([['Order', 'order/' + o.id], ['Return & refund', 'return/' + o.id], ['Refund beneficiary']])}<div class="secure-refund"><section class="refund-form-main"><span class="secure-form-mark">${icon('shield')}</span><span class="eyebrow">Private details. Clear confirmation.</span><h1>The right account,<br>the right person.</h1><p>Your refund beneficiary is confirmed in a focused form, separate from your store conversation.</p><div class="info-box">Design preview: sample bank details are read-only. Please don’t enter or share actual banking information.</div><form id="refund-bank-form" data-id="${o.id}" class="stack"><label class="field">Bank<select disabled><option>Sample Bank · demonstration only</option></select></label><label class="field">Account number<input readonly value="0000000000" autocomplete="off"><small>Sample account. No banking lookup is made.</small></label>${o.bankResolved ? `<div class="resolved-beneficiary"><span class="avatar">TA</span><div><small>RESOLVED SAMPLE NAME</small><strong>Tomi Ade</strong><span>Sample Bank · ending 0000</span></div>${icon('check')}</div><label class="radio-card"><input name="confirm" type="checkbox" required><span>I confirm this sample beneficiary for the walkthrough.</span></label><button class="btn full">Confirm sample beneficiary ${icon('check')}</button>` : button('Resolve sample account name', 'resolve-beneficiary', 'full', o.id)}<a class="text-link" href="#return/${o.id}">Back to return & refund</a></form></section><aside class="refund-form-aside"><h2>Confirmation isn’t the same as payment.</h2><p>Submitting beneficiary details does not bypass a review window or return condition. A financial partner would process an approved refund after those conditions are satisfied.</p><div class="stack"><div>${icon('shield')} Private form, outside chat</div><div>${icon('user')} Resolved name, explicitly confirmed</div><div>${icon('clock')} Release conditions respected</div></div></aside></div></main>`;
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-action]');
  if (!b) return;
  const id = b.dataset.id,
    a = b.dataset.action;
  switch (a) {
    case 'setup-step':
      setupStep = Number(b.dataset.value || id);
      state.profile.setupStep = setupStep;
      persist();
      render();
      break;
    case 'activate-store':
      state.profile.complete = true;
      state.profile.setupStep = 4;
      state.profile.maxStep = 4;
      if (state.session) state.session.role = 'merchant';
      persist();
      render();
      window.scrollTo(0, 0);
      break;
    case 'copy-store': {
      const url = location.href.split('#')[0] + '#store/1';
      navigator.clipboard
        ?.writeText(url)
        .then(() => toast('Customer storefront link copied.'))
        .catch(() =>
          modal(
            'Your customer storefront link',
            `<label class="field">Link<input readonly value="${esc(url)}"></label>`
          )
        );
      break;
    }
    case 'add-variant': {
      const holder = document.createElement('div');
      holder.innerHTML = catalogVariantRow(
        { name: '', price: '', stock: 0 },
        document.querySelectorAll('[data-variant-row]').length,
        null
      );
      $('#variant-rows').append(holder.firstElementChild);
      break;
    }
    case 'remove-variant':
      if (document.querySelectorAll('[data-variant-row]').length === 1)
        toast('Keep at least one variant.');
      else b.closest('[data-variant-row]').remove();
      break;
    case 'ask-measured-store':
      seedConversation(product(id));
      persist();
      go('messages/' + id);
      break;
    case 'measured-add': {
      const p = product(id);
      try {
        const q = currentMeasurement(p);
        if (store(p.store).accepting === false)
          throw Error('Online orders are paused for this store.');
        state.cart = state.cart.filter((c) => c.id !== p.id);
        state.cart.push({
          id: p.id,
          qty: q.baseQty,
          price: q.unitPrice,
          variant: q.variant,
          selection: q.selection,
          agreed: false,
        });
        persist();
        header();
        toast('Exact measured selection added to your bag.');
      } catch (e) {
        $('#measure-error').textContent = e.message;
      }
      break;
    }
    case 'review-complete': {
      const o = state.orders.find((o) => o.id === id);
      if (o.reviewEvidence)
        return toast('A review is open. Resolve the accepted evidence before completing it.');
      o.reviewComplete = true;
      persist();
      render();
      break;
    }
    case 'review-evidence':
      modal(
        'New evidence for this decision',
        `<form id="review-evidence-form" data-id="${id}"><p>Accepted review evidence keeps the affected funds held while human support reviews it.</p><label class="field">What should support consider?<textarea name="evidence" required maxlength="1000" placeholder="Sample evidence only."></textarea></label><button class="btn full">Submit sample review evidence</button></form>`
      );
      break;
    case 'arrange-return':
      modal(
        'Record the agreed return arrangement',
        `<form id="return-arrangement-form" data-id="${id}"><p>For this issue, return delivery is assigned to the seller/provider. No buyer return charge is added.</p><label class="field">Return arrangement<select name="method"><option>Merchant-arranged collection</option><option>Agreed courier return</option></select></label><label class="field">Sample reference<input name="reference" value="RETURN-DEMO-001" required maxlength="60"></label><button class="btn full">Record sample arrangement</button></form>`
      );
      break;
    case 'return-delivered': {
      const o = state.orders.find((o) => o.id === id);
      o.returnStatus = 'Delivered';
      o.returnDeadline = Date.now() + 259200000;
      persist();
      render();
      toast(
        'Verified return delivery simulated. The seller’s separate three-day clock starts now.'
      );
      break;
    }
    case 'return-received': {
      const o = state.orders.find((o) => o.id === id);
      if (o.returnProblem) return toast('This return has an open problem. Human review is needed.');
      o.returnReceived = true;
      persist();
      render();
      break;
    }
    case 'return-problem': {
      const o = state.orders.find((o) => o.id === id);
      o.returnProblem = true;
      persist();
      render();
      toast('Return issue recorded. Affected funds stay held.');
      break;
    }
    case 'resolve-beneficiary': {
      const o = state.orders.find((o) => o.id === id);
      o.bankResolved = true;
      persist();
      render();
      break;
    }
    case 'complete-refund': {
      const o = state.orders.find((o) => o.id === id);
      if (!refundReady(o)) return toast('The applicable refund conditions have not all been met.');
      o.refundStatus = 'Completed';
      o.refundAmount = o.items.find((c) => c.id === o.disputeItem).price * o.disputeQty;
      o.disputed = false;
      persist();
      notice(
        'Sample refund completed',
        'The affected goods amount is refunded in the walkthrough. No real money moved.',
        'return/' + o.id
      );
      render();
      break;
    }
  }
});
document.addEventListener('submit', (e) => {
  const f = e.target,
    d = new FormData(f);
  if (
    ![
      'store-identity-form',
      'store-presence-form',
      'advanced-product-form',
      'review-evidence-form',
      'return-arrangement-form',
      'refund-bank-form',
    ].includes(f.id)
  )
    return;
  e.preventDefault();
  if (f.id === 'store-identity-form') {
    Object.assign(state.profile, {
      name: d.get('name').trim(),
      owner: d.get('owner').trim(),
      description: d.get('description').trim(),
      slug: d.get('slug').trim(),
    });
    state.profile.setupStep = 2;
    state.profile.maxStep = Math.max(2, state.profile.maxStep || 1);
    persist();
    setupStep = 2;
    render();
    window.scrollTo(0, 0);
  }
  if (f.id === 'store-presence-form') {
    if (d.has('pickup') && (d.get('hasPhysical') === 'no' || !d.get('address').trim()))
      return ($('#setup-error').textContent =
        'Pickup requires a physical shop and its address. For online-only stores, turn pickup off.');
    if (!d.has('delivery') && !d.has('pickup'))
      return ($('#setup-error').textContent = 'Choose at least one fulfilment option.');
    Object.assign(state.profile, {
      presence: d.get('presence'),
      hours:
        d.get('hasPhysical') === 'no' ? 'Online-only store' : String(d.get('hours') || '').trim(),
      location: d.get('location').trim(),
      address: d.get('hasPhysical') === 'no' ? '' : d.get('address').trim(),
      hasPhysical: d.get('hasPhysical') === 'yes',
      contactEmail: d.get('contactEmail').trim(),
      contactPhone: d.get('contactPhone').trim(),
      accepting: d.has('accepting'),
      pickup: d.has('pickup'),
      delivery: d.has('delivery'),
      setupStep: 3,
      maxStep: Math.max(3, state.profile.maxStep || 1),
    });
    persist();
    setupStep = 3;
    render();
    window.scrollTo(0, 0);
  }
  if (f.id === 'advanced-product-form') {
    try {
      const isMeasured = d.get('kind') === 'measured',
        minimum = Number(d.get('private-minimum')),
        negotiable = d.has('negotiable'),
        intent = e.submitter?.value || 'draft';
      const variants = [...f.querySelectorAll('[data-variant-row]')].map((r) => ({
        name: r.querySelector('[name=v-name]').value.trim(),
        price: Number(r.querySelector('[name=v-price]').value),
        stock: Number(r.querySelector('[name=v-stock]').value),
        sku: r.querySelector('[name=v-sku]').value.trim(),
      }));
      if (new Set(variants.map((v) => v.name.toLowerCase())).size !== variants.length)
        throw Error('Give every variant a distinct name.');
      if (
        variants.some(
          (v) =>
            !v.name ||
            !Number.isFinite(v.price) ||
            v.price <= 0 ||
            !Number.isFinite(v.stock) ||
            v.stock < 0
        )
      )
        throw Error('Each variant needs a name, positive price and valid non-negative stock.');
      if (!isMeasured && variants.some((v) => !Number.isInteger(v.stock)))
        throw Error('Counted items need whole-item stock.');
      if (negotiable && (!minimum || variants.some((v) => minimum > v.price)))
        throw Error('Set a positive private minimum no higher than each variant asking price.');
      let m;
      if (isMeasured) {
        const basis = d.get('price-basis'),
          min = d.get('minimum-qty'),
          inc = d.get('increment');
        measurement(basis);
        measurement(min);
        measurement(inc);
        if (Math.abs(Number(min) / Number(inc) - Math.round(Number(min) / Number(inc))) > 1e-7)
          throw Error('The minimum quantity must be a multiple of the allowed increment.');
        m = { basis, minimum: min, increment: inc };
        if (d.get('measure-name').trim()) {
          measurement(d.get('conversion'));
          measurement(d.get('custom-min'));
          if (!d.get('measure-description').trim())
            throw Error('Explain the custom measure’s size.');
          measurement(d.get('custom-min'), d.get('conversion'));
          m.custom = {
            name: d.get('measure-name').trim(),
            conversion: d.get('conversion'),
            minimum: d.get('custom-min'),
            description: d.get('measure-description').trim(),
          };
        }
      }
      const previous = product(f.dataset.id);
      if (previous && Number(d.get('expected_version')) !== (previous.version || 1))
        throw Error('This product changed. Reload the page before saving your changes.');
      if (variants.some((v) => !v.sku)) throw Error('Each variant needs a SKU.');
      if (variants.some((v) => !Number.isSafeInteger(Math.round(v.price * 100))))
        throw Error('Price exceeds the supported money range.');
      if (
        previous &&
        ((previous.kind === 'measured') !== isMeasured ||
          previous.unit !== (isMeasured ? d.get('base-unit') : d.get('unit').trim() || 'item') ||
          (isMeasured &&
            String(previous.measurement?.basis || '1') !== String(d.get('price-basis'))))
      )
        throw Error(
          'Quantity kind, base unit and price basis cannot change on an existing product. Create a new product instead.'
        );
      if (new Set(variants.map((v) => v.sku)).size !== variants.length)
        throw Error('Each variant must have a unique SKU.');
      const id = Number(f.dataset.id) || Math.max(...state.products.map((p) => p.id)) + 1;
      let p = product(id);
      if (!p) {
        p = { id, store: 1, likes: 0 };
        state.products.push(p);
      }
      Object.assign(p, {
        name: d.get('name').trim(),
        description: d.get('description').trim(),
        category: d.get('category'),
        kind: isMeasured ? 'measured' : 'counted',
        measurement: m,
        unit: isMeasured ? d.get('base-unit') : d.get('unit').trim() || 'item',
        variantDetails: variants.map((v, i) => ({
          ...v,
          reserved: previous?.variantDetails?.[i]?.reserved || 0,
        })),
        variants: variants.map((v) => v.name),
        price: variants[0].price,
        stock: variants[0].stock,
        negotiable,
        status: intent === 'publish' ? 'published' : 'draft',
        images: editorImages.map(mediaSource),
        image:
          editorMedia && !/^(data:|https?:|assets\/)/.test(editorMedia)
            ? editorMedia
            : 'product-placeholder.svg',
        mediaUrl: editorMedia ? mediaSource(editorMedia) : null,
      });
      state.productPrivate[id] = { minimum: negotiable ? minimum : null };
      p.version = (p.version || 1) + 1;
      persist();
      go('inventory');
      toast(
        intent === 'publish'
          ? 'Sample product published to your storefront and feed.'
          : 'Draft saved privately in merchant inventory.'
      );
    } catch (error) {
      $('#editor-error').textContent = error.message;
      $('#editor-error').scrollIntoView({ block: 'center', behavior: 'smooth' });
    }
  }
  if (f.id === 'return-arrangement-form') {
    const o = state.orders.find((o) => o.id === f.dataset.id);
    o.returnStatus = 'In transit';
    o.returnReference = d.get('reference');
    persist();
    closeModal();
    render();
  }
  if (f.id === 'review-evidence-form') {
    const o = state.orders.find((o) => o.id === f.dataset.id);
    o.reviewEvidence = d.get('evidence');
    o.reviewComplete = false;
    persist();
    closeModal();
    render();
    toast('Sample review opened. Funds remain held.');
  }
  if (f.id === 'refund-bank-form') {
    const o = state.orders.find((o) => o.id === f.dataset.id);
    o.bankConfirmed = d.has('confirm');
    persist();
    go('return/' + o.id);
    toast('Sample beneficiary confirmed. Other refund conditions still apply.');
  }
});
document.addEventListener('input', (e) => {
  if (e.target.closest('#store-identity-form')) {
    if (e.target.name === 'name')
      $('#preview-shop-name').textContent = e.target.value || 'Your store name';
    if (e.target.name === 'description')
      $('#preview-shop-description').textContent = e.target.value;
  }
  if (e.target.closest('#advanced-product-form')) {
    const f = $('#advanced-product-form');
    $('#preview-product-title').textContent = f.elements.name.value || 'Your next good find';
    $('#preview-product-price').textContent = money(
      Number(f.querySelector('[name=v-price]').value) || 0
    );
    $('#preview-product-unit').textContent =
      ' / ' +
      (f.querySelector('[name=kind]:checked').value === 'measured'
        ? f.elements['price-basis'].value + ' ' + f.elements['base-unit'].value
        : f.elements.unit.value || 'item');
  }
  if (['measured-quantity'].includes(e.target.id)) updateMeasureQuote();
});
document.addEventListener('change', async (e) => {
  if (e.target.name === 'kind' && e.target.form?.id === 'advanced-product-form') {
    $('#measured-fields').classList.toggle('hidden', e.target.value !== 'measured');
    $('#counted-unit-field').classList.toggle('hidden', e.target.value === 'measured');
  }

  if (['buyer-measure', 'measured-variant'].includes(e.target.id)) {
    const p = product(route[1]);
    if (e.target.id === 'buyer-measure') {
      const m = p.measurement,
        custom = e.target.value === 'custom';
      $('#measured-quantity').min = custom ? m.custom.minimum : m.minimum;
      $('#measured-quantity').step = custom ? m.custom.minimum : m.increment;
      $('#measured-quantity').value = custom ? m.custom.minimum : m.minimum;
      $('#measure-explanation').textContent = custom
        ? m.custom.description
        : 'Minimum ' + m.minimum + ' ' + p.unit + ' · increments of ' + m.increment;
    }
    updateMeasureQuote();
  }
});
