/* Proposed bank/KYC journey. Fixed sample data; no document or identity service. */
function verificationState() {
  if (!state.merchantVerification) {
    state.merchantVerification = {
      bank: 'not-started',
      kyc: 'not-started',
      step: 1,
      kind: 'individual',
      documents: [],
    };
    state.verified = false;
  }
  return state.merchantVerification;
}
function verificationSync() {
  const v = verificationState();
  state.verified = v.bank === 'verified' && v.kyc === 'approved';
  persist();
}
function verificationLabel(s) {
  return (
    {
      'not-started': 'Not started',
      resolved: 'Name resolved',
      pending: 'Under review',
      verified: 'Verified',
      approved: 'Approved',
      correction: 'Changes needed',
      draft: 'In progress',
      rejected: 'Not approved',
    }[s] || s
  );
}
function merchantVerification() {
  if (state.session?.role !== 'merchant')
    return `<main class="wrap" id="main">${empty('Your merchant verification workspace', 'Sign in with the merchant preview account to explore bank setup and identity verification.', 'Log in', 'login')}</main>`;
  const v = verificationState(),
    tab = route[1] || 'overview';
  return workspace(
    `<div class="page-top"><div><span class="eyebrow">A little trust goes a long way</span><h1>Bank account & verification</h1><p class="subheading">Set up where payouts go. Verify who’s behind your store.</p></div><a class="text-link" href="#merchant-payouts">Back to payouts ${icon('arrow')}</a></div><div class="verification-demo">${icon('shield')} Design preview · All details and documents below are samples. No bank lookup, identity check or upload takes place.</div><nav class="buyer-order-tabs section-gap" aria-label="Verification sections"><a class="chip ${tab === 'overview' ? 'active' : ''}" href="#merchant-verification">Overview</a><a class="chip ${tab === 'bank' ? 'active' : ''}" href="#merchant-verification/bank">Payout bank account</a><a class="chip ${tab === 'kyc' ? 'active' : ''}" href="#merchant-verification/kyc">Identity & business</a></nav><div class="section-gap">${tab === 'bank' ? verificationBank(v) : tab === 'kyc' ? verificationKyc(v) : verificationOverview(v)}</div>`
  );
}
function verificationOverview(v) {
  return `<div class="two-col"><div class="stack"><section class="card stack"><span class="eyebrow">Payout readiness</span><h2>${state.verified ? 'You’re ready for sample payouts.' : 'Let’s get your store payout-ready.'}</h2><p>Bank verification and identity review are separate checks. Both must be complete before requesting a payout in this design.</p><div class="verification-task"><span class="task-icon">${icon('bag')}</span><div class="grow"><h3>Payout bank account</h3><p>${v.bank === 'verified' ? 'Tomi Ade · Sample Bank · ending 0000' : 'Resolve the account name and confirm your sample beneficiary.'}</p>${pill(verificationLabel(v.bank), v.bank === 'verified' ? 'green' : 'orange')}</div><a class="btn secondary small" href="#merchant-verification/bank">${v.bank === 'verified' ? 'Manage' : 'Continue'}</a></div><div class="verification-task"><span class="task-icon">${icon('user')}</span><div class="grow"><h3>Identity & business</h3><p>${v.kyc === 'approved' ? 'Your sample identity review is complete.' : 'Choose your seller type, review details and submit sample documents.'}</p>${pill(verificationLabel(v.kyc), v.kyc === 'approved' ? 'green' : 'orange')}</div><a class="btn secondary small" href="#merchant-verification/kyc">${v.kyc === 'approved' ? 'View' : 'Continue'}</a></div>${state.verified ? '<a class="btn" href="#merchant-payouts">Continue to payouts →</a>' : ''}</section></div><aside class="card stack"><h3>Your store can keep taking shape.</h3><p>Store setup and product preparation can continue while verification is pending. Eligibility to accept payments before verification depends on the financial partner.</p><p class="caption">Document requirements, provider coverage, retention and review timelines need product and compliance confirmation before implementation.</p><a class="text-link" href="#inventory">View your products →</a></aside></div>`;
}
function legacyVerificationBank(v) {
  const verified = v.bank === 'verified',
    pending = v.bank === 'pending',
    resolved = ['resolved', 'verified', 'pending'].includes(v.bank);
  return `<div class="two-col"><section class="card stack"><span class="eyebrow">Payout destination</span><div class="between"><h2>${verified ? 'Your payout account' : 'Add your bank account'}</h2>${pill(verificationLabel(v.bank), verified ? 'green' : 'orange')}</div>${v.bank === 'correction' ? '<div class="info-box warning">Sample account-name mismatch. Review your beneficiary before trying again.</div>' : ''}${verified ? `<div class="resolved-beneficiary"><span class="avatar">TA</span><div><small>VERIFIED SAMPLE BENEFICIARY</small><strong>Tomi Ade</strong><span>Sample Bank · ending 0000</span></div>${icon('check')}</div><p>New payout requests use this beneficiary. Changing it won’t redirect a payout already processing.</p>${button('Change payout account', 'verification-bank-change', 'secondary')}` : pending ? `<div class="info-box">Your sample beneficiary is under review. Please wait for a result before requesting a payout.</div><p>Tomi Ade · Sample Bank · ending 0000</p>${verificationPreviewControls('bank')}` : `<form id="verification-bank-form" class="stack"><label class="field">Bank<select name="bank"><option>Sample Bank · preview only</option></select></label><label class="field">Account number<input name="account" value="0000000000" readonly inputmode="numeric"><small>Fixed demonstration account. Do not enter a real account number.</small></label>${resolved ? `<div class="resolved-beneficiary"><span class="avatar">TA</span><div><small>RESOLVED SAMPLE NAME</small><strong>Tomi Ade</strong><span>Sample Bank · ending 0000</span></div>${icon('check')}</div><label class="checkout-ack"><input name="owner" type="checkbox" required><span>This sample account belongs to the merchant or their registered business.</span></label><label class="checkout-ack"><input name="confirmed" type="checkbox" required><span>I checked the resolved name and confirm this sample payout account.</span></label><button class="btn">Submit sample beneficiary</button>` : button('Resolve sample account name', 'verification-bank-resolve')}</form>`}</section><aside class="card stack"><h3>Check the name before confirming.</h3><p>Account-name resolution and beneficiary approval are separate steps. A mismatch needs correction, not a guess.</p><p>Bank-account changes should require a fresh sign-in and a new verification check.</p><p class="caption">Provider support for personal and business accounts, matching rules and processing times is not confirmed.</p></aside></div>`;
}
function verificationPreviewControls(kind) {
  return `<section class="verification-controls"><span class="demo-tag">Walkthrough controls</span><p>Choose an illustrative review result. No provider is contacted.</p><div class="flex">${button('Simulate approval', 'verification-approve', 'secondary small', kind)}${button('Simulate changes needed', 'verification-correction', 'secondary small', kind)}</div></section>`;
}
function legacyVerificationKyc(v) {
  if (['pending', 'approved'].includes(v.kyc))
    return `<div class="two-col"><section class="card stack"><span class="eyebrow">Identity & business</span><h2>${v.kyc === 'approved' ? 'Your sample review is complete.' : 'Your sample details are under review.'}</h2>${pill(verificationLabel(v.kyc), v.kyc === 'approved' ? 'green' : 'orange')}<p>${v.kind === 'business' ? 'Everyday Living Limited · Registered business' : 'Tomi Ade · Individual seller'}</p><p>Reference: KYC-DEMO-001</p><div class="info-box">${v.kyc === 'approved' ? 'Identity approval does not automatically approve your bank account. Check both statuses on the overview.' : 'You can return to this screen to check progress. No review time is promised in this preview.'}</div><h3>Sample documents</h3><ul>${v.documents.map((n) => `<li>${esc(n)}</li>`).join('')}</ul>${v.kyc === 'pending' ? verificationPreviewControls('kyc') : '<a class="btn" href="#merchant-verification">View payout readiness →</a>'}</section><aside class="card stack"><h3>Keep identity details private.</h3><p>Identity documents belong in a secure verification flow, never in a store conversation.</p><p class="caption">These are filenames for sample documents only. No actual files were selected or uploaded.</p></aside></div>`;
  const step = v.step || 1;
  return `<div class="two-col"><section class="card stack"><div class="between"><span class="eyebrow">Identity & business</span><span class="caption">Step ${step} of 3</span></div><div class="buyer-order-tabs" aria-label="KYC progress">${['Details', 'Documents', 'Review'].map((t, i) => `<span class="chip ${step === i + 1 ? 'active' : ''}">${i + 1}. ${t}</span>`).join('')}</div>${v.kyc === 'correction' ? '<div class="info-box warning"><div><strong>Changes needed</strong><p>Sample reason: the identity document was unclear. Replace the sample attachment and review your submission again.</p></div></div>' : ''}${step === 1 ? `<form id="verification-identity-form" class="stack"><h2>Who’s behind your store?</h2><label class="field">Seller type<select name="kind"><option value="individual" ${v.kind === 'individual' ? 'selected' : ''}>Individual seller</option><option value="business" ${v.kind === 'business' ? 'selected' : ''}>Registered business</option></select></label><p class="caption">Choose a type to preview the proposed requirements. All personal details are fixed samples.</p><div class="form-grid"><label class="field">Legal first name<input value="Tomi" readonly></label><label class="field">Legal last name<input value="Ade" readonly></label></div><label class="field">Date of birth<input type="date" value="1995-05-15" readonly></label><label class="field">Country of residence<input value="Nigeria" readonly></label><label class="field">Residential address<input value="12 Sample Street, Lagos" readonly></label><button class="btn">Continue to sample documents →</button></form>` : step === 2 ? `<section class="stack"><h2>${v.kind === 'business' ? 'Business and representative documents' : 'Your identity documents'}</h2>${v.kind === 'business' ? '<label class="field">Registered business name<input value="Everyday Living Limited" readonly></label><label class="field">Registration number<input value="DEMO-RC-000000" readonly></label><p>Proposed documents: registration evidence, authorised representative identity and address evidence. Ownership requirements need provider confirmation.</p>' : '<p>Proposed documents: accepted government-issued identity and address evidence. Final accepted document types depend on the verification provider.</p>'}<div class="verification-document"><span class="task-icon">${icon('shield')}</span><h3>Sample document set</h3><p>${v.documents.length ? v.documents.map(esc).join('<br>') : 'No sample documents attached yet.'}</p><button class="btn secondary" data-action="verification-attach">${v.documents.length ? 'Replace sample documents' : 'Attach sample documents'}</button><small class="caption">This control attaches placeholder names only. No camera, upload or identity-number collection.</small></div><div class="flex">${button('Back', 'verification-kyc-back', 'secondary')}<button class="btn" data-action="verification-kyc-review" ${v.documents.length ? '' : 'disabled'}>Review details →</button></div></section>` : `<form id="verification-submit-form" class="stack"><h2>A final check before review.</h2><dl class="verification-review"><div><dt>Seller type</dt><dd>${v.kind === 'business' ? 'Registered business' : 'Individual'}</dd></div><div><dt>Representative</dt><dd>Tomi Ade</dd></div>${v.kind === 'business' ? '<div><dt>Business</dt><dd>Everyday Living Limited</dd></div>' : ''}<div><dt>Documents</dt><dd>${v.documents.map(esc).join('<br>')}</dd></div></dl><label class="checkout-ack"><input type="checkbox" required name="accurate"><span>I confirm that the sample details are accurate for this walkthrough.</span></label><label class="checkout-ack"><input type="checkbox" required name="consent"><span>I understand the intended verification purpose and consent step. No information will be submitted in this preview.</span></label><p class="caption">Production must identify the verification provider, data use, retention period and privacy notice before collecting consent.</p><div class="flex">${button('Back', 'verification-kyc-back', 'secondary')}<button class="btn">Submit sample for review</button></div></form>`}</section><aside class="card stack"><h3>Clear details. Fewer surprises.</h3><p>Use the legal identity associated with your business or personal merchant account. Store branding can be different from your legal name.</p><p>Bank details, identity review and store information are related, but have separate verification statuses.</p><p class="caption">Sample-only design ahead of backend implementation. No BVN, NIN, selfie or live document is collected.</p></aside></div>`;
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-action]');
  if (!b || !b.dataset.action.startsWith('verification-') || state.session?.role !== 'merchant')
    return;
  const v = verificationState(),
    a = b.dataset.action;
  if (a === 'verification-bank-resolve') v.bank = 'resolved';
  if (a === 'verification-bank-change') {
    modal(
      'Change your payout account?',
      `<p>This starts a new bank-verification check. New payout requests pause until the new beneficiary is approved; existing requests keep their original beneficiary.</p><p class="caption">Production requires fresh authentication. This button simulates that step without collecting credentials.</p>`,
      button('Keep current account', 'close', 'secondary') +
        button('Simulate sign-in & change', 'verification-bank-reset')
    );
    return;
  }
  if (a === 'verification-bank-reset') {
    v.bank = 'not-started';
    closeModal();
  }
  if (a === 'verification-attach')
    v.documents =
      v.kind === 'business'
        ? ['sample-registration.pdf', 'sample-representative-id.jpg', 'sample-address.pdf']
        : ['sample-government-id.jpg', 'sample-address.pdf'];
  if (a === 'verification-kyc-review' && v.documents.length) v.step = 3;
  if (a === 'verification-kyc-back') v.step = Math.max(1, v.step - 1);
  if (a === 'verification-approve') {
    if (b.dataset.id === 'bank' && v.bank === 'pending') v.bank = 'verified';
    if (b.dataset.id === 'kyc' && v.kyc === 'pending') v.kyc = 'approved';
  }
  if (a === 'verification-correction') {
    if (b.dataset.id === 'bank' && v.bank === 'pending') v.bank = 'correction';
    if (b.dataset.id === 'kyc' && v.kyc === 'pending') {
      v.kyc = 'correction';
      v.step = 2;
      v.documents = [];
    }
  }
  verificationSync();
  render();
});
document.addEventListener('submit', (e) => {
  const f = e.target;
  if (
    !['verification-bank-form', 'verification-identity-form', 'verification-submit-form'].includes(
      f.id
    )
  )
    return;
  e.preventDefault();
  if (state.session?.role !== 'merchant') return;
  const v = verificationState(),
    d = new FormData(f);
  if (
    f.id === 'verification-bank-form' &&
    v.bank === 'resolved' &&
    d.has('owner') &&
    d.has('confirmed')
  )
    v.bank = 'pending';
  if (f.id === 'verification-identity-form') {
    const kind = String(d.get('kind'));
    if (!['individual', 'business'].includes(kind)) return;
    if (v.kind !== kind) v.documents = [];
    v.kind = kind;
    v.kyc = 'draft';
    v.step = 2;
  }
  if (
    f.id === 'verification-submit-form' &&
    v.documents.length &&
    d.has('accurate') &&
    d.has('consent')
  )
    v.kyc = 'pending';
  verificationSync();
  render();
  window.scrollTo(0, 0);
});
