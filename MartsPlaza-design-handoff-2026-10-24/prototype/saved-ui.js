let savedFilter = 'All';
function savedRecord(id) {
  const p = product(id),
    s = p ? store(p.store) : null,
    visible = p && published(p) && s && !['SUSPENDED', 'INACTIVE'].includes(s.store_status);
  if (!visible) return { id, visible: false, available: false };
  return { id, p, s, visible: true, available: s.accepting !== false && storefrontAvailable(p) };
}
function saved() {
  const records = state.saved.slice().reverse().map(savedRecord),
    shown = records.filter(
      (r) => savedFilter === 'All' || (savedFilter === 'Available' ? r.available : !r.available)
    );
  return `<main class="wrap" id="main"><div class="page-top"><div><span class="eyebrow">Good finds, worth coming back to</span><h1>Your saved finds</h1><p class="subheading">A little list of possibilities, at your own pace.</p></div><a class="text-link" href="#explore">Discover more ${icon('arrow')}</a></div><div class="info-box saved-explainer">${icon('heart')}<span>Saving keeps a product handy. It doesn’t reserve stock, lock its price or accept an offer. This preview saves your list only in this browser.</span></div>${records.length ? `<div class="buyer-order-tabs section-gap" role="group" aria-label="Filter saved finds">${['All', 'Available', 'Unavailable'].map((f) => `<button class="chip ${savedFilter === f ? 'active' : ''}" data-action="saved-filter" data-value="${f}" aria-pressed="${savedFilter === f}">${f} ${records.filter((r) => f === 'All' || (f === 'Available' ? r.available : !r.available)).length}</button>`).join('')}</div>${shown.length ? `<div class="storefront-product-grid section-gap">${shown.map((r) => (r.visible ? `<article class="storefront-product saved-find-card"><button class="icon-btn save selected" data-action="save" data-id="${r.id}" aria-label="Remove ${esc(r.p.name)} from saved finds">${icon('heart')}</button><a class="storefront-product-photo" href="#product/${r.id}">${image(r.p)}${pill(r.p.negotiable ? 'Negotiable' : 'Fixed price', r.p.negotiable ? 'orange' : '')}</a><div class="storefront-product-info"><a class="text-link" href="#store/${r.s.id}">${esc(r.s.name)}</a><a href="#product/${r.id}"><h2>${esc(r.p.name)}</h2></a><strong>${money(r.p.price)} <small>/ ${esc(r.p.unit)}</small></strong><p class="caption">${r.s.accepting === false ? 'Store has paused online orders' : r.available ? 'Currently available' : 'Currently unavailable'}</p><div class="saved-find-actions"><button class="btn small" data-action="feed-add-cart" data-id="${r.id}" ${r.available ? '' : 'disabled'}>Add to cart ${icon('bag')}</button><a class="text-link" href="#product/${r.id}">View details ${icon('arrow')}</a></div></div></article>` : `<article class="card stack saved-missing"><span class="task-icon">${icon('box')}</span><h2>This find is no longer available.</h2><p>The product may have been removed or its store may be unavailable. It’s still on your saved list until you remove it.</p><button class="btn secondary small" data-action="save" data-id="${r.id}">Remove saved item</button><a class="text-link" href="#explore">Discover something new →</a></article>`)).join('')}</div>` : `<section class="card stack payment-status"><h2>No ${savedFilter.toLowerCase()} finds here.</h2><p>Try another view to see the rest of your list.</p><button class="btn secondary" data-action="saved-filter" data-value="All">Show all saved finds</button></section>`}` : empty('Something caught your eye?', 'Save a product from its post or detail page to find it here later.', 'Explore the feed', 'explore', 'heart')}</main>`;
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-action="saved-filter"]');
  if (!b) return;
  savedFilter = b.dataset.value;
  render();
});
