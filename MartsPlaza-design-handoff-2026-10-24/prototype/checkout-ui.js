/* Design-only checkout; see README contract mapping. No provider is contacted. */
function bagIssue(c) {
  const p = product(c.id);
  if (store(p.store).accepting === false) return 'This store has paused online orders.';
  if (c.qty <= 0 || c.qty > availableStock(p, c))
    return 'This quantity is no longer available. Review your selection.';
  if (c.agreed && (!c.expires || c.expires < Date.now()))
    return 'Your agreed price has expired. Request a fresh offer.';
  return '';
}
function storeBag(sid) {
  return state.cart.filter((c) => product(c.id).store === Number(sid));
}
function cart() {
  const groups = [...new Set(state.cart.map((c) => product(c.id).store))];
  return `<main class="wrap" id="main"><div class="page-top"><div><span class="eyebrow">Good finds, all together</span><h1>Your shopping bag</h1><p class="subheading">${state.cart.length} selection${state.cart.length === 1 ? '' : 's'} · ${groups.length} store${groups.length === 1 ? '' : 's'}</p></div><a class="text-link" href="#explore">Keep discovering ${icon('arrow')}</a></div>${
    groups.length
      ? `<div class="two-col"><div class="stack">${groups
          .map((sid) => {
            const items = storeBag(sid),
              issues = items.some(bagIssue),
              s = store(sid);
            return `<section class="card cart-group"><div class="between bag-store"><a href="#store/${sid}" class="flex">${storeIdentity(s)}</a>${pill('Separate checkout')}</div>${items.map((c) => `<div>${cartLine(c, !c.agreed)}${c.agreed ? `<p class="caption">Agreed selection · ${esc(c.variant)} · ${c.qty} ${esc(product(c.id).unit)}. <a class="text-link" href="#messages/${c.id}">Discuss a change</a> · <button class="text-link" data-action="remove-cart" data-id="${c.id}">Remove</button></p>` : ''}${bagIssue(c) ? `<div class="info-box warning" role="status">${esc(bagIssue(c))} <a class="text-link" href="#${c.agreed ? 'messages' : 'product'}/${c.id}">Review ${icon('arrow')}</a></div>` : ''}</div>`).join('')}<div class="card-footer"><div><span class="caption">Goods subtotal</span><strong class="bag-subtotal">${money(items.reduce((n, c) => n + c.qty * c.price, 0))}</strong></div>${issues ? '<button class="btn small" disabled>Review items to continue</button>' : `<a class="btn small" href="#checkout/${sid}">Checkout this store ${icon('arrow')}</a>`}</div></section>`;
          })
          .join(
            ''
          )}</div><aside class="card stack bag-guide"><span class="eyebrow">A little clarity</span><h3>One store at a time.</h3><p>Each shop has its own order and payment. Everything else stays safely in your bag.</p><div class="info-box">${icon('shield')} Adding to your bag does not secure stock. Availability and agreed prices are checked again before confirmation.</div><p class="caption">Delivery is shown at checkout. All payments in this preview are simulated.</p></aside></div>`
      : empty(
          'Your next good find is waiting',
          'Explore independent stores and add something you love.',
          'Discover MartsPlaza',
          'explore'
        )
  }</main>`;
}
function checkout() {
  const sid = Number(route[1]),
    items = storeBag(sid),
    s = store(sid);
  if (!s || !items.length)
    return `<main class="wrap" id="main">${empty('Your bag is ready for a new find', 'Add an item to continue.', 'Explore', 'explore')}</main>`;
  if (items.some(bagIssue))
    return `<main class="wrap" id="main">${empty('Let’s review your bag first', 'An item’s availability or agreed terms changed. Review it before continuing.', 'Review your bag', 'cart')}</main>`;
  const pending = state.checkoutAttempt;
  if (pending?.store === sid && pending.status === 'pending')
    return `<main class="wrap" id="main"><section class="card stack payment-status"><span class="eyebrow">Payment update</span><h1>We’re checking your payment.</h1><p>Keep this reference: <strong>${esc(pending.reference)}</strong></p><div class="info-box warning">Please don’t pay again while the result is pending. Your items remain in your bag until confirmation.</div><p class="caption">Preview controls below simulate a provider status update. No money has moved.</p><div class="flex"><button class="btn" data-action="checkout-confirm">Simulate confirmation</button><button class="btn secondary" data-action="checkout-fail">Simulate failure</button></div><a class="text-link" href="#cart">Back to your bag</a></section></main>`;
  return legacyCheckout()
    .replace('id="checkout-form"', 'id="connected-checkout-form"')
    .replace(
      'Your details</h3>',
      'Your details</h3><p class="caption">Use sample contact details for this walkthrough.</p><label class="field">Email address<input name="email" type="email" required autocomplete="email" value="tomi@example.com"></label>'
    )
    .replace(
      'Ready within 2 days. Collect within 7 days after readiness and notice.',
      'Sample pickup timeline · Confirm arrangements with the store.'
    )
    .replace('Review & simulate payment', 'Continue to payment preview')
    .replace(
      '<button type="submit"',
      '<label class="checkout-ack"><input type="checkbox" required name="reviewed"><span>I’ve reviewed my items, receiving option and sample total.</span></label><button type="submit"'
    );
}
function checkoutPaymentChoice() {
  modal(
    'Payment preview',
    `<p>No money will be charged. Choose a result to test the checkout experience.</p><div class="info-box">Your bag is kept until a confirmed sample payment. A pending result can be revisited without starting another payment.</div>`,
    button('Failed', 'checkout-fail', 'secondary') +
      button('Pending', 'checkout-pending', 'secondary') +
      button('Confirmed', 'checkout-confirm')
  );
}
document.addEventListener('submit', (e) => {
  if (e.target.id !== 'connected-checkout-form') return;
  e.preventDefault();
  const sid = Number(route[1]),
    items = storeBag(sid);
  if (!items.length || items.some(bagIssue)) {
    toast('Your bag changed. Please review your items.');
    return go('cart');
  }
  const d = new FormData(e.target);
  state.checkoutAttempt = {
    store: sid,
    status: 'initiated',
    reference: 'MP-DEMO-' + Date.now(),
    snapshot: JSON.stringify(items),
    fulfilment,
    contact: {
      email: d.get('email'),
      name: d.get('name'),
      phone: d.get('phone'),
      address: d.get('address'),
    },
  };
  persist();
  checkoutPaymentChoice();
});
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-action]');
  if (!b || !b.dataset.action.startsWith('checkout-')) return;
  const a = state.checkoutAttempt;
  if (!a || !['initiated', 'pending'].includes(a.status)) return;
  const action = b.dataset.action;
  if (action === 'checkout-pending') {
    a.status = 'pending';
    persist();
    closeModal();
    render();
    return;
  }
  if (action === 'checkout-fail') {
    a.status = 'failed';
    persist();
    closeModal();
    render();
    return toast('Sample payment failed. Your bag is unchanged. You can try again.');
  }
  if (action === 'checkout-confirm') {
    const items = storeBag(a.store);
    if (!items.length || items.some(bagIssue) || JSON.stringify(items) !== a.snapshot) {
      a.status = 'review-required';
      persist();
      closeModal();
      go('cart');
      return toast('Your selection or terms changed. Review your bag before paying.');
    }
    const o = newOrder(a.store, items, a.fulfilment);
    o.paymentReference = a.reference;
    state.orders.push(o);
    items.forEach((c) => consumeSampleStock(c, -1));
    state.cart = state.cart.filter((c) => product(c.id).store !== a.store);
    a.status = 'confirmed';
    a.order = o.id;
    persist();
    closeModal();
    go('order/' + o.id);
    toast('Sample payment confirmed. Other store bags are unchanged.');
  }
});
