function pickupSources() {
  const rows = state.orders
    .filter((o) => o.store === 1 && o.fulfilment === 'pickup')
    .map((o) => ({ id: o.id, items: o.items, code: o.code || '482 916', original: o }));
  rows.push({
    id: 'PICKUP-DEMO-01',
    items: [{ id: 1, qty: 1, variant: 'Black', price: 38500 }],
    code: '482 916',
  });
  return rows;
}
function pickupState(id) {
  state.pickupOrders ??= {};
  if (!state.pickupOrders[id]) {
    const original = pickupSources().find((o) => o.id === id)?.original;
    state.pickupOrders[id] = {
      stage: 'Preparing',
      ...(['Handover verified', 'Completed'].includes(original?.status)
        ? { collected: original.handoverAt || original.created || Date.now() }
        : {}),
    };
  }
  return state.pickupOrders[id];
}
function pickupStatus(c) {
  return c.collected
    ? 'Handover verified'
    : c.readyAt && !c.notifiedAt
      ? 'Ready · notice pending'
      : c.deadline && c.deadline < Date.now()
        ? 'Collection overdue'
        : c.readyAt
          ? 'Ready for collection'
          : 'Preparing';
}
function pickupAccess() {
  return `<main class="wrap" id="main">${empty('Your merchant pickup workspace', 'Use the merchant preview account to manage store collections.', 'Log in', 'login')}</main>`;
}
function pickupClock(c) {
  return c.collected
    ? '<div class="info-box green">Physical handover is recorded in this sample. Product quality, receipt confirmation and release remain separate.</div>'
    : c.notifiedAt
      ? `<div class="info-box ${c.deadline < Date.now() ? 'warning' : ''}"><div><strong>${c.deadline < Date.now() ? 'The collection window has passed.' : 'Collection window'}</strong><p>Ready and notified: ${date(Math.max(c.readyAt, c.notifiedAt))}<br>Collect by ${date(c.deadline)}</p><p class="caption">The sample seven-day window begins only after both readiness and notice. Missing collection does not automatically cancel the order or release funds.</p></div></div>`
      : '<div class="info-box">The collection clock has not started. Both readiness and buyer notice are required.</div>';
}
function pickupItemList(o) {
  return o.items
    .map(
      (c) =>
        `<div class="purchase-review-product">${image(product(c.id))}<div><h3>${esc(product(c.id).name)}</h3><p>${c.qty} ${esc(product(c.id).unit)} · ${esc(c.variant || 'Standard')}</p></div></div>`
    )
    .join('');
}
function merchantPickups() {
  if (state.session?.role !== 'merchant') return pickupAccess();
  return workspace(
    `<div class="page-top"><div><span class="eyebrow">A good find, ready to collect</span><h1>Pickup orders</h1><p class="subheading">Prepare, notify and confirm physical handover.</p></div></div><div class="info-box">Design preview · No pickup, notification or handover-code service is connected.</div><section class="card stack section-gap"><h2>Collection queue</h2><div class="report-ledger">${pickupSources()
      .map(
        (o) =>
          `<a href="#pickup-order/${o.id}"><span>${esc(o.id)}<small>${esc(product(o.items[0].id).name)}</small></span>${pill(pickupStatus(pickupState(o.id)), 'orange')}${icon('chevron')}</a>`
      )
      .join('')}</div></section>`
  );
}
function merchantPickup() {
  if (state.session?.role !== 'merchant') return pickupAccess();
  const o = pickupSources().find((o) => o.id === route[1]);
  if (!o)
    return workspace(
      '<section class="card"><h1>Pickup order not found for your store.</h1></section>'
    );
  const c = pickupState(o.id),
    blocked = o.original?.status === 'Cancelled' || o.original?.disputed,
    overdue = c.deadline < Date.now();
  return workspace(
    `<div class="page-top"><div><a class="text-link" href="#merchant-pickups">← Pickup orders</a><h1>Prepare for collection</h1><p class="subheading">${esc(o.id)} · Sample pickup order</p></div>${pill(blocked ? 'Action paused' : pickupStatus(c), 'orange')}</div><div class="two-col"><div class="stack"><section class="card stack">${pickupItemList(o)}<p>Pickup location: ${esc(store(1).location)}</p>${pickupClock(c)}</section><section class="card stack"><h2>${blocked ? 'Review this order first' : c.collected ? 'Handover recorded' : !c.readyAt ? 'Get the order ready' : !c.notifiedAt ? 'The buyer still needs notice' : overdue ? 'Help the buyer arrange the next step' : 'Confirm handover in person'}</h2>${blocked ? '<p>A cancelled or disputed sample order cannot continue through these pickup actions.</p>' : c.collected ? '<p>The goods have been handed over. This action did not release any money or deduct stock again.</p>' : !c.readyAt ? `<form id="pickup-ready-form" data-id="${o.id}" class="stack"><label class="checkout-ack"><input type="checkbox" name="packed" required><span>The selected goods and quantity are packed and available at the collection location.</span></label><button class="btn">Mark sample order ready</button></form>` : !c.notifiedAt ? '<p>Readiness alone does not start the collection window. Confirmed notice is a separate event.</p>' : overdue ? `<p>No automatic cancellation, refund or release has occurred. Agree any changed collection arrangement with the buyer, or request support.</p><form id="pickup-rearrange-form" data-id="${o.id}" class="stack"><label class="field">New collection date<input type="date" name="date" required min="${new Date(Date.now() + 86400000).toISOString().slice(0, 10)}"></label><label class="checkout-ack"><input name="agreed" type="checkbox" required><span>Simulate the buyer agreeing to this new collection deadline.</span></label><button class="btn secondary">Save sample arrangement</button></form><button class="text-link" data-action="pickup-support" data-id="${o.id}">${c.supportRequested ? 'Sample support requested' : 'Request sample support'}</button>` : `<form id="pickup-handover-form" data-id="${o.id}" class="stack"><p>Ask for the buyer-held code only when handing the goods over. Never request it to prepare an order.</p><label class="field">Buyer’s handover code<input name="code" required inputmode="numeric" pattern="[0-9 ]{6,9}" autocomplete="off" placeholder="Enter the buyer-provided code"></label><label class="checkout-ack"><input name="physical" type="checkbox" required><span>The buyer is physically receiving the correct goods and quantity now.</span></label><p id="pickup-code-error" class="inline-error" role="alert"></p><button class="btn">Verify sample handover</button></form>`}</section></div><aside class="stack"><section class="card stack"><h3>Keep the steps separate.</h3><p>Ready for collection → buyer notice → collection → verified handover → receipt and release conditions.</p><a class="text-link" href="#support">Pickup help →</a><p class="caption">To see the buyer-held code in this walkthrough, use the buyer preview account and open this collection link:</p><a class="text-link" href="#pickup/${o.id}">Buyer collection preview →</a></section><section class="card stack"><span class="demo-tag">Walkthrough controls</span><p>Simulate external events. No buyer notification is sent.</p>${c.readyAt && !c.notifiedAt && !blocked ? button('Simulate buyer notice confirmed', 'pickup-notify', 'secondary small', o.id) : ''}${c.notifiedAt && !c.collected && !overdue && !blocked ? button('Simulate missed collection window', 'pickup-overdue', 'secondary small', o.id) : ''}</section></aside></div>`
  );
}
function buyerPickup() {
  if (state.session?.role !== 'buyer')
    return `<main class="wrap" id="main">${empty('Your buyer collection details', 'Use the buyer preview account to view the sample handover code.', 'Log in', 'login')}</main>`;
  const o = pickupSources().find((o) => o.id === route[1]);
  if (!o) return notFound();
  const c = pickupState(o.id);
  return `<main class="wrap narrow" id="main"><div class="page-top"><div><span class="eyebrow">Your collection details</span><h1>${c.collected ? 'Your handover is recorded' : c.notifiedAt ? 'Your good find is ready to collect.' : 'We’ll let you know when it’s ready.'}</h1><p class="subheading">${esc(o.id)} · ${esc(store(1).name)}</p></div></div><section class="card stack">${pickupItemList(o)}<h2>Collection location</h2><p>${esc(store(1).location)}</p><p class="caption">Hours and collection arrangements should be confirmed with the store.</p>${pickupClock(c)}${c.readyAt && c.notifiedAt && !c.collected ? `<div class="handover"><h3>Your sample handover code</h3><p>Share this only as the goods are physically handed to you.</p><div class="code">${c.revealed ? esc(o.code) : '••• •••'}</div><button class="btn secondary small" data-action="pickup-reveal" data-id="${o.id}">${c.revealed ? 'Hide' : 'Show'} sample code</button></div>` : ''}<div class="info-box">A handover code verifies collection, not product quality. You can still report an item problem from the order. This preview does not move money.</div><a class="btn secondary" href="#orders">Your orders</a></section></main>`;
}
document.addEventListener('submit', (e) => {
  const f = e.target;
  if (!['pickup-ready-form', 'pickup-handover-form', 'pickup-rearrange-form'].includes(f.id))
    return;
  e.preventDefault();
  if (state.session?.role !== 'merchant') return;
  const o = pickupSources().find((o) => o.id === f.dataset.id);
  if (!o || o.original?.status === 'Cancelled' || o.original?.disputed) return;
  const c = pickupState(o.id),
    d = new FormData(f);
  if (c.collected) return;
  if (f.id === 'pickup-ready-form' && !c.readyAt && d.has('packed')) c.readyAt = Date.now();
  if (f.id === 'pickup-handover-form') {
    if (!c.notifiedAt || c.deadline < Date.now() || !d.has('physical')) return;
    const code = String(d.get('code')).replace(/\s/g, '');
    if (code !== o.code.replace(/\s/g, '')) {
      document.querySelector('#pickup-code-error').textContent =
        'That sample code doesn’t match. Check with the buyer and try again.';
      return;
    }
    c.collected = Date.now();
    if (o.original) {
      o.original.status = 'Handover verified';
      o.original.handoverAt = Date.now();
    }
  }
  if (f.id === 'pickup-rearrange-form') {
    if (!c.notifiedAt || !c.deadline || c.deadline >= Date.now()) return;
    const time = new Date(String(d.get('date')) + 'T23:59:59+01:00').getTime();
    if (!d.has('agreed') || !Number.isFinite(time) || time < Date.now()) return;
    c.deadline = time;
    c.rearrangedAt = Date.now();
  }
  persist();
  render();
});
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-action]');
  if (!b || !b.dataset.action.startsWith('pickup-')) return;
  const o = pickupSources().find((o) => o.id === b.dataset.id);
  if (!o) return;
  const c = pickupState(o.id),
    a = b.dataset.action;
  if (a === 'pickup-reveal' && state.session?.role === 'buyer') {
    c.revealed = !c.revealed;
    persist();
    render();
    return;
  }
  if (
    state.session?.role !== 'merchant' ||
    o.original?.status === 'Cancelled' ||
    o.original?.disputed ||
    c.collected
  )
    return;
  if (a === 'pickup-notify' && c.readyAt && !c.notifiedAt) {
    c.notifiedAt = Date.now();
    c.deadline = Math.max(c.readyAt, c.notifiedAt) + 604800000;
  }
  if (a === 'pickup-overdue' && c.notifiedAt) {
    c.readyAt = Date.now() - 691200000;
    c.notifiedAt = c.readyAt;
    c.deadline = c.readyAt + 604800000;
  }
  if (a === 'pickup-support') c.supportRequested = true;
  persist();
  render();
});
