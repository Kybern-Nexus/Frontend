function reviewStars(rating) {
  return `<span class="review-stars" role="img" aria-label="${rating} out of 5 stars"><span aria-hidden="true">${'★'.repeat(Math.round(rating))}<span class="review-stars-empty">${'☆'.repeat(5 - Math.round(rating))}</span></span><small aria-hidden="true">${rating}/5</small></span>`;
}
function storeReviews() {
  const s = store(Number(route[1]));
  if (!s || ['SUSPENDED', 'INACTIVE'].includes(s.store_status)) return notFound();
  const rows = [
    {
      name: 'Tomi A.',
      rating: 5,
      text: 'The item matched the description and the store answered my questions clearly.',
      sample: true,
    },
    {
      name: 'Bola O.',
      rating: 4,
      text: 'Happy with the product. A clearer delivery update would have helped.',
      sample: true,
    },
    ...(state.buyerReviews || [])
      .filter((r) => r.store === s.id)
      .slice()
      .reverse(),
  ];
  return `<main class="wrap narrow" id="main">${breadcrumbs([['Marketplace', 'explore'], [s.name, 'store/' + s.id], ['Buyer feedback']])}<div class="page-top"><div><span class="eyebrow">Experiences, in buyers’ words</span><h1>Feedback for ${esc(s.name)}</h1><p class="subheading">A little insight before your next good find.</p></div></div><div class="info-box">All feedback here is illustrative or saved locally in this preview. No public review or purchase-verification service is connected.</div><div class="stack section-gap">${rows.map((r) => `<article class="card stack"><div class="between"><div><h2 style="font-size:18px">${esc(r.name)}</h2><span class="caption">${r.sample ? 'Illustrative buyer feedback' : 'Your sample order review'}</span></div>${reviewStars(r.rating)}</div><p>${esc(r.text)}</p>${r.order ? `<a class="text-link" href="#write-review/${r.order}">View your review →</a>` : ''}</article>`).join('')}</div><section class="card stack section-gap"><h2>Share your experience.</h2><p>Start from a completed order. Item problems and refund requests belong in the case flow.</p><a class="btn secondary" href="#orders">Your orders</a><a class="text-link" href="#store/${s.id}">Back to store →</a></section></main>`;
}
function legacyWriteReview() {
  const o = state.orders.find((o) => o.id === route[1]);
  if (!o || o.status !== 'Completed')
    return `<main class="wrap" id="main">${empty('A review starts with a completed order.', 'Check your order status or report an item problem from your orders.', 'Your orders', 'orders')}</main>`;
  const existing = (state.buyerReviews || []).find((r) => r.order === o.id),
    s = store(o.store);
  return `<main class="wrap narrow" id="main">${breadcrumbs([['Orders', 'orders'], [o.id, 'order/' + o.id], ['Your review']])}<section class="card stack section-gap"><span class="eyebrow">Your experience matters</span><h1>${existing ? 'Thanks for sharing your experience.' : 'How was your experience?'}</h1><p>${esc(s.name)} · ${esc(o.id)}</p>${existing ? `${reviewStars(existing.rating)}<p>${esc(existing.text)}</p><div class="info-box">Saved only in this browser. Your sample review hasn’t been published.</div><a class="btn secondary" href="#store-reviews/${s.id}">View store feedback →</a>` : `<form id="buyer-feedback-form" data-id="${o.id}" class="stack"><fieldset class="review-rating"><legend>Overall store experience</legend><div>${[1, 2, 3, 4, 5].map((n) => `<label><input type="radio" name="rating" value="${n}" aria-label="${n} out of 5 stars" required><span aria-hidden="true">★</span></label>`).join('')}</div><small>1 = Very poor · 5 = Excellent</small></fieldset><label class="field">Your review<textarea name="text" required minlength="10" maxlength="1000" placeholder="What went well? What could be better? Use sample details only."></textarea><small>10–1,000 characters. Avoid contact, bank or identity details.</small></label><div class="info-box">This rates your store experience. It doesn’t confirm receipt, release funds or resolve an item problem.</div><label class="checkout-ack"><input type="checkbox" required name="ack"><span>I understand this is a local sample review and won’t be published.</span></label><button class="btn">Save sample review</button></form>`}<a class="text-link" href="#order/${o.id}">Back to order →</a></section></main>`;
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-action="buyer-write-review"]');
  if (b) go('write-review/' + b.dataset.id);
});
document.addEventListener('submit', (e) => {
  const f = e.target;
  if (f.id !== 'buyer-feedback-form') return;
  e.preventDefault();
  const o = state.orders.find((o) => o.id === f.dataset.id),
    d = new FormData(f),
    rating = Number(d.get('rating')),
    text = String(d.get('text')).trim();
  if (
    !state.session ||
    !o ||
    o.status !== 'Completed' ||
    !Number.isInteger(rating) ||
    rating < 1 ||
    rating > 5 ||
    text.length < 10 ||
    text.length > 1000 ||
    !d.has('ack')
  )
    return toast('Review the rating and sample feedback first.');
  state.buyerReviews ??= [];
  if (state.buyerReviews.some((r) => r.order === o.id)) return;
  state.buyerReviews.push({
    order: o.id,
    store: o.store,
    name: 'You',
    rating,
    text,
    created: Date.now(),
  });
  persist();
  render();
  toast('Sample review saved locally. Nothing published.');
});

document.addEventListener('change', (e) => {
  if (!e.target.closest('.review-rating')) return;
  const selected = Number(e.target.value);
  e.target
    .closest('.review-rating')
    .querySelectorAll('label')
    .forEach((label, i) => label.classList.toggle('rating-filled', i < selected));
});
