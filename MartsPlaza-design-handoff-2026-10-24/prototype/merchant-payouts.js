let payoutDraft = null;
function payoutHistory() {
  state.payoutRequests ??= [];
  return state.payoutRequests;
}
function legacyMerchantPayouts() {
  const b = reportingBalances(),
    rows = payoutHistory(),
    id = route[1],
    selected = rows.find((r) => r.id === id);
  if (id && !selected)
    return workspace(
      '<section class="card stack"><h1>Sample payout not found</h1><a class="btn secondary" href="#merchant-payouts">Back to payout history</a></section>'
    );
  if (selected)
    return workspace(
      `<div class="page-top"><div><a class="text-link" href="#merchant-payouts">← Payout history</a><h1>Sample payout requested</h1><p class="subheading">${esc(selected.id)}</p></div>${pill('Processing', 'orange')}</div><div class="two-col"><section class="card stack"><span class="eyebrow">Requested amount</span><strong class="product-price">${money(selected.amount)}</strong><p>${date(selected.created)}</p><div class="info-box">This amount is excluded from available sample proceeds. A processing status does not mean the bank has received funds.</div><h3>Sample beneficiary</h3><p>Tomi Ade · Sample Bank · ending 0000</p><ul class="timeline"><li class="done"><span class="dot">${icon('check')}</span><div><strong>Sample request recorded</strong><small>A reference has been saved in this browser.</small></div></li><li class="current"><span class="dot"></span><div><strong>Processing preview</strong><small>No transfer instruction was sent. Real status and completion require provider reconciliation.</small></div></li><li><span class="dot"></span><div><strong>Bank outcome</strong><small>Not confirmed in this preview.</small></div></li></ul></section><aside class="card stack"><h3>Keep the reference</h3><p>Use ${esc(selected.id)} when discussing this sample request.</p><p class="caption">Fees, provider limits and arrival times are not established. The amount is a requested amount, not a promised net bank credit.</p><a class="text-link" href="#merchant-report/money/all">View proceeds breakdown →</a></aside></div>`
    );
  return workspace(
    `<div class="page-top"><div><span class="eyebrow">From proceeds to payout</span><h1>Your payouts</h1><p class="subheading">Review a request. Keep track of what happens next.</p></div><a href="#merchant-report/money/all" class="text-link">Proceeds breakdown ${icon('arrow')}</a></div>${reportingNotice()}<div class="two-col"><section class="card stack"><h2>Request a sample payout</h2><span class="caption">Available to request</span><strong class="product-price">${money(b.available)}</strong><p>Only released, undisputed proceeds are available. ${money(b.processing)} is already processing in this reporting example.</p>${!state.verified ? `<div class="info-box warning">Sample identity and beneficiary verification are pending.</div>${button('Review verification preview', 'verification', 'secondary')}` : `<div class="info-box green">Sample beneficiary verified · Tomi Ade · Sample Bank · ending 0000</div><a class="text-link" href="#merchant-verification">Manage bank account & KYC →</a>`}<form id="payout-request-form" class="stack"><label class="field">Amount (₦)<input type="number" name="amount" min="0.01" step="0.01" max="${Math.max(0, b.available)}" required placeholder="0.00"></label><p class="caption">No real bank details are collected. Rates, fees and processing timelines remain open.</p><button class="btn" ${!state.verified || state.session?.role !== 'merchant' || b.available <= 0 ? 'disabled' : ''}>Review sample payout</button></form>${state.session?.role !== 'merchant' ? '<p class="caption">Use the merchant preview account to try a request.</p>' : ''}</section><aside class="card stack"><h3>Payment, release, payout.</h3><p>A buyer’s payment becomes available proceeds only after the applicable release conditions. A bank payout is a separate step.</p><p class="caption">Design preview: no withdrawal or verification API is connected.</p></aside></div><section class="card stack section-gap"><h2>Payout history</h2>${
      rows.length
        ? `<div class="report-ledger">${rows
            .slice()
            .reverse()
            .map(
              (r) =>
                `<a href="#merchant-payouts/${r.id}"><span>${esc(r.id)}<small>${date(r.created)}</small></span>${pill(r.status || 'Processing', 'orange')}<strong>${money(r.amount)}</strong></a>`
            )
            .join('')}</div>`
        : '<p>No itemised requests yet. New sample requests will appear here.</p>'
    }<p class="caption">The preloaded ${money(24000)} processing balance and any earlier aggregate preview requests have no itemised provider records. This history lists requests created in this flow only.</p></section>`
  );
}
document.addEventListener('submit', (e) => {
  if (e.target.id !== 'payout-request-form') return;
  e.preventDefault();
  const raw = String(new FormData(e.target).get('amount')),
    amount = Number(raw),
    b = reportingBalances();
  if (
    !state.verified ||
    state.session?.role !== 'merchant' ||
    !/^\d+(\.\d{1,2})?$/.test(raw) ||
    !Number.isFinite(amount) ||
    amount <= 0 ||
    amount > b.available
  )
    return toast('Choose an amount within available proceeds, using at most two decimal places.');
  payoutDraft = { amount, id: 'DEMO-PAYOUT-' + Date.now(), created: Date.now() };
  modal(
    'Review your sample payout',
    `<div class="stack"><strong class="product-price">${money(amount)}</strong><p>To Tomi Ade · Sample Bank · ending 0000</p><div class="info-box">No transfer will be sent. Confirming allocates this sample amount to processing and removes it from available proceeds.</div><p class="caption">Provider fees and arrival times are not established.</p></div>`,
    button('Back', 'close', 'secondary') +
      button('Confirm sample request', 'confirm-payout-preview')
  );
});
document.addEventListener('click', (e) => {
  if (!e.target.closest('[data-action="confirm-payout-preview"]')) return;
  const d = payoutDraft;
  if (
    !d ||
    !state.verified ||
    state.session?.role !== 'merchant' ||
    d.amount > reportingBalances().available
  )
    return toast('Your available proceeds changed. Review the request again.');
  if (payoutHistory().some((r) => r.id === d.id)) return;
  payoutDraft = null;
  state.payoutRequests.push(d);
  state.reportingPayout = Math.round(((state.reportingPayout || 0) + d.amount) * 100) / 100;
  persist();
  closeModal();
  go('merchant-payouts/' + d.id);
});
