/* Marketplace discovery is a social product feed. Storefronts remain shops. */
let feedView = 'For you';
function renderSocialFeed() {
  let posts = state.products.filter(
    (p) =>
      published(p) &&
      (category === 'All finds' || p.category === category) &&
      (!query ||
        `${p.name} ${p.category} ${store(p.store).name}`
          .toLowerCase()
          .includes(query.toLowerCase()))
  );
  if (feedView === 'Latest') posts = posts.slice().reverse();
  const captions = {
    1: 'A little more breeze for your everyday. A quiet corner, a good book, and this fan? That’s our kind of afternoon.',
    2: 'Meet the tee you’ll reach for again and again. Simple, easy, and ready for whatever your day brings.',
    3: 'Fresh steps, your way. These clean white classics go with just about everything in your rotation.',
    4: 'Let your phone do the talking. A clear case for the everyday things you keep close.',
    5: 'For your first cup, your third cup, and the conversations in between. Make a little room on your kitchen counter.',
    6: 'A little backup for the everyday. Ask us about the kit and let’s find the right fit for your setup.',
  };
  return `<main id="main" class="social-shell"><aside class="feed-rail"><div class="rail-title">YOUR MARKETPLACE</div><nav aria-label="Feed navigation"><a class="rail-link active" href="#explore">${icon('home')} Home feed <span class="rail-dot"></span></a><a class="rail-link" href="#saved">${icon('heart')} Saved finds</a><a class="rail-link" href="#messages">${icon('chat')} Conversations</a><a class="rail-link" href="#orders">${icon('bag')} My orders</a><a class="rail-link" href="#notifications">${icon('bell')} Notifications</a></nav><div class="rail-divider"></div><div class="rail-title">FIND YOUR INTERESTS</div><div class="rail-categories">${categories.map(([c, i]) => `<button class="rail-link ${category === c ? 'category-active' : ''}" data-action="category" data-value="${esc(c)}" aria-pressed="${category === c}">${icon(i)}${c}</button>`).join('')}</div><a href="#store-setup" class="rail-merchant"><span class="avatar dark">${icon('spark')}</span><span>Got something to sell?<strong>Open your store ${icon('arrow')}</strong></span></a></aside><section class="social-column"><a class="seller-invite" href="#store-setup"><span><strong>Your products. Your own store.</strong><small>Reach new customers on MartsPlaza.</small></span><span class="btn small">Open a store ${icon('arrow')}</span></a><div class="feed-heading"><div><span class="eyebrow">Good finds. Real connections.</span><h1>Your daily dose of good finds.</h1><p>Discover products. Meet stores. Find your next favourite.</p></div><button class="icon-btn" data-action="feed-preferences" aria-label="Feed preferences">${icon('settings')}</button></div><div class="feed-switches"><div class="feed-tabs" role="group" aria-label="Feed order">${['For you', 'Latest'].map((v) => `<button class="${feedView === v ? 'active' : ''}" data-action="feed-view" data-value="${v}" aria-pressed="${feedView === v}">${v === 'For you' ? icon('spark') : icon('clock')}${v}</button>`).join('')}</div><button class="feed-location" data-action="location">${icon('pin')} ${esc(locationLabel)} ${icon('down')}</button></div><div class="feed-mobile-categories">${categories.map(([c]) => `<button class="chip ${category === c ? 'active' : ''}" data-action="category" data-value="${esc(c)}">${c}</button>`).join('')}</div>${query ? `<div class="feed-search-label"><span>Showing product posts for “${esc(query)}”</span><button class="text-link" data-action="clear-filters">Clear search</button></div>` : ''}<div class="social-posts">${posts
    .map((p, i) => {
      const s = store(p.store),
        liked = state.liked.includes(p.id),
        saved = state.saved.includes(p.id);
      return `<article class="feed-post" aria-label="Product post from ${esc(s.name)}"><header class="post-header"><a class="post-store-avatar avatar ${s.id === 1 ? 'dark' : ''}" href="#store/${s.id}" aria-label="Visit ${esc(s.name)} storefront">${s.logo ? `<img class="store-logo" src="${esc(s.logo)}" alt="${esc(s.name)} logo">` : esc(s.initials)}</a><div class="post-store-info"><a href="#store/${s.id}" class="post-store-name">${esc(s.name)} ${s.id !== 1 || state.verified ? '<span title="Identity verified" aria-label="Identity verified">' + icon('shield') + '</span>' : ''}</a><span>${esc(s.location)} <span aria-hidden="true">·</span> ${i + 1}h ago <span class="post-sample">· Sample post</span></span></div><button class="post-more" data-action="post-options" data-id="${p.id}" aria-label="More options for ${esc(p.name)}">···</button></header>${feedGallery(p)}<div class="post-body"><div class="post-actions"><div class="flex"><button class="post-icon ${liked ? 'liked' : ''}" data-action="like" data-id="${p.id}" aria-label="Like ${esc(p.name)}" aria-pressed="${liked}">${icon('heart')}</button><button class="post-icon" data-action="feed-product-chat" data-id="${p.id}" aria-label="Ask about ${esc(p.name)}">${icon('chat')}</button><button class="post-icon" data-action="share-post" data-id="${p.id}" aria-label="Share ${esc(p.name)}">${icon('send')}</button></div><button class="post-icon ${saved ? 'saved' : ''}" data-action="save" data-id="${p.id}" aria-label="${saved ? 'Unsave' : 'Save'} ${esc(p.name)}" aria-pressed="${saved}"><svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3h12v18l-6-4-6 4V3Z"/></svg></button></div><p class="post-like-count">${(p.likes || 0) + (liked ? 1 : 0)} people like this</p><p class="post-caption"><a href="#store/${s.id}">${esc(s.name)}</a> ${esc(captions[p.id] || p.description)}</p><button class="post-feedback" data-action="store-reviews" data-id="${s.id}">Read buyer feedback (sample) · ${s.rating} / 5</button><div class="post-product"><a class="post-product-info" href="#product/${p.id}"><strong>${esc(p.name)}</strong><span>${money(p.price)} <small>/ ${esc(p.unit)}</small><span class="price-negotiable ${p.negotiable ? '' : 'fixed-price'}">${p.negotiable ? 'Negotiable' : 'Fixed price'}</span></span></a><div class="post-purchase-actions">${p.negotiable ? `<a class="btn secondary small" href="#messages/${p.id}">Talk price ${icon('chat')}</a>` : ''}<button class="btn small" data-action="feed-add-cart" data-id="${p.id}" ${s.accepting === false || p.stock <= 0 ? 'disabled' : ''}>Add to cart ${icon('bag')}</button></div></div></div></article>`;
    })
    .join(
      ''
    )}${!posts.length ? `<div class="card">${empty('No matching posts just yet', 'Try another interest or clear your search.', 'Show all finds', 'clear-filters', 'search')}</div>` : ''}</div>${posts.length ? `<div class="feed-end">${icon('check')}<h3>You’re all caught up with this sample feed.</h3><p>New product posts will appear here in the full experience.</p><button class="text-link" data-action="feed-preferences">Make the feed feel more like you ${icon('arrow')}</button></div>` : ''}</section><aside class="feed-discovery"><div class="feed-intro"><span class="eyebrow">A market full of people</span><h2>Behind every find,<br>there’s a store.</h2><p>Tap a store’s name to step inside their shop. Everything there is theirs.</p><div class="feed-intro-mark">${icon('spark')}</div></div><section class="meet-stores"><div class="between"><h3>Meet a few stores</h3><span class="caption">Sample shops</span></div>${stores
    .map((entry) => {
      const s = store(entry.id);
      return `<div class="suggested-store-row"><a class="suggested-store" href="#store/${s.id}">${storeAvatar(s, s.id === 1 ? 'avatar dark' : 'avatar')}<span class="grow"><strong>${esc(s.name)}</strong><small>${esc(s.location)} · ${s.rating} ★</small></span><span class="visit-link">Visit ${icon('chevron')}</span></a></div>`;
    })
    .join(
      ''
    )}</section><div class="feed-help"><div class="flex">${icon('chat')}<strong>Good conversations make good deals.</strong></div><p>Marts helps you talk price on negotiable products. You’ll always review clear terms before agreeing.</p><a class="text-link" href="#messages/1">Try a conversation ${icon('arrow')}</a></div><div class="feed-discovery-footer"><a href="#system">About the design</a> · <a href="#support">Get help</a><p>MartsPlaza · A general-purpose marketplace.</p><small>Likes are public. Saved finds are private.</small></div></aside></main>`;
}
document.addEventListener('click', async (e) => {
  const b = e.target.closest('[data-action]');
  if (!b) return;
  switch (b.dataset.action) {
    case 'feed-product-chat':
      go('messages/' + b.dataset.id);
      break;
    case 'feed-view':
      feedView = b.dataset.value;
      render();
      break;
    case 'store-reviews':
      go('store-reviews/' + b.dataset.id);
      break;
    case 'feed-preferences':
      modal(
        'A feed that feels more like you.',
        `<p>Choose an interest to explore its product posts. You can always return to the general feed. Private conversations are not used for cross-store recommendations.</p><div class="component-row">${categories.map(([c]) => `<button class="chip ${category === c ? 'active' : ''}" data-action="choose-interest" data-value="${esc(c)}">${c}</button>`).join('')}</div><p class="caption" style="margin-top:20px">This preview filters its sample posts. It does not run a live recommendation system.</p>`
      );
      break;
    case 'choose-interest':
      category = b.dataset.value;
      closeModal();
      render();
      break;
    case 'post-options':
      modal(
        'A product post, a real store behind it.',
        `<p>Like a find publicly, save it privately, or open the merchant’s shop to explore their products. This is a sample product post, not a standalone promotional post.</p>`,
        button('Visit this store', 'view-store', '', product(b.dataset.id).store) +
          button('Close', 'close', 'secondary')
      );
      break;
    case 'share-post':
      modal(
        'A good find is worth sharing.',
        `<p>Copy this product’s link. Nothing is sent automatically.</p><label class="field">Product link<input id="share-url" readonly value="${esc(location.href.split('#')[0] + '#product/' + b.dataset.id)}"></label>`,
        button('Copy link', 'copy-link')
      );
      break;
    case 'copy-link': {
      const input = $('#share-url');
      try {
        await navigator.clipboard.writeText(input.value);
        toast('Product link copied.');
      } catch {
        input.select();
        toast('Select and copy the link from this field.');
      }
      break;
    }
  }
});

// Use the existing cart selection flow; feed actions always start at quantity one.
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-action="feed-add-cart"]');
  if (!b) return;
  const p = product(b.dataset.id);
  quantity = 1;
  variant = p.variants[0];
  if (p.kind === 'measured') {
    go('product/' + p.id);
    return;
  }
  if (p.variants.length === 1) {
    cartAdd(p.id);
    return;
  }
  modal(
    'Choose your option',
    `<form id="feed-cart-selection" data-id="${p.id}" class="stack"><p>${esc(p.name)} · Listed price</p><label class="field">Option<select name="variant">${catalogVariants(
      p
    )
      .filter((v) => v.active !== false)
      .map(
        (v) =>
          `<option value="${esc(v.name)}" ${availableStock(p, { variant: v.name }) <= 0 ? 'disabled' : ''}>${esc(v.name)} · ${money(v.price)}</option>`
      )
      .join(
        ''
      )}</select></label><button class="btn full">Add to cart ${icon('bag')}</button><p class="caption">Adds one item at its listed price. You can adjust quantity in your bag.</p></form>`
  );
});
document.addEventListener('submit', (e) => {
  if (e.target.id !== 'feed-cart-selection') return;
  e.preventDefault();
  variant = new FormData(e.target).get('variant');
  quantity = 1;
  closeModal();
  cartAdd(e.target.dataset.id);
});
