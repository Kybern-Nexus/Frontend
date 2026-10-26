/* Storefront contracts: Backend aa95171, public_store + store_id search/catalog projections. */
let lastStorefrontId = null;
let storefrontMin = '',
  storefrontMax = '',
  storefrontNegotiable = false,
  storefrontSort = 'Newest',
  storefrontSearchFailed = false;
function storefrontAvailable(p) {
  return catalogVariants(p).some((v) => v.active !== false && v.stock > (v.reserved || 0));
}
function storefrontCard(p) {
  const available = storefrontAvailable(p);
  return `<article class="storefront-product">${savedButton(p)}<a class="storefront-product-photo" href="#product/${p.id}">${image(p)}${pill(p.negotiable ? 'Negotiable' : 'Fixed price', p.negotiable ? 'orange' : '')}</a><div class="storefront-product-info"><span class="caption">${esc(p.category)}</span><a href="#product/${p.id}"><h3>${esc(p.name)}</h3></a><strong>${money(p.price)} <small>/ ${esc(p.kind === 'measured' ? (p.measurement?.basis || 1) + ' ' + p.unit : p.unit)}</small></strong><span class="storefront-availability ${available ? '' : 'unavailable'}"><i></i>${available ? 'Available' : 'Currently unavailable'}</span><a class="text-link" href="#product/${p.id}">View product ${icon('arrow')}</a></div></article>`;
}
function storefrontCatalog(s, all) {
  const ownCategories = ['All finds', ...new Set(all.map((p) => p.category))];
  let items = all.filter(
    (p) =>
      (category === 'All finds' || p.category === category) &&
      (!query ||
        `${p.name} ${p.description} ${p.category}`.toLowerCase().includes(query.toLowerCase())) &&
      (!storefrontMin || p.price >= Number(storefrontMin)) &&
      (!storefrontMax || p.price <= Number(storefrontMax)) &&
      (!storefrontNegotiable || p.negotiable)
  );
  items = items
    .slice()
    .sort(
      storefrontSort === 'Price: low to high'
        ? (a, b) => a.price - b.price
        : storefrontSort === 'Price: high to low'
          ? (a, b) => b.price - a.price
          : (a, b) => b.id - a.id
    );
  return `<section class="storefront-catalog" id="storefront-catalog"><div class="storefront-catalog-heading"><div><span class="eyebrow">ONLY FROM ${esc(s.name.toUpperCase())}</span><h2>Find your next good thing.</h2></div><form id="storefront-search" class="storefront-search" role="search">${icon('search')}<input name="q" maxlength="100" aria-label="Search ${esc(s.name)} products" placeholder="Search this store" value="${esc(query)}"><button aria-label="Search this store">${icon('arrow')}</button></form></div><div class="storefront-categories" aria-label="Store product categories">${ownCategories.map((c) => `<button class="chip ${category === c ? 'active' : ''}" data-action="storefront-category" data-value="${esc(c)}" aria-pressed="${category === c}">${c === 'All finds' ? 'All products' : esc(c)}</button>`).join('')}</div><div class="storefront-toolbar"><span class="caption" role="status">${items.length} product${items.length === 1 ? '' : 's'}${query ? ' matching “' + esc(query) + '”' : ''}</span><div class="flex"><button class="chip" data-action="storefront-filters" aria-expanded="${filters}">${icon('settings')} Filters</button><select id="storefront-sort" aria-label="Sort store products">${['Newest', 'Price: low to high', 'Price: high to low'].map((v) => `<option ${storefrontSort === v ? 'selected' : ''}>${v}</option>`).join('')}</select></div></div>${filters ? `<form id="storefront-filter-form" class="storefront-filter-panel"><label class="field">Minimum price (₦)<input name="min" type="number" min="0" step="0.01" value="${esc(storefrontMin)}" placeholder="Any"></label><label class="field">Maximum price (₦)<input name="max" type="number" min="0" step="0.01" value="${esc(storefrontMax)}" placeholder="Any"></label><label class="storefront-check"><input name="negotiable" type="checkbox" ${storefrontNegotiable ? 'checked' : ''}>Negotiable products only</label><button class="btn small">Apply filters</button><button type="button" class="text-link" data-action="storefront-clear">Clear</button><p id="storefront-filter-error" class="inline-error" role="alert"></p></form>` : ''}${storefrontSearchFailed ? `<div class="storefront-empty">${icon('search')}<h3>Search is taking a break.</h3><p>Try again, or browse this store’s products while search recovers.</p><div class="flex">${button('Retry search', 'storefront-retry', 'secondary')}${button('Browse all store products', 'storefront-clear')}</div></div>` : items.length ? `<div class="storefront-product-grid">${items.map(storefrontCard).join('')}</div>` : `<div class="storefront-empty">${icon('search')}<h3>${all.length ? 'No matches in this store.' : 'Good things are on their way.'}</h3><p>${all.length ? 'Try another search or clear your filters. You can also choose to search the wider marketplace.' : 'This store hasn’t published any products yet. Check back soon.'}</p><div class="flex">${all.length ? button('Clear store filters', 'storefront-clear', 'secondary') : ''}${button(query ? 'Search all of MartsPlaza' : 'Explore MartsPlaza', 'storefront-wider')}</div></div>`}<div class="storefront-catalog-note">${icon('home')}<span>Everything here belongs to ${esc(s.name)}. <a href="#explore">Explore the wider marketplace ${icon('arrow')}</a></span></div></section>`;
}
function storeView() {
  const s = store(route[1]);
  if (!s) return notFound();
  if (lastStorefrontId !== s.id) {
    category = 'All finds';
    storefrontMin = '';
    storefrontMax = '';
    storefrontNegotiable = false;
    storefrontSearchFailed = false;
    filters = false;
    lastStorefrontId = s.id;
  }
  const all = state.products.filter((p) => p.store === s.id && published(p));
  if (s.store_status === 'INACTIVE' || s.store_status === 'SUSPENDED')
    return `<main class="wrap" id="main"><div class="storefront-empty">${icon('home')}<h1>This store is currently unavailable.</h1><p>You can explore other stores in the marketplace.</p><a class="btn" href="#explore">Explore MartsPlaza</a></div></main>`;
  const verified = s.verification_state === 'verified';
  const hours = s.business_hours;
  return `<main class="wrap storefront-page" id="main">${breadcrumbs([['Marketplace', 'explore'], [s.name]])}<section class="storefront-hero"><div class="storefront-hero-copy"><div class="storefront-identity">${storeAvatar(s)}<div>${verified ? pill('Identity verified', 'green', 'shield') : pill(s.verification_state === 'pending' ? 'Identity verification pending' : 'Identity not verified')}${pill(s.location, '', 'pin')}</div></div><span class="eyebrow">A STORE ON MARTSPLAZA</span><h1>${esc(s.name)}</h1><p>${esc(s.description || 'Discover products from this independent store.')}</p><div class="storefront-presence">${pill('Merchant ' + (s.presence || 'Away').toLowerCase())}${pill(s.accepting === false ? 'Online orders paused' : 'Accepting online orders', s.accepting === false ? 'orange' : 'green')}</div><div class="storefront-hero-actions"><a class="btn" href="#storefront-catalog" data-action="storefront-shop">Shop products ${icon('arrow')}</a>${all.length ? button(icon('chat') + ' Message store', 'store-chat', 'secondary', s.id) : ''}<a class="text-link" href="#store-reviews/${s.id}">Buyer feedback ${icon('arrow')}</a>${button(icon('send') + ' Share', 'storefront-share', 'ghost', s.id)}</div></div><div class="storefront-hero-art" aria-hidden="true">${
    all
      .slice(0, 2)
      .map((p) => `<div>${image(p)}<span>${esc(p.name)}</span></div>`)
      .join('') || `<div class="storefront-art-empty">${icon('home')}</div>`
  }<span class="storefront-art-label">Independent store. Personal finds.</span></div></section>${s.accepting === false ? '<div class="info-box storefront-paused">Online orders are paused. You can still browse and ask about products.</div>' : ''}<div class="storefront-promises"><span>${icon('home')} One store. Their whole collection.</span><span>${icon('chat')} Ask before you make it yours.</span><span>${icon('shield')} Review clear terms before payment.</span></div><nav class="tabs storefront-tabs" aria-label="Store sections">${['Shop', 'Reviews', 'About & policies'].map((t) => `<button data-action="store-tab" data-value="${t}" class="${storeTab === t ? 'active' : ''}" aria-pressed="${storeTab === t}">${t}${t === 'Reviews' ? ' <small>Sample</small>' : ''}</button>`).join('')}</nav>${storeTab === 'Shop' ? storefrontCatalog(s, all) : storeTab === 'Reviews' ? reviews(s) : `<div class="storefront-about"><section class="card"><span class="eyebrow">GET TO KNOW THE STORE</span><h2>A little about ${esc(s.name)}</h2><p>${esc(s.description || 'The merchant hasn’t added a description yet.')}</p><h3>Location</h3><p>${esc(s.location)}</p><h3>Opening hours</h3>${hours ? hoursSummary(s) : '<p>Opening hours haven’t been provided. Ask the store before visiting.</p>'}<p class="caption">Merchant availability, physical opening hours and online order acceptance are separate.</p></section><section class="card"><h2>Before you buy</h2><p>Choose the exact product option and quantity. Delivery or pickup availability, costs and timing need confirmation at checkout.</p><p>For negotiable products, Marts can help you discuss price. Review an explicit deal summary before agreeing.</p><h3>If something goes wrong</h3><p>Report incorrect, damaged, defective or materially misrepresented goods from your order. Change-of-mind terms must be disclosed before purchase.</p><p class="caption">These are general marketplace principles. Category-specific store policies remain a design/backend requirement.</p>${all.length ? button('Ask the store', 'store-chat', 'secondary', s.id) : ''}</section></div>`}<details class="storefront-preview-controls"><summary>Preview search error state</summary><p>Design walkthrough only; no live search service is called.</p><button class="text-link" data-action="storefront-search-error">Simulate search unavailable</button></details></main>`;
}
function clearStorefront() {
  query = '';
  category = 'All finds';
  storefrontMin = '';
  storefrontMax = '';
  storefrontNegotiable = false;
  storefrontSearchFailed = false;
  render();
}
document.addEventListener('submit', (e) => {
  if (e.target.id === 'storefront-search') {
    e.preventDefault();
    query = String(new FormData(e.target).get('q')).trim();
    storefrontSearchFailed = false;
    render();
  }
  if (e.target.id === 'storefront-filter-form') {
    e.preventDefault();
    const d = new FormData(e.target),
      min = String(d.get('min')),
      max = String(d.get('max'));
    if (min && max && Number(min) > Number(max)) {
      $('#storefront-filter-error').textContent =
        'Maximum price must be at least the minimum price.';
      return;
    }
    storefrontMin = min;
    storefrontMax = max;
    storefrontNegotiable = d.has('negotiable');
    render();
  }
});
document.addEventListener('change', (e) => {
  if (e.target.id === 'storefront-sort') {
    storefrontSort = e.target.value;
    render();
  }
});
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-action]');
  if (!b) return;
  switch (b.dataset.action) {
    case 'storefront-shop':
      e.preventDefault();
      storeTab = 'Shop';
      render();
      $('#storefront-catalog')?.scrollIntoView({
        behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'instant' : 'smooth',
      });
      break;
    case 'storefront-category':
      category = b.dataset.value;
      render();
      break;
    case 'storefront-filters':
      filters = !filters;
      render();
      break;
    case 'storefront-clear':
      clearStorefront();
      break;
    case 'storefront-wider':
      category = 'All finds';
      go('explore');
      break;
    case 'storefront-retry':
      storefrontSearchFailed = false;
      render();
      break;
    case 'storefront-search-error':
      storeTab = 'Shop';
      storefrontSearchFailed = true;
      render();
      break;
    case 'storefront-share':
      modal(
        'Share this store',
        `<p>A direct link to ${esc(store(b.dataset.id).name)}. Nothing is sent automatically.</p><label class="field">Store link<input id="share-url" readonly value="${esc(location.href.split('#')[0] + '#store/' + b.dataset.id)}"></label>`,
        button('Copy link', 'copy-link')
      );
      break;
  }
});
