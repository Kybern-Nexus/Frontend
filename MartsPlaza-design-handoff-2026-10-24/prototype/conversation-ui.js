function conversationStatus() {
  const p = product(route?.[1]) || product(1);
  state.conversationStates ??= {};
  return (state.conversationStates[`${p.store}:${p.id}`] ??= {
    controller: 'Marts',
    reviewPending: false,
    selections: {},
  });
}
function messages(merchant = false) {
  const p = product(Number(route[1]) || 1) || product(1);
  if (merchant && p.store !== 1)
    return workspace(
      '<section class="card"><h1>This conversation belongs to another store.</h1><a href="#merchant-messages/1" class="text-link">Return to your conversations</a></section>'
    );
  seedConversation(p);
  const s = store(p.store),
    meta = conversationStatus();
  meta.selections ??= {};
  const selection = (meta.selections[p.id] ??= {
    variant: p.variants.includes(variant) ? variant : p.variants[0],
    qty: Number.isInteger(quantity) && quantity > 0 ? quantity : 1,
  });
  variant = selection.variant;
  quantity = selection.qty;
  const history = state.messages[s.id] || [],
    threads = merchant ? [s] : stores.filter((x) => state.messages[x.id] || x.id === s.id),
    active = selectedProduct(p.id);
  const content = `<div class="inbox-layout conversation-layout"><aside class="inbox-side"><h2>${merchant ? 'Customers' : 'Your stores'}</h2>${threads.map((x) => `<a class="thread-link ${x.id === s.id ? 'active' : ''}" href="#${merchant ? 'merchant-messages' : 'messages'}/${state.products.find((p) => p.store === x.id && published(p))?.id || 1}">${storeAvatar(store(x.id), 'avatar')}<span><strong>${merchant ? 'Tomi · Sample customer' : esc(store(x.id).name)}</strong><small>Ongoing conversation</small></span></a>`).join('')}<p class="conversation-side-note">Product discussions share this store relationship. Each deal has its own selection and terms.</p></aside><section class="thread"><div class="thread-header">${storeAvatar(s)}<div class="grow"><h3>${merchant ? 'Tomi · Sample customer' : esc(s.name)}</h3><span class="caption">${meta.controller === 'Seller' ? 'Merchant in control · Marts paused' : 'Marts · automated store assistant'}</span></div>${merchant ? button(meta.controller === 'Seller' ? 'Resume Marts' : 'Take over', 'takeover', 'secondary small') : button('View store', 'view-store', 'secondary small', s.id)}</div><div class="conversation-demo">Scripted design walkthrough · no AI or merchant is connected.</div><div class="thread-context">${image(p)}<span class="grow"><a href="#product/${p.id}"><strong>${esc(p.name)}</strong></a><br>${money(active.price)} per ${esc(p.unit)} · ${p.negotiable ? 'Negotiable' : 'Fixed price'}</span></div>${
    p.kind !== 'measured'
      ? `<div class="conversation-selection"><label>Option<select id="conversation-variant">${catalogVariants(
          p
        )
          .filter((v) => v.active !== false)
          .map((v) => `<option ${v.name === variant ? 'selected' : ''}>${esc(v.name)}</option>`)
          .join(
            ''
          )}</select></label><label>Quantity<input id="conversation-quantity" type="number" min="1" step="1" value="${quantity}"></label><small>Changing the selection replaces an unaccepted offer. Accepted cart terms stay intact.</small></div>`
      : ''
  }${meta.reviewPending ? `<div class="conversation-review-banner">${pill('Awaiting merchant review', 'orange')}<p>Waiting doesn’t reserve stock or extend an offer’s expiry.</p>${merchant ? button('Review request', 'chat-seller-review', 'secondary small') : button('Withdraw request', 'withdraw-review', 'ghost small')}</div>` : ''}<div class="chat-history" id="chat-history"><div class="date-label">SAMPLE CONVERSATION</div>${history.map((m) => `<div class="message ${m.who === 'buyer' ? 'buyer' : ''}"><div class="author">${m.who === 'buyer' ? (merchant ? 'Customer' : 'You') : m.who === 'seller' ? (merchant ? 'You · Merchant' : 'Merchant') : 'Marts · automated'}</div><div class="message-text">${esc(m.text)}</div></div>`).join('')}${merchant ? merchantOfferPreview(p) : offerCard(p)}</div><div class="chat-compose">${merchant ? `<div class="conversation-seller-controls">${pill(meta.controller === 'Seller' ? 'You are replying' : 'Take over to reply', meta.controller === 'Seller' ? 'green' : '')}<span>Control changes apply only to this product negotiation.</span></div>` : `<div class="chat-hints">${p.negotiable && p.kind !== 'measured' ? `<button data-action="chat-hint" data-id="${p.id}" data-value="What is your best price?">Ask about price</button>` : ''}<button data-action="chat-hint" data-id="${p.id}" data-value="Tell me about this product">Product details</button><button data-action="request-seller" data-id="${p.id}">Talk to merchant</button></div>`}<form class="chat-form" id="${merchant ? 'merchant-chat-form' : 'chat-form'}" data-id="${p.id}"><input name="message" placeholder="${merchant ? 'Reply as the merchant…' : p.negotiable ? 'Ask a question or make an offer…' : 'Ask about this fixed-price product…'}" aria-label="Message" maxlength="8000" required ${merchant && meta.controller !== 'Seller' ? 'disabled' : ''}><button class="btn" aria-label="Send message" ${merchant && meta.controller !== 'Seller' ? 'disabled' : ''}>${icon('send')}</button></form><p class="caption" style="margin-top:12px">Messages alone never accept a deal or authorize a payment.</p></div></section><aside class="conversation-guide"><section class="card"><span class="eyebrow">A CLEAR PATH TO A DEAL</span><h2>A conversation.<br>Then clear terms.</h2><ol><li>Choose the exact option and quantity.</li><li>Ask questions or discuss a negotiable price.</li><li>Review a structured offer summary.</li><li>Explicitly accept, then check out.</li></ol><p>Delivery terms are acknowledged separately. Payment and any stock reservation follow the stated policy.</p><a class="text-link" href="#product/${p.id}">Review product ${icon('arrow')}</a></section><section class="card"><h3>Keep exploring this store</h3>${
    state.products
      .filter((x) => x.store === p.store && published(x) && x.id !== p.id)
      .map(
        (x) =>
          `<a class="conversation-product-link" href="#${merchant ? 'merchant-messages' : 'messages'}/${x.id}">${image(x)}<span>${esc(x.name)}</span>${icon('chevron')}</a>`
      )
      .join('') || '<p>No other published products in this sample store.</p>'
  }</section></aside></div>`;
  return merchant
    ? workspace(
        `<div class="page-top"><div><h1>Store conversations</h1><p class="subheading">Reply, take control and review exact terms.</p></div></div>${content}`
      )
    : `<main class="wrap" id="main"><div class="page-top"><div><h1>A conversation goes a long way.</h1><p class="subheading">One relationship with the store. Clear terms for every purchase.</p></div></div>${content}</main>`;
}
function merchantOfferPreview(p) {
  const o = state.offers[p.id];
  return o
    ? `<div class="info-box"><strong>Buyer-facing offer: ${money(o.price * o.qty)}</strong><br>${esc(o.variant)} · ${o.qty} ${esc(p.unit)} · expires ${date(o.expires)}. The buyer must review and accept; you cannot accept for them.</div>`
    : '';
}
function reviewDeal(id) {
  const p = product(id),
    o = state.offers[id];
  if (o?.productVersion && o.productVersion !== (p.version || 1))
    return toast('The product changed. Request a fresh offer before accepting.');
  if (!p.negotiable || !o || Date.now() > o.expires)
    return toast('That offer is unavailable or expired. Request a fresh one.');
  modal(
    'Review your deal',
    `<p>Check the exact selection before you agree.</p><section class="deal-summary"><h3>${esc(p.name)}</h3><dl><div><dt>Store</dt><dd>${esc(store(p.store).name)}</dd></div><div><dt>Option</dt><dd>${esc(o.variant)}</dd></div><div><dt>Quantity</dt><dd>${o.qty} ${esc(p.unit)}</dd></div><div><dt>Goods total</dt><dd>${money(o.price * o.qty)}</dd></div></dl><p>${o.conditions ? 'Conditions: ' + esc(o.conditions) : 'No extra conditions.'}</p><p class="caption">Valid until ${date(o.expires)}. Delivery is not included in this goods total.</p></section><div class="info-box">${state.settings.reserve && p.store === 1 ? 'Acceptance reserves stock for the configured 30-minute sample window.' : 'Acceptance does not reserve stock. Payment secures stock under the default policy.'}</div><label class="deal-ack"><input type="checkbox" id="deal-terms-ack"><span>I have reviewed this summary and understand that delivery options, charges and timing are confirmed at checkout.</span></label>`,
    button('Keep chatting', 'close', 'secondary') +
      `<button class="btn" data-action="accept-deal" data-id="${p.id}" disabled>Accept deal & add to bag</button>`
  );
}
document.addEventListener('change', (e) => {
  if (e.target.id === 'deal-terms-ack')
    $('#dialog [data-action=accept-deal]').disabled = !e.target.checked;
  if (['conversation-variant', 'conversation-quantity'].includes(e.target.id)) {
    const q = Number($('#conversation-quantity').value);
    if (!Number.isInteger(q) || q < 1) {
      toast('Choose a positive whole-item quantity.');
      $('#conversation-quantity').value = quantity;
      return;
    }
    const p = product(route[1] || 1),
      meta = conversationStatus();
    meta.selections[p.id] = { variant: $('#conversation-variant').value, qty: q };
    delete state.offers[p.id];
    persist();
    render();
  }
});
document.addEventListener('submit', (e) => {
  if (e.target.id !== 'merchant-chat-form') return;
  e.preventDefault();
  if (conversationStatus().controller !== 'Seller') return;
  const p = product(e.target.dataset.id);
  state.messages[p.store].push({
    who: 'seller',
    text: String(new FormData(e.target).get('message')).trim(),
  });
  persist();
  render();
});
function openChatSellerReview() {
  const meta = conversationStatus(),
    request = meta.review,
    p = product(request?.productId || route[1] || 1);
  if (route[0] !== 'merchant-messages' || p.store !== 1)
    return toast('Open your own merchant conversation to review this request.');
  if (!p.negotiable) {
    modal(
      'Reply to the product enquiry',
      '<p>This is a fixed-price product. Take over the conversation to answer the customer; this request does not create a discounted offer.</p>',
      button('Close', 'close')
    );
    return;
  }
  const qty = request?.qty || 1,
    option = request?.variant || p.variants[0];
  modal(
    'Review this customer’s request',
    `<form id="chat-seller-decision" data-id="${p.id}" class="stack"><p><strong>${esc(p.name)}</strong><br>${esc(option)} · ${qty} ${esc(p.unit)} · Tomi (sample buyer)</p><label class="field">One-time goods total (₦)<input name="total" type="number" min="0.01" step="0.01" required value="${(state.offers[p.id]?.price || p.price) * qty}"></label><label class="field">Conditions (optional)<textarea name="conditions" maxlength="1000" placeholder="Only terms that apply to this exact selection."></textarea></label><label class="deal-ack"><input type="checkbox" name="confirmed" required><span>I confirm this exact buyer, product, option, quantity, total and conditions. This does not change my product’s general private minimum.</span></label><button class="btn">Confirm one-time offer</button><button type="button" class="btn secondary" data-action="chat-decline-review">Decline request</button></form>`
  );
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-action]');
  if (!b) return;
  if (b.dataset.action === 'chat-seller-review') openChatSellerReview();
  if (b.dataset.action === 'chat-decline-review') {
    const meta = conversationStatus();
    meta.reviewPending = false;
    meta.review = null;
    persist();
    closeModal();
    render();
    toast('Request declined. No offer was accepted.');
  }
});
document.addEventListener('submit', (e) => {
  if (e.target.id !== 'chat-seller-decision') return;
  e.preventDefault();
  if (route[0] !== 'merchant-messages') return;
  const d = new FormData(e.target),
    p = product(e.target.dataset.id),
    meta = conversationStatus(),
    req = meta.review;
  if (p.store !== 1 || !req || !d.has('confirmed')) return;
  const total = Number(d.get('total'));
  if (!Number.isFinite(total) || total <= 0) return;
  state.offers[p.id] = {
    price: total / req.qty,
    qty: req.qty,
    variant: req.variant,
    expires: Date.now() + 86400000,
    conditions: String(d.get('conditions')).trim(),
    productVersion: p.version || 1,
  };
  meta.reviewPending = false;
  meta.review = null;
  state.messages[p.store].push({
    who: 'seller',
    text:
      'I’ve confirmed a one-time goods offer of ' +
      money(total) +
      ' for ' +
      req.qty +
      ' ' +
      p.unit +
      '. Please review the structured summary before accepting.',
  });
  persist();
  closeModal();
  render();
});
