let helpQuery = '',
  helpTopic = 'All';
const helpArticles = [
  {
    topic: 'Buying',
    title: 'Where can I check my order?',
    text: 'Open Your orders, choose the order and review its current status. Orders from different stores are tracked separately.',
    href: 'orders',
    cta: 'Your orders',
  },
  {
    topic: 'Buying',
    title: 'My payment result is pending. Should I pay again?',
    text: 'Check the existing payment status first. Avoid starting another payment while the result is being confirmed. In this preview, the shopping bag links back to the pending checkout.',
    href: 'cart',
    cta: 'Your shopping bag',
  },
  {
    topic: 'Buying',
    title: 'Something is wrong with an item. What should I do?',
    text: 'Open the order and choose Report an item problem. Select the affected item and quantity. You can request human support from your case without waiting for the merchant.',
    href: 'orders',
    cta: 'Open an order',
  },
  {
    topic: 'Buying',
    title: 'When should I share a handover code?',
    text: 'Only when the goods are physically handed over. A handover code is not a review of product quality or a substitute for reporting an item problem.',
    href: 'orders',
    cta: 'Review your order',
  },
  {
    topic: 'Account',
    title: 'How do I verify my email or reset my password?',
    text: 'Email verification uses a link sent to your inbox. If you forgot your password, request reset instructions. Verification and password-reset links are separate.',
    href: 'forgot-password',
    cta: 'Reset password',
  },
  {
    topic: 'Account',
    title: 'Where can I change my profile and appearance?',
    text: 'Open Settings from your account menu. Personal details, security and appearance apply to your account whether you buy, sell or both.',
    href: 'account/profile',
    cta: 'Account settings',
  },
  {
    topic: 'Selling',
    title: 'How do I set up my bank account and KYC?',
    text: 'Open Bank & verification from the merchant workspace. Bank approval and identity review are separate. Both are required for payouts in this design.',
    href: 'merchant-verification',
    cta: 'Bank & verification',
  },
  {
    topic: 'Selling',
    title: 'Why can’t I withdraw all of my proceeds?',
    text: 'Only available, released proceeds can be requested. Pending proceeds, affected dispute holds and payouts already processing are excluded.',
    href: 'merchant-payouts',
    cta: 'Payouts',
  },
  {
    topic: 'Selling',
    title: 'Can I change when my store accepts orders?',
    text: 'Merchant presence, store status, opening hours and accepting online orders are separate settings. Review them in your store setup.',
    href: 'store-setup',
    cta: 'Store setup',
  },
  {
    topic: 'Selling',
    title: 'How does Marts negotiate for my store?',
    text: 'Marts follows your selling instructions for negotiable products. Fixed-price products remain available at their listed price. Review the settings and each product’s pricing rules.',
    href: 'selling',
    cta: 'Marts settings',
  },
];
function helpCenter() {
  const merchant = state.session?.role === 'merchant',
    shown = helpArticles.filter(
      (a) =>
        (helpTopic === 'All' || a.topic === helpTopic) &&
        (!helpQuery || (a.title + ' ' + a.text).toLowerCase().includes(helpQuery.toLowerCase()))
    ),
    cases = state.orders.filter((o) => o.disputed),
    content = `<div class="page-top"><div><span class="eyebrow">A clear next step</span><h1>How can we help?</h1><p class="subheading">Find an answer or pick up where your order case left off.</p></div></div><section class="card help-search-card"><form id="help-search-form" role="search"><label class="field">Search help<input name="help" type="search" maxlength="100" placeholder="Try payment, verification or an item problem" value="${esc(helpQuery)}"></label><button class="btn">Search help</button></form></section><div class="help-quick-links section-gap"><a class="card" href="#orders">${icon('box')}<strong>Order & item help</strong><span>Track an order or report a problem</span>${icon('arrow')}</a><a class="card" href="#account/profile">${icon('user')}<strong>Account help</strong><span>Profile, password and preferences</span>${icon('arrow')}</a>${merchant ? '<a class="card" href="#merchant-verification">' + icon('shield') + '<strong>Bank & KYC</strong><span>Review your payout readiness</span>' + icon('arrow') + '</a>' : '<a class="card" href="#cart">' + icon('bag') + '<strong>Checkout help</strong><span>Review your bag and payment status</span>' + icon('arrow') + '</a>'}</div><div class="two-col section-gap"><section class="stack"><h2>Common questions</h2><div class="buyer-order-tabs" role="group" aria-label="Help topics">${['All', 'Buying', 'Selling', 'Account'].map((t) => `<button class="chip ${helpTopic === t ? 'active' : ''}" data-action="help-topic" data-value="${t}" aria-pressed="${helpTopic === t}">${t}</button>`).join('')}</div><div class="card help-articles">${shown.length ? shown.map((a) => `<details><summary>${esc(a.title)}</summary><p>${esc(a.text)}</p><a class="text-link" href="#${a.href}">${a.cta} →</a></details>`).join('') : `<div class="stack"><h3>No help articles found.</h3><p>Try a shorter phrase or another topic.</p><button class="btn secondary" data-action="help-clear">Show all questions</button></div>`}</div></section><aside class="stack"><section class="card stack"><h2>Your item cases</h2>${cases.length ? cases.map((o) => `<a class="help-case-link" href="#case/${o.id}"><strong>${esc(o.id)} · ${esc(store(o.store).name)}</strong><span>${esc(o.resolution ? 'Decision available' : o.humanRequested ? 'Human support requested' : 'Under review')}</span>${icon('chevron')}</a>`).join('') : '<p>No sample item cases are open. Start from an order to report the affected item.</p>'}<a class="btn secondary" href="#orders">Open your orders</a></section><section class="card stack"><h3>Need more help?</h3><a class="btn secondary" href="#support-requests/new">Create a sample request →</a><a class="text-link" href="#support-requests">Your support requests →</a><p>Open your case and select Request human support. A request is separate from a refund decision.</p><div class="info-box">Design preview: support requests stay in this browser. No staff member, email or chat service is contacted.</div><p class="caption">General support intake, staffing and response times need their own service contract. No response time is promised here.</p></section></aside></div>`;
  return merchant ? workspace(content) : `<main class="wrap" id="main">${content}</main>`;
}
document.addEventListener('submit', (e) => {
  if (e.target.id !== 'help-search-form') return;
  e.preventDefault();
  helpQuery = String(new FormData(e.target).get('help')).trim();
  render();
});
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-action]');
  if (!b) return;
  if (b.dataset.action === 'help-topic') {
    helpTopic = b.dataset.value;
    render();
  }
  if (b.dataset.action === 'help-clear') {
    helpQuery = '';
    helpTopic = 'All';
    render();
  }
});
