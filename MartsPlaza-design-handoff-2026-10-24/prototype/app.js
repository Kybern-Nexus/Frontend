'use strict';
const $ = (s) => document.querySelector(s);
const esc = (s) =>
  String(s ?? '').replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]
  );
const money = (n) =>
  new Intl.NumberFormat('en-NG', {
    style: 'currency',
    currency: 'NGN',
    maximumFractionDigits: 2,
  }).format(n);
const icons = {
  search: '<circle cx="10.8" cy="10.8" r="6.8"/><path d="m16 16 5 5"/>',
  bag: '<path d="M5 7h14l1 14H4L5 7Z"/><path d="M8 8V6a4 4 0 0 1 8 0v2"/>',
  heart:
    '<path d="M20.8 4.7a5.5 5.5 0 0 0-7.8 0L12 5.8l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.5a5.5 5.5 0 0 0 0-7.8Z"/>',
  chat: '<path d="M21 11a8.5 8.5 0 0 1-9 8 10 10 0 0 1-4-.8L3 20l1.5-4.5A8 8 0 0 1 3 11a8.5 8.5 0 0 1 9-8 8.5 8.5 0 0 1 9 8Z"/><path d="M8 10h8M8 14h5"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21v-2a8 8 0 0 1 16 0v2"/>',
  arrow: '<path d="M4 12h16m-6-6 6 6-6 6"/>',
  chevron: '<path d="m9 5 7 7-7 7"/>',
  down: '<path d="m6 9 6 6 6-6"/>',
  pin: '<path d="M19 10c0 6-7 11-7 11S5 16 5 10a7 7 0 1 1 14 0Z"/><circle cx="12" cy="10" r="2"/>',
  check: '<path d="m5 12 4 4L19 6"/>',
  shield: '<path d="m12 2 8 4v6c0 5-8 10-8 10s-8-5-8-10V6l8-4Z"/><path d="m8 12 3 3 5-6"/>',
  spark: '<path d="m12 3 2.5 6.5L21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5L12 3Z"/>',
  truck:
    '<path d="M2 5h12v12H2zm12 5h4l4 4v3h-8"/><circle cx="6" cy="18" r="2"/><circle cx="18" cy="18" r="2"/>',
  box: '<path d="m12 2 9 5v10l-9 5-9-5V7l9-5Zm-9 5 9 5 9-5M12 12v10M7.5 4.5l9 5"/>',
  home: '<path d="m3 10 9-8 9 8v11h-7v-7h-4v7H3V10Z"/>',
  grid: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
  wallet: '<path d="M20 6H5a2 2 0 0 1 0-4h13v4M3 4v15a2 2 0 0 0 2 2h15V6M20 11h-6v5h6"/>',
  settings:
    '<path d="M3 6h18M3 12h18M3 18h18"/><circle cx="8" cy="6" r="2" fill="currentColor"/><circle cx="16" cy="12" r="2" fill="currentColor"/><circle cx="8" cy="18" r="2" fill="currentColor"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  minus: '<path d="M5 12h14"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  bell: '<path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"/>',
  shirt: '<path d="m8 3-6 4 3 5 3-2v11h8V10l3 2 3-5-6-4a4 4 0 0 1-8 0Z"/>',
  phone: '<rect x="6" y="2" width="12" height="20" rx="2"/><path d="M10 18h4"/>',
  leaf: '<path d="M20 3C7 1 1 9 6 16s16 2 14-13ZM5 20 16 9"/>',
  star: '<path d="m12 2 3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1 3-6Z"/>',
  book: '<path d="M12 5v16M3 3c3-1 6 0 9 2 3-2 6-3 9-2v16c-3-1-6 0-9 2-3-2-6-3-9-2V3Z"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  thumb:
    '<path d="M8 21H3V10h5m0 11h10a2 2 0 0 0 2-2l2-8a2 2 0 0 0-2-2h-6l1-5a2 2 0 0 0-4-1l-3 7v11Z"/>',
  send: '<path d="m22 2-7 20-4-9-9-4 20-7ZM11 13 22 2"/>',
  edit: '<path d="m16 3 5 5L8 21H3v-5L16 3ZM13 6l5 5"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 1v2m0 18v2M1 12h2m18 0h2M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7h.01"/>',
  logout: '<path d="M9 3H3v18h6m5-14 5 5-5 5m-5-5h10"/>',
};
function icon(n) {
  return `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">${icons[n] || icons.box}</svg>`;
}
const stores = [
  {
    id: 1,
    name: 'Everyday Living',
    initials: 'el',
    location: 'Ikeja, Lagos',
    description:
      'Thoughtful essentials for the spaces you call home. Find practical pieces, ask us anything, and make yourself a good deal.',
    address: '18 Allen Avenue, Ikeja, Lagos',
    rating: '4.8',
    reviews: 124,
  },
  {
    id: 2,
    name: 'The Good Thread',
    initials: 'gt',
    location: 'Yaba, Lagos',
    description:
      'Easy pieces for your everyday rotation. Good fits, considered details and plenty of room to make them yours.',
    address: '24 Herbert Macaulay Way, Yaba, Lagos',
    rating: '4.9',
    reviews: 86,
  },
  {
    id: 3,
    name: 'Pocket Tech',
    initials: 'pt',
    location: 'Lekki, Lagos',
    description:
      'Useful tech and little upgrades for a more connected day. Clear product information and friendly service.',
    address: '12 Admiralty Way, Lekki, Lagos',
    rating: '4.7',
    reviews: 59,
  },
];
const initialProducts = [
  {
    id: 1,
    name: 'Breeze standing fan',
    store: 1,
    price: 38500,
    stock: 12,
    category: 'Home & living',
    image: 'fan.jpg',
    negotiable: true,
    likes: 42,
    description:
      'A practical standing fan for your living room, workspace or bedroom. Choose your preferred setting and keep the air moving.',
    variants: ['Black'],
    unit: 'item',
  },
  {
    id: 2,
    name: 'The everyday cotton tee',
    store: 2,
    price: 12500,
    stock: 24,
    category: 'Fashion',
    image: 't-shirt.jpg',
    negotiable: true,
    likes: 67,
    description:
      'The easy-going staple your wardrobe will thank you for. A regular-fit cotton tee with a clean neckline and a comfortable everyday feel.',
    variants: ['S', 'M', 'L', 'XL'],
    unit: 'item',
  },
  {
    id: 3,
    name: 'Classic white low-top sneakers',
    store: 2,
    price: 24000,
    stock: 8,
    category: 'Fashion',
    image: 'image-34.jpg',
    negotiable: true,
    likes: 93,
    description:
      'Clean lines, a versatile white finish and an easy everyday silhouette. Pair them with your favourite jeans or dress them up your own way.',
    variants: ['39', '40', '41', '42', '43'],
    unit: 'pair',
  },
  {
    id: 4,
    name: 'Clear magnetic phone case',
    store: 3,
    price: 8500,
    stock: 18,
    category: 'Electronics',
    image: 'image-32.jpg',
    negotiable: false,
    likes: 31,
    description:
      'A clear protective case with a magnetic ring. Check the exact phone model before ordering; the selected model is included in your order.',
    variants: ['iPhone 14 Pro', 'iPhone 15 Pro'],
    unit: 'item',
  },
  {
    id: 5,
    name: 'Syinix electric kettle · 2.2 L',
    store: 1,
    price: 18500,
    stock: 7,
    category: 'Home & living',
    image: 'image-33.jpg',
    negotiable: true,
    likes: 24,
    description:
      'A 2.2-litre electric kettle for your daily tea, coffee and kitchen routine. The listing photo shows the merchant-supplied model and packaging.',
    variants: ['Black / steel'],
    unit: 'item',
  },
  {
    id: 6,
    name: 'DuraVolt solar power kit',
    store: 3,
    price: 95000,
    stock: 4,
    category: 'Electronics',
    image: 'duravolt.jpg',
    negotiable: true,
    likes: 56,
    description:
      'A portable solar kit for everyday backup needs. Ask the merchant to confirm the included accessories and power requirements before ordering.',
    variants: ['Standard kit'],
    unit: 'kit',
  },
];
const fresh = () => ({
  products: JSON.parse(JSON.stringify(initialProducts)),
  saved: [],
  liked: [],
  cart: [],
  orders: [],
  disputes: [],
  messages: {},
  offers: {},
  controller: 'Marts',
  reviewPending: false,
  settings: {
    automatic: true,
    reserve: false,
    style: 'Balanced',
    priority: 'Protect margins',
    minimum: 33000,
  },
  verified: false,
  stockHistory: [],
  notices: [],
  notes: {},
});
let state;
try {
  state = JSON.parse(localStorage.getItem('martsplaza-preview-v1')) || fresh();
} catch {
  state = fresh();
}
// Compatibility for previews saved before the assistant was renamed to Marts.
if (state.controller === 'PricePal') state.controller = 'Marts';
for (const meta of Object.values(state.conversationStates || {}))
  if (meta.controller === 'PricePal') meta.controller = 'Marts';
for (const thread of Object.values(state.messages || {}))
  for (const message of thread)
    if (message.who === 'assistant' && typeof message.text === 'string')
      message.text = message.text.replace(/PricePal/g, 'Marts');
let route,
  category = 'All finds',
  query = '',
  sort = 'Recommended',
  maxPrice = 0,
  filters = false,
  storeTab = 'Shop',
  quantity = 1,
  variant = '',
  lastFocus = null,
  toastTimer,
  locationLabel = 'Lagos, Nigeria',
  fulfilment = 'delivery';
const product = (id) => state.products.find((p) => p.id === Number(id));
const store = (id) =>
  Number(id) === 1 && state.profile ? storeProfile() : stores.find((s) => s.id === Number(id));
