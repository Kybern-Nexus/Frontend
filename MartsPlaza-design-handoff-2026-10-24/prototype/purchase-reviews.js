function listingReviews(p) {
  return (state.productReviews || []).filter((r) => r.product === p.id && r.store === p.store);
}
function productReviewSummary(p) {
  const rows = listingReviews(p),
    mean = rows.length
      ? Math.round((rows.reduce((s, r) => s + r.rating, 0) / rows.length) * 10) / 10
      : 0;
  return `<a class="product-review-summary" href="#product-feedback" data-action="product-review-scroll">${rows.length ? reviewStars(mean) + '<span>' + rows.length + ' product review' + (rows.length === 1 ? '' : 's') + ' · sample</span>' : '<span>No product reviews yet</span>'}</a>`;
}
function productReviewSection(p) {
  const rows = listingReviews(p);
  return `<section class="card stack section-gap" id="product-feedback"><div class="section-title"><div><span class="eyebrow">About this product</span><h2>Product reviews</h2><p>For this listing from ${esc(store(p.store).name)}.</p></div></div>${
    rows.length
      ? `<div>${productReviewSummary(p)}</div>${rows
          .slice()
          .reverse()
          .map(
            (r) =>
              `<article class="product-review-entry"><div class="between"><strong>You · Sample purchase review</strong>${reviewStars(r.rating)}</div><p class="caption">Purchased option: ${esc(r.variant || 'Standard')} · ${date(r.created)}</p>${r.text ? `<p>${esc(r.text)}</p>` : ''}</article>`
          )
          .join('')}`
      : '<h3>No reviews yet.</h3><p>Purchased this item? Share your experience from your completed order.</p>'
  }<div class="info-box">Reviews in this preview are stored only in this browser. Production reviews require verified purchase eligibility; no live review service is connected.</div><div class="flex"><a class="btn secondary small" href="#orders">Review a purchase</a><a class="text-link" href="#store-reviews/${p.store}">Read store feedback →</a></div></section>`;
}
function purchaseRating(name, label, required = true) {
  return `<fieldset class="review-rating"><legend>${label}</legend><div>${[1, 2, 3, 4, 5].map((n) => `<label><input type="radio" name="${name}" value="${n}" aria-label="${n} out of 5 stars" ${required ? 'required' : ''}><span aria-hidden="true">★</span></label>`).join('')}</div><small>1 = Very poor · 5 = Excellent${required ? '' : ' · Optional'}</small></fieldset>`;
}
function purchaseLineKey(o, i) {
  return o.id + ':' + i;
}
function writeReview() {
  const o = state.orders.find((o) => o.id === route[1]);
  if (!o || o.status !== 'Completed')
    return `<main class="wrap" id="main">${empty('A review starts with a completed order.', 'Check your order status or report an item problem from your orders.', 'Your orders', 'orders')}</main>`;
  const storeReview = (state.buyerReviews || []).find((r) => r.order === o.id),
    pending = o.items.some(
      (c, i) => !(state.productReviews || []).some((r) => r.line === purchaseLineKey(o, i))
    ),
    complete = !pending;
  return `<main class="wrap narrow" id="main">${breadcrumbs([['Orders', 'orders'], [o.id, 'order/' + o.id], ['Review your purchase']])}<div class="page-top"><div><span class="eyebrow">Your experience helps the next buyer</span><h1>${complete ? 'Thanks for reviewing your purchase.' : 'Review your purchase'}</h1><p class="subheading">${esc(store(o.store).name)} · ${esc(o.id)}</p></div></div><div class="info-box">Product quality and store service are different experiences. Reviews don’t confirm receipt, release funds or resolve a case. Everything here is a local sample.</div><form id="purchase-feedback-form" data-id="${o.id}" class="stack section-gap">${o.items
    .map((c, i) => {
      const p = product(c.id),
        r = (state.productReviews || []).find((r) => r.line === purchaseLineKey(o, i));
      return `<section class="card stack"><div class="purchase-review-product">${image(p)}<div><span class="caption">Product ${i + 1} of ${o.items.length}</span><h2>${esc(p?.name || 'Purchased item')}</h2><p>${esc(c.variant || 'Standard')} · ${esc(c.selection || c.qty + ' ' + (p?.unit || 'item'))}</p></div></div>${r ? `${reviewStars(r.rating)}${r.text ? `<p>${esc(r.text)}</p>` : ''}<p class="caption">Your sample product review is saved.</p>` : `${purchaseRating('product-rating-' + i, 'How was this product?')}<label class="field">Product feedback (optional)<textarea name="product-text-${i}" maxlength="1000" placeholder="Quality, accuracy and how the item worked for you. Use sample details only."></textarea><small>Up to 1,000 characters. Purchased option is included with your review.</small></label>`}<a class="text-link" href="#product/${c.id}">View product →</a></section>`;
    })
    .join(
      ''
    )}<section class="card stack"><h2>Your store experience</h2><p>Communication, service and fulfilment from ${esc(store(o.store).name)}.</p>${storeReview ? `${reviewStars(storeReview.rating)}<p>${esc(storeReview.text || '')}</p><p class="caption">Your existing store review is preserved.</p>` : complete ? '<p class="caption">No store rating was added. Store feedback was optional.</p>' : `${purchaseRating('store-rating', 'Rate the store (optional)', false)}<label class="field">Store feedback (optional)<textarea name="store-text" maxlength="1000" placeholder="What was it like buying from this store?"></textarea></label>`}<a class="text-link" href="#store-reviews/${o.store}">View store feedback →</a></section>${!complete ? `<label class="checkout-ack"><input name="ack" type="checkbox" required><span>I understand these sample reviews are saved only in this browser and won’t be published.</span></label><p id="purchase-review-error" class="inline-error" role="alert"></p><button class="btn">Save purchase reviews</button>` : '<div class="info-box green">Your product reviews are saved. Nothing was published.</div>'}</form><a class="text-link section-gap" href="#order/${o.id}">Back to order →</a></main>`;
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-action="product-review-scroll"]');
  if (!b) return;
  e.preventDefault();
  document.querySelector('#product-feedback')?.scrollIntoView({ behavior: 'smooth' });
});
document.addEventListener('submit', (e) => {
  const f = e.target;
  if (f.id !== 'purchase-feedback-form') return;
  e.preventDefault();
  const o = state.orders.find((o) => o.id === f.dataset.id),
    d = new FormData(f);
  if (!state.session || !o || o.status !== 'Completed' || !d.has('ack')) return;
  const additions = [];
  for (let i = 0; i < o.items.length; i++) {
    const line = purchaseLineKey(o, i);
    if ((state.productReviews || []).some((r) => r.line === line)) continue;
    const c = o.items[i],
      rating = Number(d.get('product-rating-' + i)),
      text = String(d.get('product-text-' + i) || '').trim();
    if (!Number.isInteger(rating) || rating < 1 || rating > 5 || text.length > 1000)
      return toast('Rate each purchased product before saving.');
    additions.push({
      line,
      order: o.id,
      product: c.id,
      store: o.store,
      variant: c.variant,
      rating,
      text,
      created: Date.now(),
    });
  }
  const storeRating = Number(d.get('store-rating')),
    storeText = String(d.get('store-text') || '').trim();
  if (storeText && !storeRating) {
    document.querySelector('#purchase-review-error').textContent =
      'Choose a store rating to go with your store feedback, or leave both blank.';
    return;
  }
  if (
    (storeRating && (!Number.isInteger(storeRating) || storeRating < 1 || storeRating > 5)) ||
    storeText.length > 1000
  )
    return;
  state.productReviews ??= [];
  state.buyerReviews ??= [];
  state.productReviews.push(...additions);
  if (storeRating && !state.buyerReviews.some((r) => r.order === o.id))
    state.buyerReviews.push({
      order: o.id,
      store: o.store,
      name: 'You',
      rating: storeRating,
      text: storeText,
      created: Date.now(),
    });
  persist();
  render();
  toast('Purchase reviews saved locally. Nothing published.');
});
