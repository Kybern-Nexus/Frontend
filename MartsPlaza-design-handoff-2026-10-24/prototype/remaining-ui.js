/* Proposed exception and support UX. Browser-local simulations only. */
function payoutAccounting() {
  const rows = state.payoutRequests || [],
    sum = rows.reduce((n, r) => n + r.amount, 0),
    legacy = Math.max(0, (state.reportingPayout || 0) - sum),
    active = rows.filter((r) => !r.reconciled);
  return {
    committed: 24000 + legacy + active.reduce((n, r) => n + r.amount, 0),
    processing:
      24000 +
      legacy +
      active.filter((r) => r.status !== 'Completed').reduce((n, r) => n + r.amount, 0),
  };
}
function merchantPayouts() {
  const id = route[1];
  if (!id) return legacyMerchantPayouts();
  const r = payoutHistory().find((r) => r.id === id);
  if (!r) return legacyMerchantPayouts();
  const status = r.status || 'Processing',
    exception = ['Failed', 'Returned'].includes(status),
    canAct = state.session?.role === 'merchant';
  return workspace(
    `<div class="page-top"><div><a class="text-link" href="#merchant-payouts">← Payout history</a><h1>${status === 'Delayed' ? 'Your payout needs a status update' : exception ? 'Let’s check this payout' : status === 'Completed' ? 'Sample payout completed' : 'Sample payout processing'}</h1><p class="subheading">${esc(r.id)}</p></div>${pill(status, status === 'Completed' ? 'green' : 'orange')}</div><div class="two-col"><section class="card stack"><span class="eyebrow">Requested amount</span><strong class="product-price">${money(r.amount)}</strong><p>${date(r.created)} · Sample Bank · ending 0000</p><div class="info-box ${exception ? 'warning' : ''}">${r.reconciled ? 'A confirmed sample ledger reversal restored this amount to available proceeds. The original request remains in history.' : exception ? 'The provider outcome needs reconciliation. This amount has not been restored to available proceeds. Do not submit a duplicate payout.' : status === 'Delayed' ? 'The outcome is still being checked. Do not retry or change this request while it is unresolved.' : status === 'Completed' ? 'Completion is simulated. The amount stays deducted from available proceeds and is no longer counted as processing.' : 'The amount is reserved from available proceeds until its outcome is confirmed.'}</div>${r.reason ? `<p>Sample provider reason: ${esc(r.reason)}</p>` : ''}<h2>What happens next</h2><p>${r.reconciled ? 'Review your verified bank account before making a new request. A new payout receives a new reference.' : exception ? 'Confirm the provider outcome and ledger reversal before retrying. Changing bank details does not redirect this request.' : status === 'Delayed' ? 'Keep the reference and request a status check. A delay alone does not establish failure or return of funds.' : status === 'Completed' ? 'Keep the reference for your records. A later bank return would require separate reconciliation.' : 'Wait for a confirmed outcome. No arrival time or provider fee is promised here.'}</p><a class="text-link" href="#merchant-verification/bank">Review payout bank account →</a><a class="btn secondary" href="#support-requests/new/payout/${r.id}">Request sample payout help</a>${r.reconciled ? '<a class="btn" href="#merchant-payouts">Start a new sample request →</a>' : ''}</section><aside class="card stack"><span class="demo-tag">Provider-event walkthrough</span><p>No transfer or bank service is connected. Controls below simulate provider events, not merchant payout decisions.</p>${canAct ? `${['Processing', 'Delayed'].includes(status) ? button('Simulate delayed result', 'payout-event', 'secondary small', 'Delayed') + button('Simulate failed result', 'payout-event', 'secondary small', 'Failed') + button('Simulate completion', 'payout-event', 'secondary small', 'Completed') : ''}${status === 'Completed' ? button('Simulate bank return', 'payout-event', 'secondary small', 'Returned') : ''}${exception && !r.reconciled ? button('Simulate confirmed ledger reversal', 'payout-reconcile', 'secondary small') : ''}` : '<p class="caption">Use the merchant preview account to explore provider events.</p>'}<a class="text-link" href="#merchant-report/money/all">View proceeds →</a></aside></div>`
  );
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-action]');
  if (!b || state.session?.role !== 'merchant') return;
  const r = (state.payoutRequests || []).find((r) => r.id === route[1]),
    a = b.dataset.action;
  if (!r) return;
  if (a === 'payout-event') {
    const previous = r.status || 'Processing',
      next = b.dataset.id,
      allowed = ['Processing', 'Delayed'].includes(previous)
        ? ['Delayed', 'Failed', 'Completed']
        : previous === 'Completed'
          ? ['Returned']
          : [];
    if (!allowed.includes(next)) return;
    r.status = next;
    r.reason =
      next === 'Failed'
        ? 'Sample provider could not complete the instruction'
        : next === 'Returned'
          ? 'Sample destination bank returned the transfer'
          : null;
    r.updated = Date.now();
  } else if (a === 'payout-reconcile') {
    if (!['Failed', 'Returned'].includes(r.status) || r.reconciled) return;
    r.reconciled = Date.now();
  } else return;
  persist();
  render();
});
function verificationBank(v) {
  if (v.bankUnavailable)
    return `<section class="card stack payment-status"><span class="eyebrow">Bank lookup unavailable</span><h2>We can’t check this account right now.</h2><p>The sample bank service is temporarily unavailable. No beneficiary was submitted or approved.</p><button class="btn" data-action="bank-lookup-retry">Retry sample lookup</button><a class="text-link" href="#support-requests/new/bank">Request sample help →</a><p class="caption">No real account details or provider calls.</p></section>`;
  return (
    legacyVerificationBank(v) +
    `<section class="card stack section-gap"><span class="demo-tag">Bank exception preview</span><div class="flex">${button('Simulate lookup unavailable', 'bank-lookup-unavailable', 'secondary small')}${button('Simulate name mismatch', 'bank-name-mismatch', 'secondary small')}</div></section>`
  );
}
function verificationKyc(v) {
  if (v.kyc === 'rejected')
    return `<div class="two-col"><section class="card stack"><span class="eyebrow">Identity review result</span><h2>Your sample verification wasn’t approved.</h2><div class="info-box warning">Sample reason: the submitted evidence could not establish the merchant’s identity. This is a walkthrough result, not an actual verification decision.</div><p>Review the reason before starting another submission. If you think it is incorrect, request a review. New payout requests remain paused.</p><a class="btn secondary" href="#support-requests/new/verification">Request a sample review</a><button class="text-link" data-action="kyc-start-new">Start a corrected sample submission →</button></section><aside class="card stack"><h3>Your earlier submission stays in history.</h3><p>Resubmission does not overwrite an earlier decision. Provider requirements, appeal eligibility and response times need confirmation.</p></aside></div>`;
  return (
    legacyVerificationKyc(v) +
    (['pending', 'approved'].includes(v.kyc)
      ? `<section class="card stack section-gap"><span class="demo-tag">Review exception preview</span><p>Independent provider outcome simulation. No real identity decision is made.</p>${button('Simulate verification not approved', 'kyc-reject-preview', 'secondary small')}</section>`
      : '')
  );
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-action]');
  if (!b || state.session?.role !== 'merchant') return;
  const a = b.dataset.action;
  if (
    ![
      'bank-lookup-unavailable',
      'bank-lookup-retry',
      'bank-name-mismatch',
      'kyc-reject-preview',
      'kyc-start-new',
    ].includes(a)
  )
    return;
  const v = verificationState();
  v.history ??= [];
  if (a === 'bank-lookup-unavailable') v.bankUnavailable = true;
  if (a === 'bank-lookup-retry') v.bankUnavailable = false;
  if (a === 'bank-name-mismatch') {
    v.history.push({ kind: 'bank', previous: v.bank, at: Date.now() });
    v.bank = 'correction';
  }
  if (a === 'kyc-reject-preview') {
    if (!['pending', 'approved'].includes(v.kyc)) return;
    v.history.push({ kind: 'kyc', previous: v.kyc, at: Date.now() });
    v.kyc = 'rejected';
  }
  if (a === 'kyc-start-new') {
    if (v.kyc !== 'rejected') return;
    v.history.push({ kind: 'kyc', previous: v.kyc, at: Date.now() });
    v.kyc = 'draft';
    v.step = 1;
    v.documents = [];
  }
  verificationSync();
  render();
});
function supportOwner() {
  return state.session?.email || 'preview-' + state.session?.role;
}
function ownSupportRequests() {
  return (state.supportRequests || []).filter((r) => r.owner === supportOwner());
}
function supportShell(content) {
  return state.session?.role === 'merchant'
    ? workspace(content)
    : `<main class="wrap" id="main">${content}</main>`;
}
function supportRequests() {
  const id = route[1],
    rows = ownSupportRequests();
  if (id === 'new') {
    const categories = [
        'Account access',
        'Order or item',
        'Bank account',
        'Identity verification',
        'Payout status',
        'Something else',
      ],
      topic =
        { bank: 'Bank account', verification: 'Identity verification', payout: 'Payout status' }[
          route[2]
        ] || 'Something else';
    return supportShell(
      `<div class="page-top"><div><a class="text-link" href="#support">← Help centre</a><h1>Tell us what you need help with.</h1><p class="subheading">Keep the details together, with a reference you can return to.</p></div></div><div class="two-col"><section class="card stack"><form id="support-request-form" class="stack"><label class="field">Topic<select name="topic">${categories.map((c) => `<option ${c === topic ? 'selected' : ''}>${c}</option>`).join('')}</select></label><label class="field">Order, payout or case reference (optional)<input name="reference" maxlength="100" value="${esc(route[3] || '')}" placeholder="Use a sample reference"></label><label class="field">Subject<input name="subject" required minlength="5" maxlength="150" placeholder="A short summary"></label><label class="field">What happened?<textarea name="message" required minlength="10" maxlength="2000" placeholder="Use sample information only. Explain what happened and what help you need."></textarea></label><label class="checkout-ack"><input name="evidence" type="checkbox"><span>Attach a placeholder evidence filename (no upload)</span></label><label class="checkout-ack"><input name="ack" type="checkbox" required><span>I understand this sample request stays in my browser. No team will receive it.</span></label><button class="btn">Save sample request</button></form></section><aside class="card stack"><h3>Keep private details private.</h3><p>Do not share passwords, handover codes, bank numbers or identity documents in a support message.</p><p>For item problems, start from the affected order so the item and quantity are clear.</p><a class="text-link" href="#orders">Open your orders →</a><a class="text-link" href="#support-requests">Your sample requests →</a></aside></div>`
    );
  }
  if (id) {
    const r = rows.find((r) => r.id === id);
    if (!r) return supportShell(systemStateCard('missing'));
    return supportShell(
      `<div class="page-top"><div><a class="text-link" href="#support-requests">← Your requests</a><h1>${esc(r.subject)}</h1><p class="subheading">${esc(r.id)} · ${esc(r.topic)}</p></div>${pill(r.closed ? 'Resolved in preview' : r.replies.some((x) => x.author === 'Support') ? 'Sample response available' : 'Saved locally', 'orange')}</div><div class="two-col"><section class="card stack"><div class="info-box">Local walkthrough only. No support agent receives these messages.</div>${r.reference ? `<p>Related reference: ${esc(r.reference)}</p>` : ''}<article class="support-message"><strong>You · ${date(r.created)}</strong><p>${esc(r.message)}</p>${r.evidence ? '<p class="caption">sample-evidence.jpg · placeholder only</p>' : ''}</article>${r.replies.map((x) => `<article class="support-message"><strong>${esc(x.author)} · ${date(x.at)}</strong><p>${esc(x.message)}</p></article>`).join('')}${!r.closed ? `<form id="support-reply-form" data-id="${r.id}" class="stack"><label class="field">Add sample details<textarea name="message" required minlength="10" maxlength="2000" placeholder="Sample information only."></textarea></label><button class="btn secondary">Save sample reply</button></form>` : '<p>This request is marked resolved only in this walkthrough. You can reopen it to add sample details.</p>'}</section><aside class="card stack"><span class="demo-tag">Support walkthrough controls</span><p>Simulate a staff reply or a resolution. No real staff action occurs.</p>${!r.closed ? button('Simulate staff response', 'support-demo-reply', 'secondary small', r.id) + button('Simulate resolution', 'support-demo-close', 'secondary small', r.id) : button('Reopen sample request', 'support-demo-open', 'secondary small', r.id)}<p class="caption">No staffing availability or response time is promised.</p></aside></div>`
    );
  }
  return supportShell(
    `<div class="page-top"><div><a class="text-link" href="#support">← Help centre</a><h1>Your support requests</h1><p class="subheading">Sample requests saved in this browser.</p></div><a class="btn" href="#support-requests/new">New sample request →</a></div>${
      rows.length
        ? `<section class="card report-ledger">${rows
            .slice()
            .reverse()
            .map(
              (r) =>
                `<a href="#support-requests/${r.id}"><span>${esc(r.subject)}<small>${esc(r.id)} · ${esc(r.topic)}</small></span>${pill(r.closed ? 'Resolved in preview' : 'Saved locally')}</a>`
            )
            .join('')}</section>`
        : '<section class="card stack"><h2>No sample requests yet.</h2><p>Start with a help topic or create a sample request.</p><a class="btn secondary" href="#support-requests/new">Create a sample request</a></section>'
    }`
  );
}
document.addEventListener('submit', (e) => {
  const f = e.target;
  if (!['support-request-form', 'support-reply-form'].includes(f.id) || !state.session) return;
  e.preventDefault();
  const d = new FormData(f),
    message = String(d.get('message')).trim();
  if (message.length < 10 || message.length > 2000) return;
  if (f.id === 'support-request-form') {
    const subject = String(d.get('subject')).trim();
    if (subject.length < 5 || subject.length > 150 || !d.has('ack')) return;
    state.supportRequests ??= [];
    const r = {
      id: 'DEMO-SUPPORT-' + Date.now() + '-' + state.supportRequests.length,
      owner: supportOwner(),
      topic: String(d.get('topic')),
      reference: String(d.get('reference')).trim(),
      subject,
      message,
      evidence: d.has('evidence'),
      created: Date.now(),
      replies: [],
    };
    state.supportRequests.push(r);
    persist();
    go('support-requests/' + r.id);
  } else {
    const r = ownSupportRequests().find((r) => r.id === route[1]);
    if (!r || r.closed) return;
    r.replies.push({ author: 'You', message, at: Date.now() });
    persist();
    render();
  }
});
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-action]');
  if (!b || !state.session) return;
  const r = ownSupportRequests().find((r) => r.id === b.dataset.id);
  if (!r) return;
  if (b.dataset.action === 'support-demo-reply' && !r.closed)
    r.replies.push({
      author: 'Support',
      message:
        'Sample response: we have reviewed the information in this walkthrough. Please share the relevant sample reference if more detail is needed.',
      at: Date.now(),
    });
  else if (b.dataset.action === 'support-demo-close') r.closed = true;
  else if (b.dataset.action === 'support-demo-open') r.closed = false;
  else return;
  persist();
  render();
});
const systemStateCopy = {
  offline: [
    'You appear to be offline.',
    'Your current view can’t confirm the latest information. Reconnect before submitting a payment or changing an order.',
  ],
  expired: [
    'Your session has expired.',
    'Sign in again to continue. Don’t resubmit a payment until you’ve checked its existing status.',
  ],
  denied: [
    'This space isn’t available to this account.',
    'Check which account you’re signed in with, or return to a page you can access.',
  ],
  missing: [
    'We couldn’t find that page.',
    'It may have moved, been removed or be unavailable. Return to the marketplace or your orders.',
  ],
  error: [
    'Something went wrong.',
    'The result of your last action may be uncertain. Check its status before trying a payment or payout again.',
  ],
};
function systemStateCard(kind) {
  if (kind === 'loading')
    return `<section class="card stack shared-state-card" role="status" aria-live="polite" aria-busy="true"><span class="eyebrow">Loading</span><h1>Getting things ready…</h1><div class="state-skeleton" aria-hidden="true"></div><div class="state-skeleton short" aria-hidden="true"></div><p>Waiting for the latest information. Nothing has been submitted by this preview.</p></section>`;
  const [title, body] = systemStateCopy[kind] || systemStateCopy.missing;
  return `<section class="card stack shared-state-card"><span class="task-icon">${icon(kind === 'denied' ? 'shield' : kind === 'missing' ? 'search' : 'info')}</span><h1>${title}</h1><p>${body}</p><div class="flex">${kind === 'expired' ? '<a class="btn" href="#login">Sign in again</a>' : kind === 'offline' || kind === 'error' ? '<a class="btn" href="#support">Get help</a>' : '<a class="btn" href="#explore">Back to discovering</a>'}<a class="btn secondary" href="#orders">Your orders</a></div><p class="caption">Avoid sharing private information or starting duplicate financial requests.</p></section>`;
}
function sharedSystemStates() {
  const kind = ['loading', 'offline', 'expired', 'denied', 'missing', 'error'].includes(route[1])
    ? route[1]
    : 'loading';
  return supportShell(
    `<div class="page-top"><div><span class="eyebrow">Shared design patterns</span><h1>When things need a moment</h1><p class="subheading">Reusable states across buyer and merchant screens.</p></div><a class="text-link" href="#system">Design system →</a></div><nav class="buyer-order-tabs" aria-label="Preview system state">${['loading', 'offline', 'expired', 'denied', 'missing', 'error'].map((s) => `<a class="chip ${s === kind ? 'active' : ''}" href="#system-states/${s}">${s[0].toUpperCase() + s.slice(1)}</a>`).join('')}</nav><div class="section-gap">${systemStateCard(kind)}</div><p class="caption section-gap">Pattern preview only. This page does not disconnect your network, expire your session or change permissions. Production recovery must use server state and preserve safe navigation.</p>`
  );
}
