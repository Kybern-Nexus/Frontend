function buyerCase() {
  const o = state.orders.find((o) => o.id === route[1]);
  if (!o?.disputed) return notFound();
  const p = product(o.disputeItem);
  return `<main class="wrap" id="main">${breadcrumbs([['Orders', 'orders'], [o.id, 'order/' + o.id], ['Your case']])}<div class="page-top"><div><span class="eyebrow">You don’t have to figure it out alone</span><h1>Let’s make the next step clear.</h1><p class="subheading">Case ${esc(o.id)}-01 · ${esc(store(o.store).name)}</p></div>${pill(o.resolution ? 'Decision available' : 'Under review', 'orange')}</div><div class="two-col"><div class="stack"><section class="card stack"><h2>Your reported item</h2><p><strong>${esc(p.name)}</strong><br>${o.disputeQty} ${esc(p.unit)} affected · ${esc(o.disputeReason)}</p><p>${esc(o.disputeText)}</p><span class="caption">Illustrative affected goods amount</span><strong class="product-price">${money(o.items.find((c) => c.id === p.id).price * o.disputeQty)}</strong><div class="info-box">Only the selected quantity is included in this sample case. Unaffected quantities follow their normal rules. A report does not automatically approve a refund.</div></section><section class="card stack"><h2>Case activity</h2><ul class="timeline"><li class="done"><span class="dot">${icon('check')}</span><div><strong>Issue reported</strong><small>${o.caseOpened ? date(o.caseOpened) : 'Sample case opened'}</small></div></li><li class="${o.resolution ? 'done' : 'current'}"><span class="dot"></span><div><strong>${o.humanRequested ? 'Human support requested' : 'Reviewing the details'}</strong><small>Support can be requested immediately. Unresolved cases are intended to escalate after 48 hours.</small></div></li>${o.resolution ? `<li class="current"><span class="dot"></span><div><strong>${esc(o.resolution)}</strong><small>Review the decision and any applicable return conditions before a refund proceeds.</small></div></li>` : ''}</ul>${returnEligible(o) ? `<a class="btn" href="#return/${o.id}">View return & refund steps ${icon('arrow')}</a>` : ''}${!o.humanRequested ? button('Request human support', 'buyer-human', 'secondary', o.id) : '<p class="caption">Human support requested in this walkthrough. No external notification was sent.</p>'}</section><section class="card stack"><h2>Supporting evidence</h2><p class="caption">File names only are saved in this preview. No files are uploaded.</p>${(o.caseEvidence || []).length ? `<ul>${o.caseEvidence.map((n) => `<li>${esc(n)}</li>`).join('')}</ul>` : '<p>No attachments added.</p>'}<form id="buyer-case-evidence" data-id="${o.id}" class="stack"><label class="field">Add sample evidence<input type="file" multiple name="evidence" accept="image/*,.pdf" required></label><button class="btn secondary">Save sample file names</button></form></section></div><aside class="stack"><section class="card stack"><h3>What to expect</h3><p>Keep packaging and photographs until your case is resolved. Share only information relevant to this order.</p><p>Don’t return goods until return arrangements are confirmed. Never post bank details in chat.</p><a class="text-link" href="#order/${o.id}">Back to your order ${icon('arrow')}</a></section><section class="card stack"><span class="demo-tag">Design walkthrough</span><p>No dispute or refund service is connected. Sample outcomes below let you review the intended next steps.</p>${button('Preview return-required decision', 'buyer-case-decision', 'secondary', o.id)}</section></aside></div></main>`;
}
function returns() {
  const o = state.orders.find((o) => o.id === route[1]);
  if (o?.status === 'Cancelled' && !o.resolution)
    return `<main class="wrap" id="main">${breadcrumbs([['Orders', 'orders'], [o.id, 'order/' + o.id], ['Cancellation refund']])}<section class="card stack payment-status"><span class="eyebrow">Cancellation update</span><h1>Your sample refund is pending.</h1><p>${esc(o.id)} · ${esc(store(o.store).name)}</p><div class="info-box">Cancellation has been recorded. Refund eligibility, amount and processing status still need confirmation. No bank transfer has occurred.</div><p>There is no return instruction for this cancelled order. We’ll show the refund details here when available.</p><p class="caption">Design preview · Refund initiation and provider reconciliation require backend implementation.</p><a class="btn secondary" href="#order/${o.id}">Back to order</a></section></main>`;
  return legacyReturns();
}
function buyerReport(o) {
  modal(
    'Tell us about the affected item',
    `<form id="buyer-report-form" data-id="${o.id}" class="stack"><p>Use sample details only. Reporting an issue does not automatically approve a return or refund.</p><label class="field">Item<select name="item">${o.items.map((c) => `<option value="${c.id}">${esc(product(c.id).name)} · ${c.qty} ${esc(product(c.id).unit)}</option>`).join('')}</select></label><label class="field">Affected quantity<input name="qty" type="number" min="${product(o.items[0].id).kind === 'measured' ? '0.000001' : '1'}" step="${product(o.items[0].id).kind === 'measured' ? '0.000001' : '1'}" max="${o.items[0].qty}" value="${Math.min(1, o.items[0].qty)}" required><small>Use the order’s base unit. Include only the quantity affected.</small></label><label class="field">What happened?<select name="reason"><option>Incorrect item received</option><option>Damaged or defective goods</option><option>Materially misrepresented goods</option><option>Missing or not received</option></select></label><label class="field">Tell us more<textarea name="detail" required maxlength="1000" placeholder="Describe the issue using sample information."></textarea></label><label class="field">Evidence (optional)<input type="file" name="evidence" multiple accept="image/*,.pdf"><small>Only file names are saved; no uploads.</small></label><button class="btn">Open sample case</button></form>`
  );
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-action]');
  if (!b) return;
  const a = b.dataset.action,
    o = state.orders.find((o) => o.id === (b.dataset.id || route[1]));
  if (!o) return;
  if (a === 'buyer-report') {
    if (o.disputed) return go('case/' + o.id);
    buyerReport(o);
  }
  if (a === 'buyer-human') {
    o.humanRequested = true;
    persist();
    render();
    toast('Human support requested in this preview only.');
  }
  if (a === 'buyer-case-decision') {
    o.resolution = 'Return-required refund';
    o.reviewDeadline = Date.now() + 172800000;
    persist();
    go('return/' + o.id);
  }
});
document.addEventListener('change', (e) => {
  if (e.target.closest('#buyer-report-form') && e.target.name === 'item') {
    const o = state.orders.find((o) => o.id === e.target.form.dataset.id),
      c = o.items.find((c) => c.id === Number(e.target.value)),
      q = e.target.form.elements.qty,
      measured = product(c.id).kind === 'measured';
    q.min = measured ? '0.000001' : '1';
    q.step = q.min;
    q.max = c.qty;
    q.value = Math.min(1, c.qty);
  }
});
document.addEventListener('submit', (e) => {
  const f = e.target;
  if (!['buyer-report-form', 'buyer-case-evidence'].includes(f.id)) return;
  e.preventDefault();
  const d = new FormData(f),
    o = state.orders.find((o) => o.id === f.dataset.id);
  if (!o) return;
  const files = d
    .getAll('evidence')
    .filter((x) => x.size)
    .map((x) => x.name);
  if (f.id === 'buyer-case-evidence') {
    o.caseEvidence = [...new Set([...(o.caseEvidence || []), ...files])];
    persist();
    render();
    return toast('Sample file names saved. Nothing uploaded.');
  }
  const id = Number(d.get('item')),
    c = o.items.find((c) => c.id === id),
    q = Number(d.get('qty'));
  if (
    !c ||
    !Number.isFinite(q) ||
    q <= 0 ||
    q > c.qty ||
    (product(id).kind !== 'measured' && !Number.isInteger(q))
  )
    return toast('Choose a valid affected quantity within this order.');
  o.disputed = true;
  o.disputeItem = id;
  o.disputeQty = q;
  o.disputeReason = String(d.get('reason'));
  o.disputeText = String(d.get('detail')).trim();
  o.caseEvidence = files;
  o.evidence = files.join(', ');
  o.caseOpened = Date.now();
  persist();
  closeModal();
  go('case/' + o.id);
});
