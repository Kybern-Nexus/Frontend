let buyerOrderFilter = 'All',
  buyerOrderQuery = '';
const buyerCancellationReasons = [
  'Changed my mind',
  'Found a better price elsewhere',
  'Ordered by mistake',
  'Delivery time is too long',
  'Item not needed anymore',
  'Other',
];
function buyerOrderBucket(o) {
  return o.status === 'Cancelled'
    ? 'Cancelled'
    : o.disputed
      ? 'Needs attention'
      : o.status === 'Completed'
        ? 'Completed'
        : 'In progress';
}
function orders() {
  const all = state.orders.slice().sort((a, b) => b.created - a.created),
    filtered = all.filter(
      (o) =>
        (buyerOrderFilter === 'All' || buyerOrderBucket(o) === buyerOrderFilter) &&
        [o.id, store(o.store).name, ...o.items.map((c) => product(c.id).name)]
          .join(' ')
          .toLowerCase()
          .includes(buyerOrderQuery.toLowerCase())
    );
  const pending = state.checkoutAttempt;
  return `<main class="wrap" id="main"><div class="page-top"><div><span class="eyebrow">From good find to your doorstep</span><h1>Your orders</h1><p class="subheading">Keep up with each store, every step of the way.</p></div><a class="text-link" href="#explore">Discover more ${icon('arrow')}</a></div>${pending?.status === 'pending' ? `<section class="info-box warning"><div><strong>Payment result pending</strong><p>Your checkout with ${esc(store(pending.store).name)} is being checked.</p><a class="text-link" href="#checkout/${pending.store}">View payment status ${icon('arrow')}</a></div></section>` : ''}<div class="buyer-order-tools"><form id="buyer-order-search" role="search"><label class="field">Find an order<input name="query" type="search" placeholder="Order number, store or product" value="${esc(buyerOrderQuery)}"></label><button class="btn secondary small">Search</button></form><div class="buyer-order-tabs" role="group" aria-label="Filter orders">${['All', 'In progress', 'Needs attention', 'Completed', 'Cancelled'].map((f) => `<button class="chip ${buyerOrderFilter === f ? 'active' : ''}" data-action="buyer-order-filter" data-value="${f}" aria-pressed="${buyerOrderFilter === f}">${f} <span>${f === 'All' ? all.length : all.filter((o) => buyerOrderBucket(o) === f).length}</span></button>`).join('')}</div></div>${
    !all.length
      ? empty(
          'Your first good find is still out there',
          'Your orders will appear here after checkout. Try a sample to explore the journey.',
          'Load a sample order',
          'sample-order',
          'box'
        )
      : !filtered.length
        ? `<section class="card stack"><h2>No orders found</h2><p>Try another store, product or order number.</p><button class="btn secondary" data-action="buyer-order-clear">Show all orders</button></section>`
        : `<div class="order-list">${filtered
            .map(
              (o) =>
                `<article class="card buyer-order-card"><div class="order-top"><div><a class="text-link" href="#store/${o.store}">${esc(store(o.store).name)}</a><h3>${esc(o.id)}</h3><p class="caption">Placed ${date(o.created)}</p></div>${pill(o.disputed ? 'Item issue reported' : o.status, o.disputed ? 'orange' : o.status === 'Completed' ? 'green' : '')}</div><div class="buyer-order-preview">${o.items
                  .slice(0, 3)
                  .map(
                    (c) =>
                      `<a href="#order/${o.id}" class="buyer-order-item">${image(product(c.id))}<span><strong>${esc(product(c.id).name)}</strong><small>${esc(c.selection || c.qty + ' ' + product(c.id).unit)} · ${esc(c.variant)}</small></span></a>`
                  )
                  .join(
                    ''
                  )}${o.items.length > 3 ? `<p class="caption">+ ${o.items.length - 3} more selections</p>` : ''}</div><div class="buyer-order-footer"><div><span class="caption">${o.fulfilment === 'pickup' ? 'Store pickup' : 'Delivery'} · ${o.items.length} selection${o.items.length === 1 ? '' : 's'}</span><strong>${money(o.total)}</strong></div><a class="btn secondary small" href="#order/${o.id}">View order ${icon('arrow')}</a></div></article>`
            )
            .join('')}</div>`
  }</main>`;
}
function orderDetail() {
  const o = state.orders.find((o) => o.id === route[1]);
  if (!o) return notFound();
  return legacyOrderDetail()
    .replace(
      '<h3>Order summary</h3>',
      (o.fulfilment === 'pickup'
        ? `<a class="btn secondary" href="#pickup/${o.id}">View collection details →</a>`
        : '') + '<h3>Order summary</h3>'
    )
    .replace('data-action="review-order"', 'data-action="buyer-write-review"')
    .replace('data-action="dispute"', 'data-action="buyer-report"')
    .replace(
      '<a class="text-link" href="#support">View support case',
      `<a class="text-link" href="#case/${o.id}">View your case`
    )
    .replace('data-action="cancel-order"', 'data-action="buyer-cancel"')
    .replace(
      '<h3>Order summary</h3>',
      `<h3>Order summary</h3><p class="caption">${esc(o.id)}${o.paymentReference ? '<br>Payment reference: ' + esc(o.paymentReference) : ''}</p>`
    )
    .replace(
      '<h3>Your handover code</h3>',
      '<h3>Your handover code</h3><span class="demo-tag">Sample handover flow</span>'
    )
    .replace(
      '<span class="demo-tag">' + icon('info') + ' Preview controls</span>',
      '<span class="demo-tag">' +
        icon('info') +
        ' Preview controls</span><p class="caption">Handover codes, timed release and item-level holds require backend extensions. These controls simulate the intended experience.</p>'
    );
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-action]');
  if (!b) return;
  if (b.dataset.action === 'buyer-order-filter') {
    buyerOrderFilter = b.dataset.value;
    render();
  }
  if (b.dataset.action === 'buyer-order-clear') {
    buyerOrderFilter = 'All';
    buyerOrderQuery = '';
    render();
  }
  if (b.dataset.action === 'buyer-cancel') {
    const o = state.orders.find((o) => o.id === route[1]);
    if (!o || ['Cancelled', 'Completed', 'Handover verified', 'Dispatched'].includes(o.status))
      return toast('Contact support about this order’s cancellation options.');
    modal(
      'Cancel this order?',
      `<form id="buyer-cancellation" data-id="${esc(o.id)}" class="stack"><p>${esc(o.id)} · ${esc(store(o.store).name)}</p><label class="field">Reason<select name="reason" required>${buyerCancellationReasons.map((r) => `<option>${r}</option>`).join('')}</select></label><label class="field" id="buyer-other-wrap" hidden>Tell us why<textarea name="other_reason" maxlength="1000"></textarea></label><div class="info-box">Cancellation and refund are separate steps. This preview records a cancellation and a pending sample refund; it does not move money.</div><button class="btn danger">Cancel sample order</button></form>`,
      button('Keep my order', 'close', 'secondary')
    );
  }
});
document.addEventListener('change', (e) => {
  if (e.target.closest('#buyer-cancellation') && e.target.name === 'reason') {
    const other = e.target.value === 'Other',
      wrap = document.querySelector('#buyer-other-wrap');
    wrap.hidden = !other;
    wrap.querySelector('textarea').required = other;
    if (!other) wrap.querySelector('textarea').value = '';
  }
});
document.addEventListener('submit', (e) => {
  if (e.target.id === 'buyer-order-search') {
    e.preventDefault();
    buyerOrderQuery = String(new FormData(e.target).get('query')).trim();
    render();
  }
  if (e.target.id === 'buyer-cancellation') {
    e.preventDefault();
    const o = state.orders.find((o) => o.id === e.target.dataset.id),
      d = new FormData(e.target),
      reason = d.get('reason'),
      other = String(d.get('other_reason') || '').trim();
    if (!o || !buyerCancellationReasons.includes(reason) || (reason === 'Other' && !other))
      return toast('Please provide a cancellation reason.');
    if (['Cancelled', 'Completed', 'Handover verified', 'Dispatched'].includes(o.status))
      return toast('The order status changed. Please review it.');
    o.cancellationReason = { reason, ...(reason === 'Other' ? { other_reason: other } : {}) };
    o.status = 'Cancelled';
    o.refundStatus = 'Pending';
    o.items.forEach((c) => consumeSampleStock(c, 1));
    persist();
    closeModal();
    render();
    toast('Sample cancellation recorded. Refund status is pending.');
  }
});
