let searchTab = 'products',
  searchCategory = 'All categories',
  searchPage = 1,
  searchUnavailable = false;
function searchableStore(s) {
  return s && s.store_status !== 'SUSPENDED' && s.store_status !== 'INACTIVE';
}
function searchResults() {
  const term = query.toLowerCase(),
    products = state.products.filter(
      (p) =>
        published(p) &&
        searchableStore(store(p.store)) &&
        (!term || [p.name, p.description, p.category].join(' ').toLowerCase().includes(term)) &&
        (searchCategory === 'All categories' || p.category === searchCategory)
    ),
    shops = stores
      .map((s) => store(s.id))
      .filter(
        (s) =>
          searchableStore(s) &&
          (!term || [s.name, s.description, s.location].join(' ').toLowerCase().includes(term))
      ),
    result = searchTab === 'products' ? products : shops,
    total = result.length,
    pageCount = Math.max(1, Math.ceil(total / 6));
  searchPage = Math.min(searchPage, pageCount);
  const shown = result.slice((searchPage - 1) * 6, searchPage * 6);
  return `<main class="wrap" id="main"><div class="page-top"><div><span class="eyebrow">A marketplace of possibilities</span><h1>${query ? 'Results for “' + esc(query) + '”' : 'Find your next good thing.'}</h1><p class="subheading">Discover products and the independent stores behind them.</p></div><a class="text-link" href="#explore">Back to your feed ${icon('arrow')}</a></div><div class="search-results-toolbar"><div class="buyer-order-tabs" role="group" aria-label="Search result type"><button class="chip ${searchTab === 'products' ? 'active' : ''}" data-action="search-result-tab" data-value="products" aria-pressed="${searchTab === 'products'}">Products</button><button class="chip ${searchTab === 'stores' ? 'active' : ''}" data-action="search-result-tab" data-value="stores" aria-pressed="${searchTab === 'stores'}">Stores</button></div>${searchTab === 'products' ? `<label class="field">Category<select id="search-result-category">${['All categories', ...new Set(state.products.filter((p) => published(p)).map((p) => p.category))].map((c) => `<option ${c === searchCategory ? 'selected' : ''}>${esc(c)}</option>`).join('')}</select></label>` : ''}</div>${searchCategory !== 'All categories' && searchTab === 'products' ? `<div class="search-active-filter"><span>${esc(searchCategory)}</span><button class="text-link" data-action="search-clear-category">Clear category</button></div>` : ''}${searchUnavailable ? `<section class="card stack payment-status"><span class="task-icon">${icon('search')}</span><h2>Search is taking a moment.</h2><p>The search service is temporarily unavailable. Your search and filters are saved here.</p><button class="btn" data-action="search-retry">Try again</button><a class="text-link" href="#explore">Browse the feed instead →</a></section>` : shown.length ? `<p class="caption search-match-count">${total} sample ${searchTab === 'products' ? 'product' : 'store'} match${total === 1 ? '' : 'es'}${pageCount > 1 ? ' · Page ' + searchPage + ' of ' + pageCount : ''}</p>${searchTab === 'products' ? `<div class="storefront-product-grid">${shown.map((p) => `<div class="search-product-result">${storefrontCard(p)}<a href="#store/${p.store}" class="search-result-store">${storeAvatar(store(p.store), 'avatar')}<span>${esc(store(p.store).name)}</span>${icon('chevron')}</a></div>`).join('')}</div>` : `<div class="search-store-grid">${shown.map((s) => `<article class="card stack">${storeAvatar(s)}<h2>${esc(s.name)}</h2><span class="caption">${esc(s.location)}</span><p>${esc(s.description)}</p><a class="btn secondary" href="#store/${s.id}">Visit store ${icon('arrow')}</a></article>`).join('')}</div>`}${pageCount > 1 ? `<nav class="search-pagination" aria-label="Search pages"><button class="btn secondary small" data-action="search-result-page" data-value="${searchPage - 1}" ${searchPage === 1 ? 'disabled' : ''}>Previous</button><span>Page ${searchPage} of ${pageCount}</span><button class="btn secondary small" data-action="search-result-page" data-value="${searchPage + 1}" ${searchPage === pageCount ? 'disabled' : ''}>Next</button></nav>` : ''}` : `<section class="card stack payment-status"><span class="task-icon">${icon('search')}</span><h2>No ${searchTab} found this time.</h2><p>Try a shorter phrase${searchCategory !== 'All categories' ? ' or clear the category filter' : ''}. You can also search ${searchTab === 'products' ? 'stores' : 'products'}.</p>${searchCategory !== 'All categories' && searchTab === 'products' ? '<button class="btn secondary" data-action="search-clear-category">Clear category</button>' : ''}<button class="text-link" data-action="search-result-tab" data-value="${searchTab === 'products' ? 'stores' : 'products'}">Search ${searchTab === 'products' ? 'stores' : 'products'} instead →</button><a class="text-link" href="#explore">Explore the feed →</a></section>`}<details class="auth-preview-controls section-gap"><summary>Search preview states</summary><p>Local sample results. Store search needs a new backend contract. Newly published products may take time to appear in the production index.</p><button class="text-link" data-action="search-unavailable">Preview temporary unavailability</button></details></main>`;
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-action]');
  if (!b) return;
  const a = b.dataset.action;
  if (a === 'search-result-tab') {
    searchTab = b.dataset.value;
    searchPage = 1;
    render();
  }
  if (a === 'search-clear-category') {
    searchCategory = 'All categories';
    searchPage = 1;
    render();
  }
  if (a === 'search-result-page') {
    searchPage = Math.max(1, Number(b.dataset.value));
    render();
    window.scrollTo(0, 0);
  }
  if (a === 'search-unavailable') {
    searchUnavailable = true;
    render();
  }
  if (a === 'search-retry') {
    searchUnavailable = false;
    render();
  }
});
document.addEventListener('change', (e) => {
  if (e.target.id === 'search-result-category') {
    searchCategory = e.target.value;
    searchPage = 1;
    render();
  }
});