function persist() {
  try {
    localStorage.setItem('martsplaza-preview-v1', JSON.stringify(state));
  } catch {
    toast('This browser could not save the preview. Keep this tab open.');
  }
}
function toast(msg) {
  clearTimeout(toastTimer);
  $('#toast').textContent = msg;
  $('#toast').classList.add('show');
  toastTimer = setTimeout(() => $('#toast').classList.remove('show'), 3500);
}
function go(path) {
  if (location.hash === '#' + path) render();
  else location.hash = path;
}
function pill(label, type = '', ico = '') {
  return `<span class="pill ${type}">${ico ? icon(ico) : ''}${esc(label)}</span>`;
}
function button(label, action, cls = '', id = '') {
  return `<button class="btn ${cls}" data-action="${action}" ${id !== '' ? `data-id="${id}"` : ''}>${label}</button>`;
}
function amount(p, q = 1, price = p.price) {
  return price * q;
}
function image(p, cls = '') {
  return `<img class="${cls}" src="${p.mediaUrl ? esc(p.mediaUrl) : 'assets/' + esc(p.image)}" alt="${esc(p.name)}" loading="lazy">`;
}
function storeIdentity(s) {
  return `${storeAvatar(s)}<span class="grow"><strong>${esc(s.name)}</strong><small>${esc(s.location)} · ${s.id !== 1 || state.verified ? 'Identity verified' : 'Verification pending'}</small></span>`;
}
function quantityControl(id, value, context = 'detail') {
  return `<div class="quantity" aria-label="Quantity"><button data-action="qty" data-id="${id}" data-context="${context}" data-delta="-1" aria-label="Decrease quantity">${icon('minus')}</button><span aria-live="polite">${value}</span><button data-action="qty" data-id="${id}" data-context="${context}" data-delta="1" aria-label="Increase quantity">${icon('plus')}</button></div>`;
}
function savedButton(p) {
  return `<button class="icon-btn save ${state.saved.includes(p.id) ? 'selected' : ''}" data-action="save" data-id="${p.id}" aria-label="${state.saved.includes(p.id) ? 'Unsave' : 'Save'} ${esc(p.name)}" aria-pressed="${state.saved.includes(p.id)}">${icon('heart')}</button>`;
}
function productCard(p) {
  const s = store(p.store);
  return `<article class="product-card">${savedButton(p)}<a class="product-photo" href="#product/${p.id}">${image(p)}${p.negotiable ? pill('Let’s talk price', '', 'chat') : pill('Great at this price')}</a><div class="product-meta"><a class="store-line" href="#store/${s.id}">${esc(s.name)} ${icon('shield')} <span>· ${esc(s.location.split(',')[0])}</span></a><a href="#product/${p.id}" class="product-name">${esc(p.name)}</a><div class="price-row"><span class="product-price">${money(p.price)}</span><button class="like ${state.liked.includes(p.id) ? 'selected' : ''}" data-action="like" data-id="${p.id}" aria-label="Like ${esc(p.name)}" aria-pressed="${state.liked.includes(p.id)}">${icon('thumb')} ${p.likes + (state.liked.includes(p.id) ? 1 : 0)}</button></div><div class="caption">${p.stock > 0 ? `${p.stock < 5 ? 'Only ' + p.stock + ' left' : 'Available'} · per ${esc(p.unit)}` : 'Currently unavailable'}</div></div></article>`;
}
function header() {
  const merchant =
    [
      'merchant',
      'inventory',
      'selling',
      'proceeds',
      'merchant-orders',
      'merchant-messages',
      'store-setup',
      'product-editor',
      'merchant-report',
      'merchant-payouts',
      'merchant-verification',
      'merchant-cases',
      'merchant-case',
      'merchant-pickups',
      'pickup-order',
    ].includes(route[0]) ||
    (['notifications', 'support', 'support-requests', 'system-states'].includes(route[0]) &&
      state.session?.role === 'merchant');
  const support = route[0] === 'support-workspace';
  const sid = route[0] === 'store' ? Number(route[1]) : null;
  const inStore = sid
    ? store(sid)
    : route[0] === 'product'
      ? store(product(route[1])?.store)
      : null;
  $('#header').innerHTML =
    `<div class="topbar"><a class="logo" href="#explore" aria-label="MartsPlaza home"><img src="assets/logo.svg" alt="MartsPlaza"></a><form class="search" id="search-form" role="search">${icon('search')}<input id="search-input" name="search" maxlength="100" value="${esc(query)}" placeholder="${inStore ? 'Search ' + esc(inStore.name) : 'What are you looking for today?'}" aria-label="${inStore ? 'Search this store' : 'Search marketplace'}"><kbd>/</kbd><button aria-label="Search">${icon('arrow')}</button></form><nav class="header-actions" aria-label="Account"><button class="header-action feed-search-toggle" data-action="toggle-feed-search" aria-label="Search the feed">${icon('search')}</button><a class="header-action" href="#messages">${icon('chat')}<span class="action-name">Messages</span></a><a class="header-action" href="#saved">${icon('heart')}<span class="action-name">Saved</span></a><a class="header-action" href="#cart">${icon('bag')}${state.cart.length ? `<b class="bubble">${state.cart.length}</b>` : ''}<span class="action-name">Cart</span></a><button class="header-action appearance-button" data-action="appearance" aria-label="Appearance">${icon('sun')}</button><button class="header-action" data-action="account" aria-label="Account">${icon('user')}</button></nav></div><div class="contextbar"><nav class="context-links" aria-label="Main navigation">${inStore ? `<a href="#store/${inStore.id}" class="active">${esc(inStore.name)}</a><a href="#explore">Explore MartsPlaza ${icon('arrow')}</a>` : `<a href="#explore" class="${route[0] === 'explore' ? 'active' : ''}">Discover</a><a href="#orders" class="${route[0] === 'orders' ? 'active' : ''}">My orders</a><a href="#notifications" class="${route[0] === 'notifications' ? 'active' : ''}">Updates</a>`}</nav><button class="location" data-action="location">${icon('pin')}${esc(locationLabel)} ${icon('down')}</button><a href="#store-setup" class="btn seller-header small">Open a store ${icon('arrow')}</a></div>`;
  $('#footer').innerHTML =
    `<div class="footer"><div><strong>MartsPlaza.</strong> Your market. Your people. Your kind of deal.<p>Interactive prototype · Direction A · All stores, prices and transactions are illustrative.</p></div><nav><a href="#system">Brand & components</a><a href="#support">Help & support</a><button class="text-link" data-action="reset">Reset demo</button></nav></div>`;
}
function mobileNav() {
  return `<nav class="mobile-nav" aria-label="Mobile navigation">${[
    ['explore', 'grid', 'Discover'],
    ['saved', 'heart', 'Saved'],
    ['messages', 'chat', 'Messages'],
    ['orders', 'box', 'Orders'],
  ]
    .map(
      ([r, i, l]) =>
        `<a href="#${r}" class="${(r.startsWith('merchant-report/') ? route.slice(0, 2).join('/') === r.split('/').slice(0, 2).join('/') : route[0] === r) ? 'active' : ''}">${icon(i)}${l}</a>`
    )
    .join('')}</nav>`;
}
function breadcrumbs(items) {
  return `<nav class="breadcrumbs" aria-label="Breadcrumb">${items.map((a, i) => `${i ? icon('chevron') : ''}${a[1] ? `<a href="#${a[1]}">${esc(a[0])}</a>` : `<span>${esc(a[0])}</span>`}`).join('')}</nav>`;
}
const categories = [
  ['All finds', 'grid'],
  ['Fashion', 'shirt'],
  ['Home & living', 'home'],
  ['Electronics', 'phone'],
  ['Food & groceries', 'leaf'],
  ['Beauty', 'spark'],
  ['Books & more', 'book'],
];
function browseList(list, scope = 'market') {
  let result = list.filter(
    (p) =>
      published(p) &&
      (category === 'All finds' || p.category === category) &&
      (!query ||
        `${p.name} ${store(p.store).name} ${p.category}`
          .toLowerCase()
          .includes(query.toLowerCase()))
  );
  if (maxPrice > 0) result = result.filter((p) => p.price <= maxPrice);
  if (sort === 'Price: low to high') result.sort((a, b) => a.price - b.price);
  if (sort === 'Price: high to low') result.sort((a, b) => b.price - a.price);
  if ($('#negotiate-only')?.checked) result = result.filter((p) => p.negotiable);
  return `<div class="category-row" aria-label="Product categories">${categories.map(([c, i]) => `<button class="chip ${category === c ? 'active' : ''}" data-action="category" data-value="${esc(c)}" aria-pressed="${category === c}">${icon(i)}${c}</button>`).join('')}</div><div class="feed-toolbar"><span class="caption">${query ? `Results for “${esc(query)}” · ` : ''}${result.length} ${scope === 'market' ? 'good finds' : 'products in this store'}</span><div class="flex"><button class="chip" data-action="filters">${icon('settings')} Filters</button><label>Sort by <select id="sort" aria-label="Sort products">${['Recommended', 'Price: low to high', 'Price: high to low'].map((s) => `<option ${sort === s ? 'selected' : ''}>${s}</option>`).join('')}</select></label></div></div>${filters ? `<div class="filter-panel"><label class="field">Availability<select id="availability"><option>Available products</option></select></label><label class="field">Price up to<input id="max-price" inputmode="numeric" type="number" placeholder="Any price" min="0" value="${maxPrice || ''}"></label><button class="btn small" data-action="apply-filters">Apply filters</button><button class="text-link" data-action="clear-filters">Clear filters</button></div>` : ''}<div class="product-grid" id="product-results">${result.map(productCard).join('')}</div>${!result.length ? empty('No matching finds just yet', scope === 'market' ? 'Try a different search or category. This preview includes a small sample catalog.' : 'No items match in this shop. You can search the wider marketplace with a separate action.', scope === 'market' ? 'Clear search' : 'Search all of MartsPlaza', scope === 'market' ? 'clear-filters' : 'market-search', 'search') : ''}`;
}
function explore() {
  return renderSocialFeed();
}
function reviews(s) {
  return `<section class="card narrow"><div class="between"><div><h2>${s.rating} out of 5</h2><p>${s.reviews} illustrative verified-purchase reviews</p></div>${pill('Sample reviews')}</div>${[
    [
      'Tomi A.',
      'Easy to buy, easy to love.',
      'The store answered my questions and kept me updated. A really straightforward experience.',
    ],
    [
      'Damilola O.',
      'A helpful conversation',
      'I checked the exact option before ordering. The product matched what we agreed.',
    ],
  ]
    .map(
      ([name, title, body]) =>
        `<article class="review"><div class="between"><h3>${name}</h3><span class="stars">★★★★★</span></div><small class="muted">Verified buyer · Illustrative review</small><p><strong>${title}</strong><br>${body}</p><div class="review-reply"><strong>${esc(s.name)} replied</strong><br>Thank you for shopping with us. We’re happy we could help.</div></article>`
    )
    .join(
      ''
    )}<p class="caption" style="margin-top:18px">Product and store reviews remain separate. A buyer’s original review is preserved; later updates appear as follow-up comments.</p></section>`;
}
function empty(title, copy, label, action, ico = 'bag') {
  return `<section class="empty"><div class="empty-symbol">${icon(ico)}</div><h2>${title}</h2><p>${copy}</p>${button(label, action)}</section>`;
}
function legacySaved() {
  return `<main class="wrap" id="main"><div class="page-top"><div><span class="eyebrow">A little list of possibilities</span><h1>Saved for another day</h1><p class="subheading">Private to you. Saving doesn’t reserve stock or preserve a price.</p></div></div>${state.saved.length ? `<div class="product-grid">${state.saved.map(product).filter(Boolean).map(productCard).join('')}</div>` : empty('Something caught your eye?', 'Tap the heart on a product to keep it here. Your saved list is just for you.', 'Discover good finds', 'explore', 'heart')}</main>`;
}
function cartLine(c, editable = true) {
  const p = product(c.id);
  if (p.kind === 'measured') return measuredCartLine(c, editable);
  return `<div class="cart-line">${image(p)}<div class="grow"><a href="#product/${p.id}"><h3>${esc(p.name)}</h3></a><p>${esc(c.variant)} · ${esc(p.unit)}</p>${c.agreed ? pill('Agreed price', 'orange') : ''}${c.reservationExpires ? `<p class="caption">${c.reservationExpires > Date.now() ? 'Sample reservation until ' + date(c.reservationExpires) : 'Reservation expired; agreed price remains subject to availability.'}</p>` : ''}${editable ? quantityControl(c.id, c.qty, 'cart') : ''}</div><div><strong class="product-price">${money(c.price * c.qty)}</strong>${editable ? `<br><button class="text-link" data-action="remove-cart" data-id="${c.id}">Remove</button>` : `<p class="caption">Qty ${c.qty}</p>`}</div></div>`;
}
function legacyCart() {
  const groups = [...new Set(state.cart.map((c) => product(c.id).store))];
  return `<main class="wrap" id="main"><div class="page-top"><div><span class="eyebrow">Almost yours</span><h1>Your shopping bag</h1><p class="subheading">One bag, independent shops. Check out with each store separately.</p></div><a class="text-link" href="#explore">Keep exploring ${icon('arrow')}</a></div>${
    groups.length
      ? `<div class="two-col"><div>${groups
          .map((sid) => {
            const s = store(sid),
              items = state.cart.filter((c) => product(c.id).store === sid);
            return `<section class="card cart-group"><a href="#store/${s.id}" class="flex">${storeIdentity(s)}</a>${items.map((c) => cartLine(c)).join('')}<div class="card-footer"><span class="body-sm">Goods subtotal <strong>${money(items.reduce((a, c) => a + c.price * c.qty, 0))}</strong></span><a class="btn small" href="#checkout/${sid}">Checkout this store ${icon('arrow')}</a></div></section>`;
          })
          .join(
            ''
          )}</div><aside class="card stack"><h3>A clear deal, every time</h3><p>Each store has its own order, payment and delivery options. Items from other shops stay in your bag.</p><div class="info-box">${icon('info')} Your stock is secured when payment is confirmed. Agreed prices have their own expiry.</div><p class="caption">Sample data only. No checkout in this preview charges money.</p></aside></div>`
      : empty(
          'Your next good find is waiting',
          'Browse the marketplace, talk price or add a favourite at its listed price.',
          'Explore MartsPlaza',
          'explore'
        )
  }</main>`;
}
function legacyCheckout() {
  const sid = Number(route[1]),
    s = store(sid),
    items = state.cart.filter((c) => product(c.id).store === sid);
  if (!s || !items.length)
    return `<main class="wrap" id="main">${empty('This bag is ready for a new find', 'Add a product from this store to try the checkout flow.', 'Explore the marketplace', 'explore')}</main>`;
  if (fulfilment === 'pickup' && s.pickup === false) fulfilment = 'delivery';
  if (fulfilment === 'delivery' && s.delivery === false) fulfilment = 'pickup';
  const total = items.reduce((a, c) => a + c.price * c.qty, 0);
  return `<main class="wrap" id="main">${breadcrumbs([['Shopping bag', 'cart'], ['Checkout with ' + s.name]])}<div class="page-top"><div><span class="eyebrow">One shop. One clear order.</span><h1>Checkout with ${esc(s.name)}</h1></div>${pill('Simulated checkout', 'orange', 'shield')}</div><form id="checkout-form" class="two-col"><div class="stack"><section class="card"><h3 class="checkout-step"><span class="step-num">1</span>Your details</h3><div class="form-grid"><label class="field">Name<input name="name" required value="Tomi Ade" autocomplete="off"></label><label class="field">Contact number<input name="phone" required value="08000000000" pattern="[0-9+ ()-]{8,16}" autocomplete="off"><small>Use the provided sample details.</small></label></div></section><section class="card"><h3 class="checkout-step"><span class="step-num">2</span>How would you like to receive it?</h3><div class="stack"><label class="radio-card"><input type="radio" name="fulfilment" value="delivery" ${s.delivery === false ? 'disabled' : ''} ${fulfilment === 'delivery' ? 'checked' : ''}><span><strong>Store-arranged delivery · ${money(2500)}</strong><small>Illustrative quote · Preparing within 2 days, estimated arrival 1–3 days after dispatch.</small></span></label><label class="radio-card"><input type="radio" name="fulfilment" value="pickup" ${s.pickup === false ? 'disabled' : ''} ${fulfilment === 'pickup' ? 'checked' : ''}><span><strong>Physical-store pickup · Free</strong><small>${esc(s.address)}. Ready within 2 days. Collect within 7 days after readiness and notice.</small></span></label><div id="address-fields" class="${fulfilment === 'pickup' ? 'hidden' : ''}"><label class="field">Delivery address<input name="address" id="address" ${fulfilment === 'delivery' ? 'required' : ''} value="12 Sample Street, Ikeja, Lagos" autocomplete="off"></label></div></div></section><div class="info-box">${icon('shield')} Intended product model: payment is held by a financial partner until the applicable release conditions are met. This prototype simulates that model; no provider is connected.</div></div><aside class="card stack"><h3>Your order</h3>${items.map((c) => cartLine(c, false)).join('')}<div class="summary"><div class="between"><span>Goods</span><strong>${money(total)}</strong></div><div class="between"><span>Delivery <small>(sample)</small></span><strong id="delivery-value">${money(fulfilment === 'pickup' ? 0 : 2500)}</strong></div><div class="between total"><span>Total</span><strong id="checkout-total" data-subtotal="${total}">${money(total + (fulfilment === 'pickup' ? 0 : 2500))}</strong></div></div><p class="caption">No commission or provider fee is invented in this preview. Commercial rates are still open.</p><button type="submit" class="btn full">Review & simulate payment ${icon('arrow')}</button><a href="#cart" class="text-link">Back to your bag</a></aside></form></main>`;
}
function seedConversation(p) {
  if (!state.messages[p.store])
    state.messages[p.store] = [
      {
        who: 'assistant',
        text: `Hi, welcome to ${store(p.store).name}! I’m Marts, the automated store assistant. What would you like to know about ${p.name.toLowerCase()}?`,
      },
    ];
}
function offerCard(p) {
  const o = state.offers[p.id];
  if (!o || !p.negotiable) return '';
  if (o.accepted)
    return `<section class="chat-offer"><span class="eyebrow">Deal accepted</span><h3>${esc(p.name)}</h3><p>${esc(o.variant)} · ${o.qty} ${esc(p.unit)} · ${money(o.price * o.qty)}</p><a class="btn secondary full" href="#cart">View accepted selection</a><p>Payment remains a separate step.</p></section>`;
  const expired = Date.now() > o.expires;
  return `<section class="chat-offer"><span class="eyebrow">${expired ? 'Expired offer' : 'Your current offer'}</span><h3>${esc(p.name)}</h3><p>${esc(o.variant)} · ${o.qty} ${esc(p.unit)}${o.qty > 1 ? 's' : ''}</p><div class="offer-price">${money(o.price * o.qty)}</div><p>${money(o.price)} per ${esc(p.unit)}<br>Price valid until ${date(o.expires)}.<br>Delivery confirmed at checkout. Payment secures stock.</p>${button(expired ? 'Ask for a new offer' : 'Review deal', expired ? 'refresh-offer' : 'review-deal', 'full small', p.id)}</section>`;
}
function date(time) {
  return (
    new Date(time).toLocaleString('en-NG', {
      day: 'numeric',
      month: 'short',
      hour: 'numeric',
      minute: '2-digit',
      timeZone: 'Africa/Lagos',
    }) + ' WAT'
  );
}
function legacyOrders() {
  return `<main class="wrap" id="main"><div class="page-top"><div><span class="eyebrow">Every step, in one place</span><h1>Your orders</h1><p class="subheading">Track your purchases, confirm receipt or get help with an item.</p></div></div>${state.orders.length ? `<div class="order-list">${state.orders.map((o) => `<section class="card"><div class="order-top"><div><h3>${esc(store(o.store).name)} <span class="caption">· ${o.id}</span></h3><span class="caption">Placed ${date(o.created)}</span></div>${pill(o.disputed ? 'Item issue reported' : o.status, o.disputed ? 'orange' : o.status === 'Completed' ? 'green' : '')}</div>${o.items.map((c) => cartLine(c, false)).join('')}<div class="between" style="margin-top:20px"><strong class="body-sm">Total ${money(o.total)}</strong><a href="#order/${o.id}" class="btn secondary small">View order ${icon('arrow')}</a></div></section>`).join('')}</div>` : empty('Your first good find is still out there', 'Orders from the simulated checkout will appear here. You can also load a sample order to explore after-sales screens.', 'Load a sample order', 'sample-order', 'box')}</main>`;
}
function legacyOrderDetail() {
  const o = state.orders.find((o) => o.id === route[1]);
  if (!o) return notFound();
  const delivered = ['Handover verified', 'Completed'].includes(o.status);
  const cancelled = o.status === 'Cancelled';
  return `<main class="wrap" id="main">${breadcrumbs([['Orders', 'orders'], [o.id]])}<div class="page-top"><div><span class="eyebrow">${esc(store(o.store).name)}</span><h1>Your order, step by step</h1><p class="subheading">${o.id} · ${date(o.created)}</p></div>${pill(o.disputed ? 'Affected item funds held' : o.status, o.disputed ? 'orange' : delivered ? 'green' : '')}</div><div class="two-col"><section class="card"><h3>${cancelled ? 'Order cancelled' : o.disputed ? 'We’re helping with your item' : o.status === 'Completed' ? 'Thanks for confirming receipt' : delivered ? 'Your handover is verified' : o.fulfilment === 'pickup' ? 'We’ll let you know when it’s ready' : 'A good find is on its way'}</h3>${o.cancelDeadline && o.status !== 'Cancelled' ? `<div class="info-box warning">Affected dispatch is paused. Cancel sooner at any time, or accept revised terms before ${date(o.cancelDeadline)}. A merchant reply alone does not reset the deadline.</div>` : ''}${cancelled ? '<div class="info-box">Cancellation recorded. Sample refund is pending; no real funds were moved.</div>' : ''}${o.items.map((c) => cartLine(c, false)).join('')}<ul class="timeline"><li class="done"><span class="dot">${icon('check')}</span><div><strong>Payment confirmed</strong><small>Sample payment held by the simulated financial partner.</small></div></li><li class="${delivered || o.status === 'Dispatched' ? 'done' : 'current'}"><span class="dot"></span><div><strong>${o.fulfilment === 'pickup' ? 'Preparing for pickup' : 'Preparing your order'}</strong><small>Promised within 2 days of payment in this sample.</small></div></li><li class="${delivered ? 'done' : o.status === 'Dispatched' ? 'current' : ''}"><span class="dot"></span><div><strong>${o.fulfilment === 'pickup' ? 'Ready for pickup' : 'Dispatched'}</strong><small>${o.fulfilment === 'pickup' ? 'The seven-day collection clock starts after readiness and notice.' : 'Delivery timing is distinct from verified handover.'}</small></div></li><li class="${delivered ? 'done' : ''}"><span class="dot"></span><div><strong>Verified handover</strong><small>Buyer-held code verifies physical handover, not product quality.</small></div></li></ul>${!cancelled && !delivered ? `<div class="handover"><h3>Your handover code</h3><p class="caption">Share only when the goods are physically handed over.</p><div class="code">${o.revealed ? o.code : '••• •••'}</div>${button(o.revealed ? 'Hide code' : 'Show code', 'reveal-code', 'secondary small', o.id)}</div>` : ''}${delivered ? `<div class="info-box ${o.disputed ? 'warning' : 'green'}">${o.disputed ? 'The affected quantity is held while your case is reviewed. Other items follow their normal release rules.' : o.status === 'Completed' ? 'You confirmed receipt. Eligible undisputed proceeds are available to the merchant.' : 'Confirm receipt when you are satisfied, or report a problem. Otherwise eligible proceeds release three days after verified handover.'}</div>` : ''}<div class="flex" style="margin-top:20px;flex-wrap:wrap">${delivered && o.status !== 'Completed' ? button(o.disputed ? 'Confirm undisputed receipt' : 'Confirm receipt', 'confirm-receipt', '', o.id) : ''}${!cancelled ? button('Report an item problem', 'dispute', 'secondary', o.id) : ''}${!delivered && !cancelled ? button('Cancel order', 'cancel-order', 'ghost', o.id) : ''}${o.status === 'Completed' ? button('Review your purchase', 'review-order', 'secondary', o.id) : ''}</div></section><aside class="stack"><section class="card stack"><h3>Order summary</h3><div class="summary"><div class="between"><span>Goods</span><strong>${money(o.items.reduce((a, c) => a + c.qty * c.price, 0))}</strong></div><div class="between"><span>${o.fulfilment === 'pickup' ? 'Pickup' : 'Delivery'}</span><strong>${money(o.delivery)}</strong></div><div class="between total"><span>Total</span><strong>${money(o.total)}</strong></div></div><a class="text-link" href="#messages/${o.items[0].id}">${icon('chat')} Continue the store conversation</a>${o.refundStatus ? `<a class="btn secondary small" href="#return/${o.id}">View refund details ${icon('arrow')}</a>` : ''}</section>${o.disputed ? `<section class="card stack"><h3>Your open case</h3><p>${esc(o.disputeReason || 'Item issue')} · ${o.disputeQty} affected unit(s)</p><p>Human support can be requested immediately. Unresolved cases escalate after 48 hours; escalation doesn’t decide a refund automatically.</p>${returnEligible(o) ? `<a class="btn secondary small" href="#return/${o.id}">Return & refund steps ${icon('arrow')}</a>` : ''}<a class="text-link" href="#support">View support case ${icon('arrow')}</a></section>` : ''}<section class="card stack"><span class="demo-tag">${icon('info')} Preview controls</span><p>Advance this sample order to see what happens after a verified handover.</p>${button('Simulate verified handover', 'handover', 'secondary', o.id)}<p class="caption">No delivery provider or payment service is contacted.</p></section></aside></div></main>`;
}
const merchantLinks = [
  ['merchant', 'grid', 'Overview'],
  ['store-setup', 'home', 'Store setup'],
  ['inventory', 'box', 'Products & stock'],
  ['merchant-messages', 'chat', 'Conversations'],
  ['merchant-report/orders/all', 'bag', 'Orders'],
  ['merchant-pickups', 'home', 'Pickup orders'],
  ['merchant-cases', 'shield', 'Order issues & returns'],
  ['selling', 'spark', 'Marts settings'],
  ['merchant-report/money/all', 'wallet', 'Proceeds'],
  ['merchant-verification', 'shield', 'Bank & verification'],
  ['notifications', 'bell', 'Notifications'],
  ['support', 'chat', 'Help & support'],
];
function workspace(content) {
  return `<div class="workspace"><aside class="workspace-sidebar"><div class="store-card"><span class="avatar dark">el</span><span><strong>${esc(store(1).name)}</strong><small>Merchant workspace</small></span></div>${merchantLinks.map(([r, i, l]) => `<a href="#${r}" class="${(r.startsWith('merchant-report/') ? route.slice(0, 2).join('/') === r.split('/').slice(0, 2).join('/') : route[0] === r) ? 'active' : ''}">${icon(i)}${l}</a>`).join('')}<a href="#store/1">${icon('logout')} View my storefront</a></aside><main id="main" class="workspace-main">${content}</main></div>`;
}
function inventoryTable(items) {
  return `<div class="table-wrap"><table class="table"><thead><tr><th>Product</th><th>Asking price</th><th>Stock</th><th>Marts</th><th>Actions</th></tr></thead><tbody>${items.map((p) => `<tr><td><a href="#${p.status === 'draft' ? 'product-editor' : 'product'}/${p.id}" class="product-cell">${image(p)}<strong>${esc(p.name)} ${p.status === 'draft' ? pill('Draft', 'orange') : ''}</strong></a></td><td>${money(p.price)}</td><td>${pill(p.stock + ' ' + p.unit + (p.stock !== 1 ? 's' : ''), p.stock < 5 ? 'orange' : 'green')}</td><td>${p.negotiable ? 'Negotiable' : 'Fixed price'}</td><td><button class="text-link" data-action="edit-product" data-id="${p.id}">Edit</button> · <button class="text-link" data-action="adjust-stock" data-id="${p.id}">Adjust stock</button></td></tr>`).join('')}</tbody></table></div>`;
}
function legacyInventory() {
  return workspace(
    `<div class="page-top"><div><span class="eyebrow">Your shelves, online</span><h1>Products & inventory</h1><p class="subheading">What you sell is up to you. Keep the details and stock clear.</p></div>${button(icon('plus') + ' Add a product', 'add-product')}</div><div class="card">${inventoryTable(state.products.filter((p) => p.store === 1))}</div><section class="card section-gap"><h3>Recent stock movements</h3>${
      state.stockHistory.length
        ? state.stockHistory
            .slice()
            .reverse()
            .map(
              (h) =>
                `<div class="notice-row">${icon('box')}<div><strong>${esc(h.product)} · ${h.delta > 0 ? '+' : ''}${h.delta}</strong><p>${esc(h.reason)} · ${date(h.at)}</p></div></div>`
            )
            .join('')
        : `<p>Restocking, external sales, damage/loss and corrections will appear here. Recording an external sale changes stock without creating a MartsPlaza payment or commission.</p>`
    }</section>`
  );
}
function selling() {
  return workspace(
    `<div class="page-top"><div><span class="eyebrow">Your instructions. Your control.</span><h1>Let Marts know your way</h1><p class="subheading">Store defaults apply unless a product has its own override.</p></div>${pill('Store defaults', 'orange')}</div><div class="two-col"><form class="card" id="settings-form"><div class="setting-group"><div class="setting-row"><div><h3>Sell within my instructions</h3><p>Marts can negotiate inside your authority while you’re away.</p></div><input class="switch" type="checkbox" name="automatic" aria-label="Allow Marts selling" ${state.settings.automatic ? 'checked' : ''}></div></div><div class="setting-group"><h3>How do you like to sell?</h3><label class="field">Selling style<select name="style">${['Balanced', 'Protect margins', 'Close sales sooner'].map((v) => `<option ${state.settings.style === v ? 'selected' : ''}>${v}</option>`).join('')}</select></label><label class="field" style="margin-top:15px">First priority<select name="priority">${['Protect margins', 'Close sales', 'Welcome new customers', 'Reward loyalty', 'Larger orders'].map((v) => `<option ${state.settings.priority === v ? 'selected' : ''}>${v}</option>`).join('')}</select></label></div><div class="setting-group"><h3>Stock policy</h3><label class="radio-card"><input type="radio" name="reserve" value="no" ${!state.settings.reserve ? 'checked' : ''}><span><strong>Payment secures stock</strong><small>Default. An agreement alone does not reserve quantity.</small></span></label><label class="radio-card" style="margin-top:12px"><input type="radio" name="reserve" value="yes" ${state.settings.reserve ? 'checked' : ''}><span><strong>Reserve after agreement</strong><small>Sample optional policy: reserve for 30 minutes. Price validity remains separate.</small></span></label></div><div class="setting-group"><h3>When the merchant steps in</h3><p>Taking over pauses Marts. Explicit manual control prevents automatic handback. The default inactivity period is 10 minutes, subject to applicable authority and store availability.</p><div class="info-box">No below-minimum automatic review range is configured. A seller can approve a specific exception; Marts cannot approve one on its own.</div></div><button class="btn" type="submit">Save preview settings ${icon('check')}</button></form><aside class="stack"><section class="card stack"><h3>Private means private</h3><p>Effective private minimums and exception gaps belong only in your authorized merchant tools. They never appear in buyer-facing offers.</p><a href="#inventory" class="text-link">Edit product pricing ${icon('arrow')}</a></section><section class="card stack"><h3>Visible defaults</h3><p>Offer validity · 24 hours<br>Optional reservation · 30 minutes<br>Seller inactivity · 10 minutes<br>Below-minimum review range · Unset</p><span class="demo-tag">Settings are saved only in this browser.</span></section></aside></div>`
  );
}
function availableProceeds() {
  return computeAvailableProceeds();
}
function proceeds() {
  const available = availableProceeds();
  const pending = state.orders
    .filter((o) => o.store === 1 && o.status !== 'Completed' && o.status !== 'Cancelled')
    .reduce((a, o) => a + o.items.reduce((x, c) => x + c.price * c.qty, 0), 0);
  return workspace(
    `<div class="page-top"><div><span class="eyebrow">Know where every amount stands</span><h1>Your store proceeds</h1><p class="subheading">Order payment, fund release and bank payout are separate events.</p></div>${button('Request payout', 'payout')}</div><div class="stats-grid"><section class="stat"><span class="label">Available proceeds</span><div class="value">${money(available)}</div><small>Released, undisputed goods</small></section><section class="stat"><span class="label">Pending proceeds</span><div class="value">${money(pending)}</div><small>Awaiting applicable release conditions</small></section><section class="stat"><span class="label">Payout processing</span><div class="value">${money(state.payout || 0)}</div><small>Simulated instruction</small></section><section class="stat"><span class="label">Verification</span><div class="value" style="font-size:19px">${state.verified ? 'Verified' : 'Pending'}</div><small>KYC + bank verification</small></section></div>${!state.verified ? `<div class="info-box warning" style="margin-bottom:22px"><strong>Payouts are waiting on verification.</strong><br>Your store setup can continue. Complete identity and bank verification before requesting an eligible payout. ${button('View verification', 'verification', 'ghost small')}</div>` : ''}<section class="card stack"><h3>How proceeds become available</h3><p>Verified handover starts the buyer’s confirmation window. Explicit buyer receipt confirmation releases eligible undisputed amounts immediately; otherwise the default is three days after verified handover. An item dispute holds its affected quantity.</p><p>Payment is intended to be held by a licensed financial partner. These amounts are sample accounting views, not a claim that MartsPlaza holds customer money.</p><a href="#orders" class="text-link">Explore a sample order ${icon('arrow')}</a></section>`
  );
}
function merchantOrders() {
  return workspace(
    `<div class="page-top"><div><h1>Orders to take care of</h1><p class="subheading">Paid orders, preparation promises and verified handovers.</p></div>${button('Load sample order', 'sample-order', 'secondary')}</div><section class="card">${
      state.orders.filter((o) => o.store === 1).length
        ? state.orders
            .filter((o) => o.store === 1)
            .map(
              (o) =>
                `<div class="notice-row">${icon('bag')}<div class="grow"><strong>${o.id} · Tomi Ade</strong><p>${o.items.map((c) => esc(product(c.id).name)).join(', ')}<br>${pill(o.status)} ${money(o.total)}</p></div><a class="btn secondary small" href="#order/${o.id}">Manage order</a></div>`
            )
            .join('')
        : '<p>No sample orders yet. Load one or try the buyer checkout flow.</p>'
    }</section>`
  );
}
function staffSupportPreview() {
  const disputes = state.orders.filter((o) => o.disputed);
  return `<main class="wrap" id="main"><div class="page-top"><div><span class="eyebrow">Human support workspace</span><h1>Make the next step clear</h1><p class="subheading">Review affected items, evidence and case history. Marts does not decide disputed funds.</p></div>${pill('Proposed staff experience')}</div>${disputes.length ? disputes.map((o) => `<div class="two-col" style="margin-bottom:20px"><section class="card stack"><div class="between"><h3>Case for ${o.id}</h3>${pill(o.resolution || 'Open · funds held', 'orange')}</div><p><strong>${esc(store(o.store).name)} ↔ Tomi Ade</strong></p><div class="info-box">${esc(o.disputeReason)} · ${o.disputeQty} affected unit(s).<br>Scope: ${esc(product(o.disputeItem).name)}. Unaffected quantities follow normal release rules.</div><h3>Buyer’s evidence</h3><p>${esc(o.evidence || 'No attachment added in this sample.')}<br>Case text: ${esc(o.disputeText || 'Buyer requests review of the selected item.')}</p><h3>Case timeline</h3><p>Formal dispute opened · affected funds held.<br>Human support may be requested immediately.<br>Unresolved escalation · 48 hours after opening.</p><div class="flex">${button('Propose resolution', 'resolve-case', '', o.id)}${button('Request more evidence', 'case-evidence', 'secondary', o.id)}</div>${returnEligible(o) ? `<a class="btn secondary" href="#return/${o.id}">Open return & refund journey ${icon('arrow')}</a>` : ''}</section><aside class="card stack"><h3>Decision safeguards</h3><p>A support decision has a 48-hour review window. Accepted new evidence keeps affected funds held. A return-required refund also needs its return conditions met.</p><p>This is a proposed support layout. Actual staff permissions, appeal handling and provider instructions remain open.</p><a href="#order/${o.id}" class="text-link">View order ${icon('arrow')}</a></aside></div>`).join('') : empty('No open sample cases', 'Open an order and report an item problem to explore the support experience.', 'Go to orders', 'orders', 'shield')}</main>`;
}
function legacyNotifications() {
  const notes = [
    ...state.notices.slice().reverse(),
    {
      title: 'Welcome to your MartsPlaza preview',
      body: 'Explore shopping, merchant controls and the design kit. Everything uses sample data.',
      href: 'explore',
    },
    {
      title: 'Make updates work your way',
      body: 'In-app, push and email are part of the product direction. No messages leave this browser.',
      href: 'notifications',
    },
  ];
  return `<main class="wrap narrow" id="main"><div class="page-top"><div><h1>A little update for you</h1><p class="subheading">Your conversations, offers and orders, together.</p></div>${button('Preferences', 'notification-settings', 'secondary small')}</div><section class="card">${notes.map((n) => `<a class="notice-row" href="#${esc(n.href)}"><span class="task-icon">${icon('bell')}</span><div class="grow"><h3>${esc(n.title)}</h3><p>${esc(n.body)}</p></div>${icon('chevron')}</a>`).join('')}</section></main>`;
}
function system() {
  return `<main class="wrap" id="main"><div class="page-top"><div><span class="eyebrow">Direction A · Warm & approachable</span><h1>A familiar identity. A clearer system.</h1><p class="subheading">A working component specimen for this prototype. The complete Figma library remains separate work.</p></div>${button('View preview guide', 'demo-info', 'secondary')}</div><section class="brand-cover"><img src="assets/logo.svg" alt="Approved MartsPlaza logo"><h1>Your market. Your people.<br>Your kind of deal.</h1><p>A general-purpose marketplace, built around independent stores and real connections.</p></section>${themeFoundations()}<section class="card section-gap stack"><h2>Shared system states</h2><p>Loading, offline, expired session, access denied, missing content and uncertain outcomes.</p><a class="btn secondary" href="#system-states">Review state patterns →</a></section><section class="card section-gap"><h2>Brand colours</h2><p style="margin:10px 0 22px">Warm surfaces carry the interface. Orange guides action. Yellow-green brings the brand’s familiar accent.</p><div class="swatches">${[
    ['Market orange', '#D96C06'],
    ['Action orange', '#AD5000'],
    ['Fresh accent', '#E1E28E'],
    ['Ink', '#1A1A1A'],
    ['Warm paper', '#FAF8F5'],
  ]
    .map(
      ([n, c]) =>
        `<div class="swatch"><div style="background:${c}"></div><strong>${n}</strong><small>${c}</small></div>`
    )
    .join(
      ''
    )}</div><p class="caption" style="margin-top:20px">White on action orange: 5.35:1. Ink on pale accent: 12.82:1. These pair checks don’t certify whole-product accessibility.</p></section><div class="design-grid section-gap"><section class="card stack"><h2>Plus Jakarta Sans</h2><h1 style="font-size:36px">Good finds, every day.</h1><h2>Your next favourite thing.</h2><h3>A good deal, clearly agreed.</h3><p>Readable, warm and specific. Body copy explains the product and what happens next.</p><small class="muted">Caption · Status, time and context</small></section><section class="card stack"><h2>Buttons & states</h2><div class="component-row">${button('Primary action', 'specimen')}${button('Secondary', 'specimen', 'secondary')}${button('Text action', 'specimen', 'ghost')}</div><div class="component-row"><button class="btn" disabled>Disabled</button><button class="btn" disabled>Processing…</button>${button('Cancel order', 'specimen', 'danger')}</div><p>44 px touch targets, visible keyboard focus and meaningful pending labels. Confirmed financial success never depends on a toast alone.</p></section><section class="card stack"><h2>Forms that explain themselves</h2><label class="field">Product name<input placeholder="A clear, useful name" aria-describedby="spec-help"><small id="spec-help">Keep it specific so shoppers know what they’re looking at.</small></label><label class="field">Asking price<input value="18,500" readonly></label><label class="field">Example validation<input style="border-color:var(--red)" value="" aria-invalid="true" aria-describedby="spec-error"><small id="spec-error" style="color:var(--red)">Enter a positive asking price.</small></label></section><section class="card stack"><h2>Status, without guesswork</h2><div class="component-row">${pill('Available', 'green', 'check')}${pill('Awaiting seller', 'orange', 'clock')}${pill('Expired offer', 'red')}${pill('Identity verified', 'green', 'shield')}</div><div class="info-box">An agreed price doesn’t reserve stock under the default policy.</div><div class="info-box green">Handover verified. Your receipt confirmation window has started.</div><p>Use words as well as color. Merchant availability, Marts availability and physical opening hours are separate facts.</p></section></div><section class="card section-gap"><h2>Spacing, shape and motion</h2><p style="margin-top:12px">4 · 8 · 12 · 16 · 24 · 32 · 48 · 64 px spacing. 8–12 px control radii, 16 px cards, 24 px major panels. Restrained movement and reduced-motion support.</p><div class="component-row" style="margin-top:20px">${[4, 8, 12, 16, 24, 32, 48, 64].map((v) => `<div style="width:${v}px;height:28px;background:var(--orange);border-radius:4px" title="${v} px"></div>`).join('')}</div></section></main>`;
}
function notFound() {
  return `<main class="wrap" id="main">${systemStateCard('missing')}</main>`;
}
function render() {
  route = (location.hash.slice(1) || 'explore').split('/');
  if (route[0] === 'search') {
    try {
      query = decodeURIComponent(route[1] || '');
    } catch {
      query = '';
    }
  }
  if (route[0] === 'finds') {
    route = ['explore'];
  }
  ensureExpandedState();
  syncFulfilmentPreview();
  verificationSync();
  if (state.session?.onboardingPending && !authRoutes.includes(route[0])) {
    route = ['choose-role'];
    history.replaceState(null, '', '#choose-role');
  }
  if (
    ['checkout', 'account', 'notifications', 'write-review', 'pickup', 'support-requests'].includes(
      route[0]
    ) &&
    !signedIn()
  ) {
    authReturn = route.join('/');
    route = ['login'];
    history.replaceState(null, '', '#login');
  }
  document.body.dataset.view = route[0];
  header();
  const views = {
    ...Object.fromEntries(authRoutes.map((r) => [r, authScreen])),
    'merchant-report': merchantReport,
    'merchant-payouts': merchantPayouts,
    'merchant-verification': merchantVerification,
    'merchant-pickups': merchantPickups,
    'pickup-order': merchantPickup,
    pickup: buyerPickup,
    'merchant-cases': merchantCases,
    'merchant-case': merchantCase,
    'store-setup': setup,
    'product-editor': editor,
    account: accountSettings,
    case: buyerCase,
    return: returns,
    refund: refundForm,
    explore,
    search: searchResults,
    product: productView,
    store: storeView,
    saved,
    'store-reviews': storeReviews,
    'write-review': writeReview,
    cart,
    checkout,
    messages,
    orders,
    order: orderDetail,
    merchant,
    inventory,
    selling,
    proceeds,
    'merchant-orders': merchantOrders,
    'merchant-messages': () => messages(true),
    support: helpCenter,
    'support-requests': supportRequests,
    'system-states': sharedSystemStates,
    'support-workspace': staffSupportPreview,
    notifications,
    system,
  };
  $('#app').innerHTML = (views[route[0]] || notFound)() + mobileNav();
  document.title =
    (route[0] === 'explore' ? 'Discover your next good find' : route[0].replaceAll('-', ' ')) +
    ' · MartsPlaza';
  document.querySelectorAll('.context-links a,.workspace-sidebar a,.mobile-nav a').forEach((a) => {
    if (a.classList.contains('active')) a.setAttribute('aria-current', 'page');
  });
  prepareCatalogEditor();
  prepareProductDetail();
  const hist = $('#chat-history');
  if (hist) hist.scrollTop = hist.scrollHeight;
  if (location.hash === '#finds') $('#finds')?.scrollIntoView({ behavior: 'smooth' });
}
function modal(title, body, actions = '') {
  lastFocus = document.activeElement;
  const d = $('#dialog');
  d.innerHTML = `<div class="dialog-head"><h2 id="dialog-title">${title}</h2><button class="icon-btn" data-action="close" aria-label="Close dialog">${icon('close')}</button></div>${body}${actions ? `<div class="dialog-actions">${actions}</div>` : ''}`;
  if (!d.open) d.showModal();
  setTimeout(() => d.querySelector('input:not([type=hidden]),select,textarea,button')?.focus(), 20);
}
function closeModal() {
  $('#dialog').close();
  if (lastFocus?.isConnected) lastFocus.focus();
}
function notice(title, body, href) {
  state.notices.push({
    id: 'notice-' + Date.now() + '-' + state.notices.length,
    title,
    body,
    href,
    read: false,
    created: Date.now(),
  });
  persist();
}
function cartAdd(id, agreed = false) {
  return addSelectedToCart(id, agreed);
}
function makeOffer(p, price) {
  state.offers[p.id] = {
    price,
    qty: quantity,
    variant: p.variants.includes(variant) ? variant : p.variants[0],
    expires: Date.now() + 86400000,
    productVersion: p.version || 1,
  };
  persist();
}
function chatSend(id, value) {
  const p = selectedProduct(id);
  if (p.kind === 'measured') return measuredChat(p, value);
  seedConversation(p);
  const msgs = state.messages[p.store];
  msgs.push({ who: 'buyer', text: value });
  const lower = value.toLowerCase();
  if (!p.negotiable) {
    msgs.push({
      who: 'assistant',
      text:
        'This product has a fixed price of ' +
        money(p.price) +
        ' per ' +
        p.unit +
        '. I can help with product questions; contact the merchant to confirm details before ordering.',
    });
    persist();
    render();
    return;
  }
  if (conversationStatus().controller === 'Seller') {
    msgs.push({
      who: 'seller',
      text: 'Preview: you’re speaking with the merchant now. Automated bargaining is paused. A merchant would respond here.',
    });
  } else if (!state.settings.automatic && p.store === 1) {
    msgs.push({
      who: 'assistant',
      text: 'Automatic selling is paused for this store in the preview. You can request the merchant.',
    });
  } else if (lower.includes('pickup') || lower.includes('pick up')) {
    msgs.push({
      who: 'assistant',
      text: 'Pickup or delivery availability, costs and timing need confirmation at checkout. Ask the merchant before planning a visit.',
    });
  } else if (/^(deal|i.ll take it|accept)/.test(lower)) {
    if (!state.offers[p.id])
      makeOffer(
        p,
        Math.max(state.productPrivate[p.id]?.minimum || 0, Math.round((p.price * 0.95) / 100) * 100)
      );
    msgs.push({
      who: 'assistant',
      text: 'Let’s review the exact terms. Only your explicit acceptance of the deal summary records an agreement.',
    });
    persist();
    render();
    reviewDeal(p.id);
    return;
  } else {
    if (
      !/^(?:[₦\d., ]+)$/.test(value) &&
      !/(best.*price|offer|bid|budget|pay|ngn|₦)/i.test(value)
    ) {
      msgs.push({
        who: 'assistant',
        text:
          p.description +
          ' Confirm the exact product details and fulfilment with the merchant before ordering.',
      });
      persist();
      render();
      return;
    }
    const bid = Number(value.replace(/[^0-9.]/g, ''));
    const floor = state.productPrivate[p.id]?.minimum ?? Math.ceil((p.price * 0.9) / 100) * 100;
    const price =
      bid > 0
        ? Math.max(floor, Math.min(p.price, Math.round((bid + p.price) / 2 / 100) * 100))
        : Math.max(floor, Math.round((p.price * 0.95) / 100) * 100);
    makeOffer(p, price);
    msgs.push({
      who: 'assistant',
      text:
        bid > 0 && bid < floor
          ? `Thanks for the offer. In this scripted preview I can offer ${money(price)} per ${p.unit}. You can review those terms or ask to speak with the merchant.`
          : `Here’s an illustrative offer of ${money(price)} per ${p.unit}. Take a look at the card below; delivery is confirmed at checkout.`,
    });
  }
  persist();
  render();
}
function newOrder(sid, items, kind = 'delivery') {
  const total = items.reduce((a, c) => a + c.qty * c.price, 0);
  return {
    id: 'MP-' + String(1041 + state.orders.length),
    store: sid,
    items: JSON.parse(JSON.stringify(items)),
    delivery: kind === 'pickup' ? 0 : 2500,
    total: total + (kind === 'pickup' ? 0 : 2500),
    created: Date.now(),
    status: 'Preparing',
    fulfilment: kind,
    code: '482 916',
    disputed: false,
  };
}
function productForm(id) {
  const p = id ? product(id) : null;
  modal(
    p ? 'Edit your product' : 'Make room for a new good find',
    `<form id="product-form" data-id="${p?.id || ''}" class="stack"><div class="form-grid"><label class="field full">Product name<input name="name" required maxlength="80" value="${esc(p?.name || '')}"></label><label class="field">Category<select name="category">${categories
      .slice(1)
      .map(([c]) => `<option ${p?.category === c ? 'selected' : ''}>${c}</option>`)
      .join(
        ''
      )}</select></label><label class="field">Stock quantity<input type="number" name="stock" min="0" step="1" required value="${p?.stock ?? 10}"></label><label class="field">Asking price (₦)<input type="number" name="price" min="1" step="1" required value="${p?.price ?? ''}"></label><label class="field">Private minimum (₦)<input type="number" name="minimum" min="1" step="1" value="${p ? Math.round(p.price * 0.9) : ''}"><small>Required if negotiable. Never above the asking price.</small></label><label class="field full">Description<textarea name="description" required maxlength="500">${esc(p?.description || '')}</textarea></label></div><label class="radio-card"><input type="checkbox" name="negotiable" ${p?.negotiable || !p ? 'checked' : ''}><span>Allow price negotiation</span></label><p class="caption">Prototype uses whole-item stock here. Measured units/conversions are specified in the design brief and need a dedicated editor.</p><div id="form-error" class="inline-error" role="alert"></div><button type="submit" class="btn">Save sample product</button></form>`
  );
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-action]');
  if (!b) return;
  const a = b.dataset.action,
    id = b.dataset.id;
  switch (a) {
    case 'close':
      closeModal();
      break;
    case 'toggle-feed-search':
      document.body.classList.toggle('feed-search-open');
      if (document.body.classList.contains('feed-search-open')) $('#search-input').focus();
      break;
    case 'discover-finds':
      $('#finds')?.scrollIntoView({ behavior: 'smooth' });
      break;
    case 'explore':
    case 'inventory':
    case 'orders':
      if ($('#dialog').open) closeModal();
      go(a);
      break;
    case 'save':
    case 'like': {
      const key = a === 'save' ? 'saved' : 'liked',
        n = Number(id);
      state[key] = state[key].includes(n) ? state[key].filter((x) => x !== n) : [...state[key], n];
      persist();
      render();
      toast(
        a === 'save'
          ? 'Your private saved list is updated.'
          : 'Like updated. Likes do not reserve stock.'
      );
      break;
    }
    case 'category':
      category = b.dataset.value;
      render();
      break;
    case 'filters':
      filters = !filters;
      render();
      break;
    case 'apply-filters': {
      maxPrice = Number($('#max-price').value);
      render();
      toast('Price filter applied to the current results.');
      break;
    }
    case 'clear-filters':
      query = '';
      category = 'All finds';
      sort = 'Recommended';
      maxPrice = 0;
      filters = false;
      render();
      break;
    case 'market-search':
      go('explore');
      break;
    case 'variant':
      variant = b.dataset.value;
      render();
      break;
    case 'qty': {
      const p = product(id),
        d = Number(b.dataset.delta);
      if (b.dataset.context === 'cart') {
        const c = state.cart.find((c) => c.id === p.id);
        c.qty = Math.max(1, Math.min(availableStock(p, c), c.qty + d));
        if (c.agreed) {
          c.agreed = false;
          c.price = p.price;
          c.expires = null;
          toast('Quantity changed. Listed pricing applies; negotiate again for different terms.');
        }
        persist();
      } else quantity = Math.max(1, Math.min(p.stock, quantity + d));
      render();
      break;
    }
    case 'add-cart':
      cartAdd(id);
      break;
    case 'remove-cart':
      state.cart = state.cart.filter((c) => c.id !== Number(id));
      persist();
      render();
      break;
    case 'negotiate': {
      const p = product(id);
      if (!p.negotiable) {
        cartAdd(id);
        break;
      }
      seedConversation(p);
      persist();
      go('messages/' + id);
      break;
    }
    case 'store-chat':
    case 'view-store':
      if (a === 'view-store') {
        if ($('#dialog').open) closeModal();
        storeTab = 'Shop';
        query = '';
        category = 'All finds';
        go('store/' + id);
      } else {
        const p = state.products.find((p) => p.store === Number(id) && published(p));
        if (!p) return toast('This store has no published product conversation in this preview.');
        seedConversation(p);
        go('messages/' + p.id);
      }
      break;
    case 'store-tab':
      storeTab = b.dataset.value;
      render();
      break;
    case 'chat-hint':
      chatSend(id, b.dataset.value);
      break;
    case 'review-deal':
      reviewDeal(id);
      break;
    case 'refresh-offer':
      makeOffer(product(id), Math.round(product(id).price * 0.95));
      render();
      toast('A new illustrative offer has been prepared.');
      break;
    case 'accept-deal': {
      if (!$('#deal-terms-ack')?.checked)
        return toast('Review and acknowledge the summary and delivery terms first.');
      const o = state.offers[id];
      if (!o || o.expires < Date.now())
        return toast('The offer expired. Please request a new one.');
      if (o.productVersion && (product(id).version || 1) !== o.productVersion)
        return toast('The product changed. Request a fresh offer and review its summary.');
      if (
        store(product(id).store).accepting === false ||
        o.qty > availableStock(product(id), { variant: o.variant })
      )
        return toast('This selection is unavailable. Review stock or contact the store.');
      o.accepted = true;
      cartAdd(id, true);
      closeModal();
      go('cart');
      break;
    }
    case 'request-seller':
      modal(
        'Would you like to wait for the merchant?',
        `<p>We’ll record your request. Existing offers keep their own expiry, and the request does not reserve stock.</p><p>This is a prototype; a sample seller response can be explored in the merchant view.</p>`,
        button('Keep chatting', 'close', 'secondary') +
          button('Yes, ask the merchant', 'consent-wait', '', id)
      );
      break;
    case 'consent-wait':
      conversationStatus().reviewPending = true;
      conversationStatus().review = { productId: Number(id) || 1, qty: quantity, variant };
      persist();
      notice(
        'Seller review requested',
        'Your request is waiting. Existing offers keep their expiry.',
        'messages/' + (id || 1)
      );
      closeModal();
      render();
      break;
    case 'withdraw-review':
      conversationStatus().reviewPending = false;
      persist();
      render();
      toast('Request withdrawn. No deal was accepted on your behalf.');
      break;
    case 'takeover':
      conversationStatus().controller =
        conversationStatus().controller === 'Seller' ? 'Marts' : 'Seller';
      persist();
      render();
      toast(
        conversationStatus().controller === 'Seller'
          ? 'Seller control enabled. Marts is paused.'
          : 'Control returned to Marts.'
      );
      break;
    case 'seller-review':
      openChatSellerReview();
      break;
    case 'approve-review': {
      const price = Number($('#exception-price').value);
      if (!Number.isFinite(price) || price <= 0) return toast('Enter a positive price.');
      makeOffer(product(1), price);
      conversationStatus().reviewPending = false;
      conversationStatus().controller = 'Marts';
      seedConversation(product(1));
      state.messages[1].push({
        who: 'seller',
        text: `One-time offer confirmed in this preview: ${money(price)} for 1 Breeze standing fan. Review the structured terms before accepting.`,
      });
      persist();
      closeModal();
      go('merchant-messages/1');
      break;
    }
    case 'decline-review':
      conversationStatus().reviewPending = false;
      persist();
      closeModal();
      toast('Request declined. General pricing policy is unchanged.');
      break;
    case 'sample-order': {
      const o = newOrder(1, [{ id: 1, qty: 1, price: 38500, variant: 'Black' }]);
      state.orders.push(o);
      persist();
      go('order/' + o.id);
      break;
    }
    case 'payment-success': {
      const sid = Number(id);
      if (store(sid).accepting === false) return toast('Online orders are paused for this store.');
      const items = state.cart.filter((c) => product(c.id).store === sid);
      if (!items.length) {
        closeModal();
        return go('orders');
      }
      const invalid = items.find(
        (c) => c.qty > availableStock(product(c.id), c) || (c.agreed && c.expires < Date.now())
      );
      if (invalid) {
        closeModal();
        toast('Stock or offer terms changed. Please review your bag.');
        return go('cart');
      }
      const o = newOrder(sid, items, fulfilment);
      state.orders.push(o);
      items.forEach((c) => consumeSampleStock(c, -1));
      state.cart = state.cart.filter((c) => product(c.id).store !== sid);
      persist();
      notice(
        'Sample payment confirmed',
        `${o.id} is being prepared. Other store bags stay in your cart.`,
        'order/' + o.id
      );
      closeModal();
      go('order/' + o.id);
      break;
    }
    case 'payment-pending':
      modal(
        'We’re checking the sample payment.',
        `<div class="info-box warning">The outcome is pending. No paid order has been created yet. You don’t need to try paying again while a payment is being checked.</div><p style="margin-top:16px">Preview control: resolve this simulated outcome as confirmed or failed.</p>`,
        button('Simulate failure', 'payment-failed', 'secondary') +
          button('Simulate confirmation', 'payment-success', '', id)
      );
      break;
    case 'payment-failed':
      closeModal();
      toast('Sample payment failed. Your bag is preserved; no order was created.');
      break;
    case 'reveal-code': {
      const o = state.orders.find((o) => o.id === id);
      o.revealed = !o.revealed;
      persist();
      render();
      break;
    }
    case 'handover': {
      const o = state.orders.find((o) => o.id === id);
      if (o.status === 'Cancelled') return toast('Cancelled orders cannot record a handover.');
      if (o.status === 'Completed') return toast('This order is already completed.');
      o.status = 'Handover verified';
      o.handoverAt = Date.now();
      persist();
      render();
      toast('Verified handover simulated. The three-day confirmation window starts now.');
      break;
    }
    case 'confirm-receipt':
      modal(
        'Ready to confirm receipt?',
        `<p>Confirm only after receiving and checking your goods. This makes eligible undisputed proceeds available to the seller.</p>`,
        button('Not yet', 'close', 'secondary') +
          button('Confirm sample receipt', 'receipt-done', '', id)
      );
      break;
    case 'receipt-done': {
      const o = state.orders.find((o) => o.id === id);
      o.receiptConfirmed = true;
      o.status = 'Completed';
      persist();
      closeModal();
      render();
      toast('Receipt confirmed. Eligible sample proceeds are available.');
      break;
    }
    case 'dispute': {
      const o = state.orders.find((o) => o.id === id);
      modal(
        'Let’s take care of the right item.',
        `<form id="dispute-form" data-id="${id}"><p>Select the affected item and quantity. A formal case holds only the affected amounts.</p><label class="field">Item<select name="item">${o.items.map((c) => `<option value="${c.id}">${esc(product(c.id).name)}</option>`).join('')}</select></label><label class="field">Affected quantity<input name="qty" type="number" min="1" max="${o.items[0].qty}" value="1" required></label><label class="field">What happened?<select name="reason"><option>Incorrect item received</option><option>Damaged or defective goods</option><option>Materially misrepresented goods</option><option>Missing or not received</option></select></label><label class="field">Tell us a little more<textarea name="detail" required maxlength="1000" placeholder="Use sample information only."></textarea></label><label class="field">Supporting evidence<input type="file" name="evidence" accept="image/*,.pdf"><small>Preview records the file name only. No file is uploaded.</small></label><button class="btn full" type="submit">Open sample dispute</button></form>`
      );
      break;
    }
    case 'cancel-order':
      modal(
        'How would you like to proceed?',
        `<p>Before dispatch, you can cancel now or give the seller a chance to respond. Waiting pauses affected dispatch and never gives the seller veto power.</p>`,
        button('Let the seller respond', 'cancel-wait', 'secondary', id) +
          button('Cancel sample order now', 'cancel-now', 'danger', id)
      );
      break;
    case 'cancel-wait': {
      const o = state.orders.find((o) => o.id === id);
      o.cancelDeadline = Date.now() + 86400000;
      persist();
      closeModal();
      toast('Dispatch paused. Cancellation proceeds in 24 hours unless you accept revised terms.');
      break;
    }
    case 'cancel-now': {
      const o = state.orders.find((o) => o.id === id);
      if (['Dispatched', 'Handover verified', 'Completed'].includes(o.status))
        return toast('This order needs a return or item-issue flow.');
      o.status = 'Cancelled';
      o.items.forEach((c) => consumeSampleStock(c, 1));
      persist();
      closeModal();
      render();
      toast('Sample order cancelled. Eligible stock restored; refund is simulated.');
      break;
    }
    case 'review-order':
      modal(
        'How was your experience?',
        `<form id="review-form"><p>Product and store ratings are separate. You can report a problem without giving up the ability to leave honest feedback.</p><label class="field">Store rating<select name="rating"><option>5 — Great</option><option>4 — Good</option><option>3 — Okay</option><option>2 — Disappointing</option><option>1 — Poor</option></select></label><label class="field">Your review<textarea name="review" required maxlength="500"></textarea></label><button class="btn full">Save sample review</button></form>`
      );
      break;
    case 'add-product':
      editorId = null;
      go('product-editor/new');
      break;
    case 'edit-product':
      editorId = null;
      go('product-editor/' + id);
      break;
    case 'adjust-stock':
      catalogStockModal(Number(id));
      break;
    case 'verification':
      closeModal();
      go('merchant-verification');
      break;
    case 'verify-demo':
      state.verified = true;
      persist();
      closeModal();
      render();
      toast('Sample verification complete. No actual identity check was performed.');
      break;
    case 'payout': {
      const n = availableProceeds();
      if (!state.verified) {
        modal(
          'Finish verification before a payout.',
          `<p>Identity and bank verification are still pending. Only available undisputed proceeds may be paid out.</p>`,
          button('View verification', 'verification')
        );
        break;
      }
      if (n <= 0) {
        modal(
          'No available sample proceeds yet.',
          `<p>Complete the receipt confirmation on a sample order to see eligible proceeds. Pending and disputed amounts cannot be withdrawn.</p>`,
          button('Go to orders', 'orders')
        );
        break;
      }
      modal(
        'Request a sample bank payout',
        `<form id="payout-form"><p>${money(n)} is available in this preview, excluding any amount already processing.</p><label class="field">Amount (₦)<input name="amount" type="number" min="1" max="${n}" step="1" required value="${n}"></label><div class="info-box">Demo verified beneficiary · No bank account is collected. Actual provider limits, fees and processing contracts remain open.</div><button class="btn full" style="margin-top:20px">Simulate payout request</button></form>`
      );
      break;
    }
    case 'resolve-case':
      modal(
        'Record a proposed resolution',
        `<p>Support decisions preserve a 48-hour review window. They must not immediately move affected funds.</p><label class="field">Sample decision<select id="case-outcome"><option>Return-required refund</option><option>Refund without return</option><option>Release affected funds after review</option></select></label><div class="info-box">Return requirements and accepted new evidence can keep funds held beyond the review window.</div>`,
        button('Save decision with review window', 'save-resolution', '', id)
      );
      break;
    case 'save-resolution': {
      const o = state.orders.find((o) => o.id === id);
      o.resolution = $('#case-outcome').value;
      o.reviewEvidence = null;
      o.reviewComplete = false;
      o.reviewDeadline = Date.now() + 172800000;
      persist();
      closeModal();
      render();
      toast('Sample decision recorded. Funds remain held during review.');
      break;
    }
    case 'case-evidence':
      toast('Sample evidence request recorded. No email or notification was sent.');
      break;
    case 'notification-settings':
      modal(
        'Updates that work for you',
        `<form id="notifications-form" class="stack"><p>Channel choices are illustrative. No external notification service is connected.</p>${['In-app updates', 'Push notifications', 'Email updates'].map((v, i) => `<label class="setting-row"><span class="body-sm">${v}</span><input class="switch" type="checkbox" name="channel${i}" checked aria-label="${v}"></label>`).join('')}<button class="btn full">Save preview preferences</button></form>`
      );
      break;
    case 'location':
      modal(
        'A whole marketplace. Your choice of place.',
        `<p>Browse nationwide or choose a location to discover nearby stores. Delivery serviceability is checked separately.</p><form id="location-form"><label class="field">Discovery location<select name="location"><option>All Nigeria</option><option>Lagos, Nigeria</option><option>Abuja, Nigeria</option><option>Ibadan, Nigeria</option></select></label><p class="caption">This preview keeps the same sample catalog for all locations.</p><button class="btn full">Use this location</button></form>`
      );
      break;
    case 'policies':
      modal(
        'Before you make it yours',
        `<p>Payment secures stock. An agreement alone does not reserve it under the default policy.</p><p>Delivery and physical-store pickup options appear at checkout. Report problems with affected items from your order. Change-of-mind terms are separate and must be disclosed before purchase.</p><p>This prototype does not settle final fees, return eligibility for every category or provider coverage.</p>`,
        button('Got it', 'close')
      );
      break;
    case 'account':
      accountMenu();
      break;
    case 'merchant':
      closeModal();
      go('merchant');
      break;
    case 'specimen':
      toast('Component interaction preview. Keyboard focus is available on every control.');
      break;
    case 'demo-info':
      modal(
        'A real feel. Sample data.',
        `<p>This is a HTML, CSS and JavaScript design prototype using the approved MartsPlaza logo and Direction A.</p><p><strong>Try:</strong> browse products → talk price → accept a summary → checkout a store → simulate payment → verify handover → report an item issue.</p><p>Switch to Merchant for stock, pricing and proceeds, or Design kit for reusable visual patterns. Changes are stored only in this browser. No AI, backend, real payments, uploads or external messages are connected.</p><p>The prototype covers representative flows; final provider contracts and complete product states still need implementation/design work.</p>`,
        button('Let’s explore', 'close')
      );
      break;
    case 'reset':
      modal(
        'Start the preview fresh?',
        `<p>This clears sample carts, conversations, saved items and orders from this browser. It does not affect the actual product.</p>`,
        button('Keep my preview', 'close', 'secondary') +
          button('Reset sample data', 'confirm-reset', 'danger')
      );
      break;
    case 'confirm-reset':
      state = fresh();
      persist();
      query = '';
      category = 'All finds';
      closeModal();
      go('explore');
      toast('Fresh start. Sample data has been reset.');
      break;
  }
});
document.addEventListener('submit', (e) => {
  e.preventDefault();
  const f = e.target,
    data = new FormData(f);
  if (f.id === 'search-form') {
    query = data.get('search').trim();
    category = 'All finds';
    if (route[0] === 'store') render();
    else if (route[0] === 'product') go('store/' + product(route[1]).store);
    else {
      searchPage = 1;
      searchUnavailable = false;
      go('search/' + encodeURIComponent(query));
    }
  }
  if (f.id === 'chat-form') {
    chatSend(f.dataset.id, String(data.get('message')).trim());
  }
  if (f.id === 'legacy-checkout-form') {
    const sid = Number(route[1]);
    if (store(sid).accepting === false) return toast('This store has paused online orders.');
    modal(
      'Try the payment experience',
      `<p>This is a simulated payment. No financial partner is contacted and no money is charged.</p><div class="info-box">Choose a result to explore confirmation, failure or an uncertain outcome. Inventory and offer terms are checked before a confirmed sample order is created.</div>`,
      button('Fail', 'payment-failed', 'secondary') +
        button('Pending result', 'payment-pending', 'secondary', sid) +
        button('Confirm sample payment', 'payment-success', '', sid)
    );
  }
  if (f.id === 'settings-form') {
    state.settings.automatic = data.has('automatic');
    state.settings.style = data.get('style');
    state.settings.priority = data.get('priority');
    state.settings.reserve = data.get('reserve') === 'yes';
    persist();
    toast('Store defaults saved in this browser.');
  }
  if (f.id === 'product-form') {
    const price = Number(data.get('price')),
      minimum = Number(data.get('minimum')),
      negotiable = data.has('negotiable');
    if (negotiable && (!minimum || minimum > price)) {
      return ($('#form-error').textContent =
        'Enter a positive private minimum no higher than the asking price.');
    }
    const id = Number(f.dataset.id);
    const p = id
      ? product(id)
      : {
          id: Math.max(...state.products.map((p) => p.id)) + 1,
          store: 1,
          image: 'fan.jpg',
          likes: 0,
          unit: 'item',
          variants: ['Standard'],
        };
    Object.assign(p, {
      name: String(data.get('name')).trim(),
      price,
      stock: Number(data.get('stock')),
      category: data.get('category'),
      description: String(data.get('description')).trim(),
      negotiable,
    });
    if (!id) state.products.push(p);
    state.settings.minimum = minimum;
    persist();
    closeModal();
    render();
    toast('Sample product saved. Private minimum stays in merchant settings.');
  }
  if (f.id === 'stock-form') {
    const p = product(f.dataset.id),
      type = data.get('type');
    let delta = Number(data.get('delta'));
    if (type === 'External sale' || type === 'Damage / loss') delta = -Math.abs(delta);
    if (type === 'Restock') delta = Math.abs(delta);
    if (!delta || p.stock + delta < 0)
      return ($('#form-error').textContent =
        'Choose a non-zero change that does not make stock negative.');
    p.stock = Math.round((p.stock + delta) * 1e6) / 1e6;
    if (p.variantDetails) p.variantDetails[0].stock = p.stock;
    state.stockHistory.push({
      product: p.name,
      delta,
      reason: type + ': ' + String(data.get('reason')).trim(),
      at: Date.now(),
    });
    persist();
    closeModal();
    render();
    toast('Sample stock movement recorded.');
  }
  if (f.id === 'dispute-form') {
    const o = state.orders.find((o) => o.id === f.dataset.id),
      item = Number(data.get('item')),
      qty = Number(data.get('qty')),
      line = o.items.find((c) => c.id === item);
    if (!line || qty < 1 || qty > line.qty)
      return toast('Choose a quantity within the selected order item.');
    o.disputed = true;
    o.disputeItem = item;
    o.disputeQty = qty;
    o.disputeReason = data.get('reason');
    o.disputeText = String(data.get('detail'));
    o.evidence = data.get('evidence')?.name || '';
    persist();
    notice(
      'Your sample case is open',
      'Affected quantities are held. Request human support at any time.',
      'order/' + o.id
    );
    closeModal();
    render();
    toast('Sample case opened. Affected item proceeds are held.');
  }
  if (f.id === 'review-form') {
    persist();
    closeModal();
    toast('Sample review saved for this walkthrough.');
  }
  if (f.id === 'payout-form') {
    state.payout = (state.payout || 0) + Number(data.get('amount'));
    persist();
    closeModal();
    render();
    toast('Sample payout is processing. No bank transfer was initiated.');
  }
  if (f.id === 'location-form') {
    locationLabel = data.get('location');
    closeModal();
    render();
    toast('Discovery location changed. Sample catalog remains the same.');
  }
  if (f.id === 'notifications-form') {
    state.notes.channels = [0, 1, 2].map((i) => data.has('channel' + i));
    persist();
    closeModal();
    toast('Sample channel preferences saved.');
  }
});
document.addEventListener('change', (e) => {
  if (e.target.id === 'sort') {
    sort = e.target.value;
    render();
  }
  if (e.target.name === 'fulfilment') {
    fulfilment = e.target.value;
    $('#address-fields').classList.toggle('hidden', fulfilment === 'pickup');
    $('#address').required = fulfilment === 'delivery';
    $('#delivery-value').textContent = money(fulfilment === 'pickup' ? 0 : 2500);
    $('#checkout-total').textContent = money(
      Number($('#checkout-total').dataset.subtotal) + (fulfilment === 'pickup' ? 0 : 2500)
    );
  }
  if (e.target.name === 'item' && $('#dispute-form')) {
    const o = state.orders.find((o) => o.id === $('#dispute-form').dataset.id);
    const c = o.items.find((c) => c.id === Number(e.target.value));
    $('#dispute-form [name=qty]').max = c.qty;
  }
});
document.addEventListener('keydown', (e) => {
  if (
    e.key === '/' &&
    !['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement.tagName) &&
    !$('#dialog').open
  ) {
    e.preventDefault();
    $('#search-input').focus();
  }
});
$('#dialog').addEventListener('click', (e) => {
  if (e.target === $('#dialog')) {
    const r = e.target.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)
      closeModal();
  }
});
$('#dialog').addEventListener('close', () => {
  if (lastFocus?.isConnected) lastFocus.focus();
});
window.addEventListener('hashchange', () => {
  render();
  window.scrollTo(0, 0);
});
render();
