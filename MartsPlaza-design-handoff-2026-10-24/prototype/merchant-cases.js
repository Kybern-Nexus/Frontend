function merchantCaseSources() {
  const own = state.orders
    .filter((o) => o.store === 1 && o.disputed)
    .map((o) => ({
      id: o.id,
      buyer: 'Sample buyer',
      product: o.disputeItem,
      qty: o.disputeQty,
      reason: o.disputeReason,
      text: o.disputeText,
      price: o.items.find((c) => c.id === o.disputeItem)?.price || 0,
      evidence: o.caseEvidence || [o.evidence].filter(Boolean),
      opened: o.caseOpened,
    }));
  if (!own.some((o) => o.id === 'MP-1043'))
    own.push({
      id: 'MP-1043',
      buyer: 'Seyi F.',
      product: 5,
      qty: 1,
      reason: 'Damaged or defective goods',
      text: 'Sample complaint: the kettle arrived with visible damage and does not switch on.',
      price: 18500,
      evidence: ['sample-damaged-item.jpg', 'sample-packaging.jpg'],
    });
  return own;
}
function merchantCaseState(id) {
  state.merchantCases ??= {};
  return (state.merchantCases[id] ??= { responses: [], stage: 'Open', returnStatus: null });
}
function merchantCaseGate() {
  return `<main class="wrap" id="main">${empty('Your merchant case workspace', 'Use the merchant preview account to review your store’s order issues.', 'Log in', 'login')}</main>`;
}
function merchantCases() {
  if (state.session?.role !== 'merchant') return merchantCaseGate();
  const rows = merchantCaseSources();
  return workspace(
    `<div class="page-top"><div><span class="eyebrow">Take care of what needs care</span><h1>Order issues & returns</h1><p class="subheading">Review affected items, respond clearly and track the next step.</p></div><a class="text-link" href="#merchant-report/orders/all">All orders →</a></div><div class="info-box">Design preview · Case activity stays in this browser. No buyer, support team or financial partner is contacted.</div><section class="card stack section-gap"><h2>Your store’s cases</h2><div class="report-ledger">${rows
      .map((o) => {
        const c = merchantCaseState(o.id);
        return `<a href="#merchant-case/${esc(o.id)}"><span>${esc(o.id)}<small>${esc(o.buyer)} · ${esc(product(o.product)?.name || 'Purchased product')}</small></span>${pill(c.returnProblem ? 'Return issue' : c.stage, 'orange')}<strong>${money(o.price * o.qty)}</strong></a>`;
      })
      .join(
        ''
      )}</div><p class="caption">Goods amounts cover the affected quantity only. Pending cases do not decide a refund or release proceeds.</p></section>`
  );
}
function merchantCase() {
  if (state.session?.role !== 'merchant') return merchantCaseGate();
  const o = merchantCaseSources().find((o) => o.id === route[1]);
  if (!o)
    return workspace(
      '<section class="card stack"><h1>Case not found for your store</h1><a class="btn secondary" href="#merchant-cases">Back to cases</a></section>'
    );
  const c = merchantCaseState(o.id),
    p = product(o.product);
  return workspace(
    `<div class="page-top"><div><a class="text-link" href="#merchant-cases">← Order issues & returns</a><h1>Review the item issue</h1><p class="subheading">${esc(o.id)} · ${esc(o.buyer)}</p></div>${pill(c.returnProblem ? 'Return issue · review needed' : c.stage, 'orange')}</div><div class="info-box warning">Affected goods amount: ${money(o.price * o.qty)} · Held in this sample. Your response, proposed outcome or return confirmation won’t automatically move funds.</div><div class="two-col section-gap"><div class="stack"><section class="card stack"><span class="eyebrow">Buyer’s report</span><h2>${esc(o.reason || 'Item issue')}</h2><div class="purchase-review-product">${p ? image(p) : ''}<div><h3>${esc(p?.name || 'Purchased item')}</h3><p>${o.qty} ${esc(p?.unit || 'unit')} affected</p></div></div><p>${esc(o.text || 'Sample buyer requests a review of the affected goods.')}</p><h3>Evidence</h3>${o.evidence.length ? `<ul>${o.evidence.map((n) => `<li>${esc(n)} <span class="caption">(sample filename)</span></li>`).join('')}</ul>` : '<p>No sample attachments.</p>'}<p class="caption">No actual documents or buyer contact details are exposed by this preview.</p></section><section class="card stack"><h2>Your response</h2><p>Acknowledge the issue and share relevant facts. Your proposal is subject to review; it does not close the case.</p>${c.responses.length ? `<div class="merchant-case-responses">${c.responses.map((r) => `<article><strong>Merchant response · ${date(r.at)}</strong><p>${esc(r.text)}</p><p class="caption">Proposed outcome: ${esc(r.outcome)}</p>${r.evidence.length ? `<p class="caption">Sample evidence: ${r.evidence.map(esc).join(', ')}</p>` : ''}</article>`).join('')}</div>` : ''}<form id="merchant-case-response" data-id="${o.id}" class="stack"><label class="field">Response<textarea name="response" minlength="10" maxlength="1000" required placeholder="Use sample details. Explain your understanding of the issue."></textarea></label><label class="field">Proposed next step<select name="outcome"><option>Request review of the evidence</option><option>Propose a return-required refund</option><option>Propose a refund without return</option></select></label><label class="checkout-ack"><input type="checkbox" name="sampleEvidence"><span>Attach placeholder merchant evidence (sample filenames only)</span></label><button class="btn">Save sample response</button></form></section>${c.decision ? merchantCaseReturn(o, c) : ''}</div><aside class="stack"><section class="card stack"><h3>Case activity</h3><ul class="timeline"><li class="done"><span class="dot">${icon('check')}</span><div><strong>Issue reported</strong><small>${o.opened ? date(o.opened) : 'Illustrative case'}</small></div></li><li class="${c.responses.length ? 'done' : 'current'}"><span class="dot"></span><div><strong>${c.responses.length ? 'Merchant responded' : 'Awaiting merchant response'}</strong><small>The buyer can request human support immediately.</small></div></li><li class="${c.decision ? 'current' : ''}"><span class="dot"></span><div><strong>${c.decision ? 'Sample decision: return required' : 'Resolution review'}</strong><small>Unresolved cases are intended to escalate after 48 hours. A merchant response does not decide disputed funds.</small></div></li></ul>${reportingOrders.some((r) => r.id === o.id) ? `<a class="text-link" href="#merchant-report/order/${o.id}">View order →</a>` : ''}<a class="text-link" href="#support">Help & support →</a></section><section class="card stack"><span class="demo-tag">Walkthrough controls</span><p>Simulate independent support and delivery events to inspect the intended states. These are not merchant decision permissions.</p>${!c.decision ? button('Simulate support return decision', 'merchant-case-decision', 'secondary small', o.id) : !c.returnStatus ? button('Simulate verified return delivery', 'merchant-case-delivery', 'secondary small', o.id) : '<p class="caption">Return-delivery event recorded in this walkthrough.</p>'}<p class="caption">No dispute, return, review-window or fund-hold API is connected.</p></section></aside></div>`
  );
}
function merchantCaseReturn(o, c) {
  return `<section class="card stack"><span class="eyebrow">Return-required resolution</span><h2>${c.returnProblem ? 'Return issue reported' : c.returnReceived ? 'Return receipt recorded' : c.returnStatus ? 'Check the returned goods' : 'Waiting for a verified return'}</h2><div class="info-box">The sample decision has a 48-hour review window. Accepted new evidence and return conditions can keep affected funds held.</div>${!c.returnStatus ? '<p>Return arrangements must be confirmed before the buyer sends goods. For damaged, defective, incorrect or materially misrepresented goods, the buyer does not pay return delivery.</p>' : `<p>Sample verified delivery: ${date(c.returnDelivered)}<br>Merchant response window: until ${date(c.returnDelivered + 259200000)}</p>${c.returnReceived ? '<p>Receipt is recorded. The review window, beneficiary and provider conditions still apply before a refund can proceed.</p>' : c.returnProblem ? '<div class="info-box warning">Automation is paused for human review. The affected funds remain held.</div>' : `<form id="merchant-return-receipt" data-id="${o.id}" class="stack"><label class="field">Return check<select name="result"><option value="received">Received the expected returned item and quantity</option><option value="problem">There is a problem with this return</option></select></label><label class="field">Notes (required for a problem)<textarea name="notes" maxlength="1000" placeholder="Use sample information only."></textarea></label><label class="checkout-ack"><input type="checkbox" required name="checked"><span>I checked the returned goods. This records receipt or an issue, not a refund payment.</span></label><p id="merchant-return-error" class="inline-error" role="alert"></p><button class="btn secondary">Record sample return check</button></form>`}`}</section>`;
}
document.addEventListener('submit', (e) => {
  const f = e.target;
  if (!['merchant-case-response', 'merchant-return-receipt'].includes(f.id)) return;
  e.preventDefault();
  if (state.session?.role !== 'merchant') return;
  const o = merchantCaseSources().find((o) => o.id === f.dataset.id);
  if (!o) return;
  const c = merchantCaseState(o.id),
    d = new FormData(f);
  if (f.id === 'merchant-case-response') {
    const text = String(d.get('response')).trim(),
      outcome = String(d.get('outcome'));
    if (text.length < 10 || text.length > 1000)
      return toast('Add a sample response of 10–1,000 characters.');
    c.responses.push({
      text,
      outcome,
      at: Date.now(),
      evidence: d.has('sampleEvidence') ? ['sample-merchant-packing.jpg'] : [],
    });
    if (!c.decision) c.stage = 'Awaiting review';
  } else {
    if (!c.returnStatus || c.returnReceived || c.returnProblem || !d.has('checked')) return;
    const notes = String(d.get('notes')).trim();
    if (d.get('result') === 'problem') {
      if (!notes) {
        document.querySelector('#merchant-return-error').textContent =
          'Describe the return issue before submitting.';
        return;
      }
      c.returnProblem = notes;
      c.stage = 'Return issue';
    } else if (d.get('result') === 'received') {
      c.returnReceived = true;
      c.stage = 'Return received';
    } else return;
  }
  persist();
  render();
  toast('Sample case activity saved. Funds remain held.');
});
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-action]');
  if (
    !b ||
    !['merchant-case-decision', 'merchant-case-delivery'].includes(b.dataset.action) ||
    state.session?.role !== 'merchant'
  )
    return;
  const o = merchantCaseSources().find((o) => o.id === b.dataset.id);
  if (!o) return;
  const c = merchantCaseState(o.id);
  if (b.dataset.action === 'merchant-case-decision' && !c.decision) {
    c.decision = 'Return-required refund';
    c.stage = 'Return required';
    c.decisionAt = Date.now();
  } else if (b.dataset.action === 'merchant-case-delivery' && c.decision && !c.returnStatus) {
    c.returnStatus = 'Delivered';
    c.returnDelivered = Date.now();
    c.stage = 'Return delivered';
  }
  persist();
  render();
});
