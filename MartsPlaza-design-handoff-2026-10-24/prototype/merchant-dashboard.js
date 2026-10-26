/* Dashboard source map: Backend aa95171; store, catalog and conversation DTOs. */
function merchant() {
  const s = store(1),
    products = state.products.filter((p) => p.store === 1),
    variants = products
      .filter((p) => p.status !== 'archived')
      .flatMap((p) =>
        catalogVariants(p)
          .filter((v) => v.active !== false)
          .map((v) => ({ ...v, product: p }))
      ),
    low = variants.filter((v) => v.stock - (v.reserved || 0) < 5),
    drafts = products.filter((p) => p.status === 'draft'),
    live = products.filter((p) => published(p));
  const tasks = [];
  if (!state.profile.complete)
    tasks.push({
      icon: 'home',
      title: 'Finish setting up your store',
      text: 'Check your identity, location and opening hours.',
      href: 'store-setup',
      cta: 'Continue setup',
    });
  if (drafts.length)
    tasks.push({
      icon: 'box',
      title: `${drafts.length} product draft${drafts.length === 1 ? ' is' : 's are'} waiting`,
      text: 'Review the details and publish when you’re ready.',
      action: 'dashboard-drafts',
      cta: 'Review drafts',
    });
  if (low.length)
    tasks.push({
      icon: 'box',
      title: `${low.length} variant${low.length === 1 ? ' needs' : 's need'} a stock check`,
      text: 'Review available quantities and record any stock movements.',
      action: 'dashboard-low',
      cta: 'Check stock',
    });
  if (!products.length)
    tasks.push({
      icon: 'plus',
      title: 'Add your first product',
      text: 'Bring your store to life with something customers can discover.',
      href: 'product-editor/new',
      cta: 'Add product',
    });
  return workspace(
    `<div class="page-top dashboard-heading"><div><span class="eyebrow">YOUR STORE, IN FOCUS</span><h1>Let’s make today a good one.</h1><p class="subheading">A clear view of your shop, and what to take care of next.</p></div><a href="#product-editor/new" class="btn">${icon('plus')} Add product</a></div><section class="dashboard-store"><div class="dashboard-store-identity">${storeAvatar(s)}<div><h2>${esc(s.name)}</h2><p>${esc(s.location)}</p><a href="#store/1" class="text-link">View your storefront ${icon('arrow')}</a></div></div><div class="dashboard-status"><span>${pill(state.profile.store_status === 'INACTIVE' ? 'Store inactive' : 'Store active', state.profile.store_status === 'INACTIVE' ? '' : 'green')}</span><span>${pill('You’re ' + s.presence.toLowerCase())}</span><span>${pill(s.accepting ? 'Online orders enabled' : 'Online orders paused', s.accepting ? 'green' : 'orange')}</span></div><button class="btn secondary small" data-action="dashboard-availability">Manage availability</button></section>${dashboardVerificationPrompt()}${reportingNotice()}${moneyCards()}<div class="dashboard-finance-actions"><a class="text-link" href="#merchant-report/money/all">View proceeds breakdown →</a><button class="btn small" data-action="report-withdraw">Request payout</button></div><div class="dashboard-report-grid">${salesChart()}${orderQueues()}</div><div class="dashboard-quick-tools"><a href="#product-editor/new">${icon('plus')} Add product</a><button data-action="report-external-sale">${icon('box')} Record external sale</button><a href="#merchant-messages">${icon('chat')} Review conversations</a><a href="#selling">${icon('spark')} Marts settings</a><button data-action="copy-store">${icon('send')} Share store</button><button data-action="report-export">${icon('arrow')} Export sales</button></div>${topProducts()}<h2 class="catalog-health-title">Catalog health</h2><div class="inventory-summary dashboard-metrics">${[
      ['Published products', live.length, 'Visible in your catalog', 'dashboard-published'],
      ['Product drafts', drafts.length, 'Ready when you are', 'dashboard-drafts'],
      ['Low-stock variants', low.length, 'Fewer than 5 available', 'dashboard-low'],
      ['Active variants', variants.length, 'Across unarchived products', 'dashboard-inventory'],
    ]
      .map(
        ([label, value, note, action]) =>
          `<button data-action="${action}"><span>${label}</span><strong>${value}</strong><small>${note}</small>${icon('arrow')}</button>`
      )
      .join(
        ''
      )}</div><div class="dashboard-main-grid"><section class="card dashboard-next"><div class="between"><div><h2>Your next steps</h2><p class="caption">A little attention goes a long way.</p></div>${pill(tasks.length + ' tasks')}</div>${tasks.length ? tasks.map((t) => `<div class="dashboard-task"><span class="task-icon">${icon(t.icon)}</span><div><h3>${t.title}</h3><p>${t.text}</p>${t.href ? `<a class="text-link" href="#${t.href}">${t.cta} ${icon('arrow')}</a>` : `<button class="text-link" data-action="${t.action}">${t.cta} ${icon('arrow')}</button>`}</div></div>`).join('') : `<div class="dashboard-clear">${icon('check')}<h3>Your catalog is in good shape.</h3><p>No drafts or low-stock variants need attention in this preview.</p><a href="#inventory" class="text-link">Review your inventory ${icon('arrow')}</a></div>`}</section><aside class="dashboard-shortcuts"><section class="card"><h2>Keep the conversation going.</h2><p>Open your store conversations to respond to customers and review negotiation activity.</p><a href="#merchant-messages" class="btn secondary">${icon('chat')} Open conversations</a><a href="#selling" class="text-link">Review Marts settings ${icon('arrow')}</a></section><section class="dashboard-share"><span class="eyebrow">BRING YOUR PEOPLE IN</span><h2>Your store has a link.<br>Make it travel.</h2><p>Share your storefront with customers who already know you—and those who are about to.</p><button class="btn secondary" data-action="copy-store">Copy storefront link ${icon('arrow')}</button></section></aside></div><section class="card section-gap dashboard-stock"><div class="between"><div><h2>A little attention for your shelves.</h2><p class="caption">Low stock means fewer than 5 available base units. This is a display threshold.</p></div><a href="#inventory" class="text-link">All inventory ${icon('arrow')}</a></div>${
      low.length
        ? `<div class="dashboard-stock-list">${low
            .slice(0, 4)
            .map(
              (v) =>
                `<div>${image(v.product)}<span class="grow"><strong>${esc(v.product.name)}</strong><small>${esc(v.sku)} · ${esc(v.name)}</small></span>${pill(v.stock - (v.reserved || 0) + ' ' + v.product.unit + ' available', 'orange')}<button class="text-link" data-action="adjust-stock" data-id="${v.product.id}">Record movement</button></div>`
            )
            .join('')}</div>`
        : '<p class="dashboard-empty">No low-stock variants right now.</p>'
    }</section>`
  );
}
function dashboardFilter(filter) {
  inventoryFilter = filter;
  inventorySearch = '';
  go('inventory');
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-action]');
  if (!b) return;
  switch (b.dataset.action) {
    case 'dashboard-drafts':
      dashboardFilter('Draft');
      break;
    case 'dashboard-published':
      dashboardFilter('Published');
      break;
    case 'dashboard-low':
      dashboardFilter('Low stock');
      break;
    case 'dashboard-inventory':
      dashboardFilter('All');
      break;
    case 'dashboard-availability': {
      const p = state.profile;
      modal(
        'Your availability, clearly set',
        `<form id="dashboard-availability-form" class="stack"><p>Your merchant presence and online order settings are independent. Being away doesn’t automatically pause orders.</p><label class="field">Merchant availability<select name="merchant_presence"><option value="available" ${p.presence === 'Available' ? 'selected' : ''}>Available</option><option value="away" ${p.presence === 'Away' ? 'selected' : ''}>Away</option></select></label><label class="setting-row"><span><strong>Accept online orders</strong><small>Inactive stores cannot accept orders, even when this is enabled.</small></span><input type="checkbox" class="switch" name="accepting_orders" ${p.accepting ? 'checked' : ''}></label><a href="#store-setup" data-action="close" class="text-link">Edit store status and opening hours</a><button class="btn full">Save availability</button></form>`
      );
      break;
    }
  }
});
document.addEventListener('submit', (e) => {
  if (e.target.id !== 'dashboard-availability-form') return;
  e.preventDefault();
  const d = new FormData(e.target);
  state.profile.presence = d.get('merchant_presence') === 'available' ? 'Available' : 'Away';
  state.profile.accepting = d.has('accepting_orders');
  persist();
  closeModal();
  render();
  toast('Sample availability updated.');
});

function dashboardVerificationPrompt() {
  const v = verificationState(),
    ready = state.verified,
    correction = v.bank === 'correction' || ['correction', 'rejected'].includes(v.kyc),
    pending = v.bank === 'pending' || v.kyc === 'pending';
  return `<section class="dashboard-verification-prompt"><span class="task-icon">${icon('shield')}</span><div class="grow"><h2>${ready ? 'Your payout checks are complete' : correction ? 'Your verification needs an update' : pending ? 'Your verification is in progress' : 'Get ready to receive payouts'}</h2><p>Bank account: ${verificationLabel(v.bank)} · Identity & business: ${verificationLabel(v.kyc)}</p></div><a class="btn ${ready ? 'secondary' : ''} small" href="#merchant-verification">${ready ? 'Manage verification' : correction ? 'Review changes' : pending ? 'View verification' : 'Set up bank & KYC'} ${icon('arrow')}</a></section>`;
}
