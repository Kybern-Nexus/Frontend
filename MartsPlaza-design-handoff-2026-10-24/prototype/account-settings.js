function accountSettings() {
  const s = state.session;
  if (!s) return notFound();
  const tab = ['profile', 'security', 'preferences'].includes(route[1]) ? route[1] : 'profile',
    p = state.accountProfile || {},
    google = s.auth_provider === 'google' || s.provider === 'google';
  return `<main class="wrap" id="main"><div class="page-top"><div><span class="eyebrow">Your space in the marketplace</span><h1>Account settings</h1><p class="subheading">Personal details, preferences${s.role === 'merchant' ? ' and your selling workspace' : ' and security'}.</p></div><a class="text-link" href="#explore">Back to discovering ${icon('arrow')}</a></div><div class="two-col"><section class="stack"><nav class="buyer-order-tabs" aria-label="Account settings">${['profile', 'security', 'preferences'].map((t) => `<a class="chip ${tab === t ? 'active' : ''}" href="#account/${t}" ${tab === t ? 'aria-current="page"' : ''}>${t[0].toUpperCase() + t.slice(1)}</a>`).join('')}</nav>${merchantSettingsLinks(s)}${tab === 'profile' ? `<section class="card stack"><h2>Your personal profile</h2><p>Use sample details in this preview.</p><form id="account-profile-form" class="stack"><div class="form-grid"><label class="field">First name<input name="first_name" required value="${esc(p.first_name || s.name || 'Tomi')}" autocomplete="given-name"></label><label class="field">Last name<input name="last_name" required value="${esc(p.last_name || 'Ade')}" autocomplete="family-name"></label></div><label class="field">Phone number (optional)<input type="tel" name="phone" value="${esc(p.phone || '')}" autocomplete="tel"><small>Leave unchanged if you don’t need to update it.</small></label><label class="field">Email address<input type="email" value="${esc(s.email || 'buyer@example.com')}" readonly><small>Email changes aren’t currently available.</small></label><button class="btn">Save sample profile</button></form></section>` : tab === 'security' ? `<section class="card stack"><h2>${google ? 'Set a password' : 'Change password'}</h2><p>For your security, sign in again before changing your password. After a successful change, you’ll be signed out.</p><div class="info-box">Preview only. Use the prefilled sample passwords. They are never saved or sent.</div><form id="account-password-form" class="stack">${google ? '' : authPassword('Current password', 'current_password')}${authPassword('New password', 'hashed_password', true)}${authPassword('Confirm new password', 'confirm_password', true)}<label class="checkout-ack"><input name="recent" type="checkbox" required><span>Simulate a recent ${google ? 'Google' : 'password'} sign-in for this walkthrough.</span></label><p class="inline-error" id="account-security-error" role="alert"></p><button class="btn">${google ? 'Set sample password' : 'Update sample password'}</button></form><a class="text-link" href="#forgot-password">Forgot your password?</a></section>` : `<section class="card stack"><h2>Make yourself comfortable</h2>${appearanceControls()}<form id="account-preference-form" class="stack"><h3>Discovery interests</h3><p>Choose a starting interest for your feed.</p><label class="field">Preferred interest<select name="interest">${['All finds', 'Home & living', 'Fashion', 'Electronics', 'Food & groceries'].map((c) => `<option ${state.accountPreferences?.interest === c ? 'selected' : ''}>${c}</option>`).join('')}</select></label><p class="caption">Saved only in this browser. No server preference or personalised recommendation service is connected.</p><button class="btn">Save preferences</button></form></section>`}</section><aside class="card stack bag-guide"><span class="eyebrow">One account. More possibilities.</span><h3>${s.role === 'merchant' ? 'Shop and sell, together.' : 'Your next good find awaits.'}</h3><p>${s.role === 'merchant' ? 'Manage your store separately from your personal account details.' : 'Your account brings your finds, conversations and orders together.'}</p><a class="text-link" href="#orders">Your orders ${icon('arrow')}</a>${s.role === 'merchant' ? '<a class="text-link" href="#merchant">Merchant dashboard →</a>' : '<a class="text-link" href="#store-setup">Open a store →</a>'}<button class="btn secondary" data-action="account-logout">Log out</button><p class="caption">Interactive design preview · Changes are local to this browser.</p></aside></div></main>`;
}
document.addEventListener('click', (e) => {
  if (e.target.closest('[data-action="account-preferences"]')) {
    closeModal();
    go('account/preferences');
  }
});
document.addEventListener('submit', (e) => {
  const f = e.target;
  if (!['account-profile-form', 'account-password-form', 'account-preference-form'].includes(f.id))
    return;
  e.preventDefault();
  if (!state.session) return startAuth('account/profile');
  const d = new FormData(f);
  if (f.id === 'account-profile-form') {
    const first = String(d.get('first_name')).trim(),
      last = String(d.get('last_name')).trim();
    if (!first || !last) return toast('Enter your first and last name.');
    const previous = state.accountProfile || {};
    state.accountProfile = {
      first_name: first,
      last_name: last,
      phone: String(d.get('phone')).trim() || previous.phone || '',
    };
    state.session.name = first;
    persist();
    render();
    toast('Sample profile saved in this browser.');
  }
  if (f.id === 'account-preference-form') {
    state.accountPreferences = { interest: String(d.get('interest')) };
    category = state.accountPreferences.interest;
    persist();
    toast('Preferences saved in this browser.');
  }
  if (f.id === 'account-password-form') {
    const value = String(d.get('hashed_password')),
      confirm = String(d.get('confirm_password')),
      current = d.get('current_password');
    let error = '';
    if (
      value.length < 8 ||
      value.length > 128 ||
      !/[A-Z]/.test(value) ||
      !/[a-z]/.test(value) ||
      !/[0-9]/.test(value) ||
      !/[!"#$%&'()*+,\-./:;<=>?@[\]\\^_`{|}~]/.test(value)
    )
      error = 'Use 8–128 characters with uppercase, lowercase, a number and punctuation.';
    else if (value !== confirm) error = 'Your new passwords don’t match.';
    else if (current !== null && current !== 'DemoPass123!x')
      error = 'Current sample password is incorrect.';
    if (error) {
      document.querySelector('#account-security-error').textContent = error;
      return;
    }
    state.session = null;
    persist();
    go('login');
    toast('Sample password change complete. Sign in again with the preview credentials.');
  }
});

function merchantSettingsLinks(session) {
  if (session.role !== 'merchant') return '';
  return `<section class="card stack merchant-account-settings" aria-labelledby="selling-settings-title"><div><span class="eyebrow">Your merchant workspace</span><h2 id="selling-settings-title">Store & selling settings</h2><p>Keep your shop’s settings separate from your personal account.</p></div><div class="merchant-settings-links"><a href="#store-setup" data-action="account-store-settings" data-step="1">${icon('home')}<span><strong>Store details & logo</strong><small>Name, description, location and storefront identity</small></span>${icon('chevron')}</a><a href="#store-setup" data-action="account-store-settings" data-step="2">${icon('clock')}<span><strong>Hours & availability</strong><small>Opening hours, merchant presence and accepting orders</small></span>${icon('chevron')}</a><a href="#selling">${icon('spark')}<span><strong>Marts settings</strong><small>Review your store’s selling instructions</small></span>${icon('chevron')}</a><a href="#merchant-verification">${icon('shield')}<span><strong>Bank account & verification</strong><small>Set up a payout account and review your KYC status</small></span>${icon('chevron')}</a><a href="#merchant-report/money/all">${icon('bag')}<span><strong>Proceeds & payouts</strong><small>Review balances and the sample payout journey</small></span>${icon('chevron')}</a></div><a class="text-link" href="#merchant">Open merchant dashboard ${icon('arrow')}</a></section>`;
}
document.addEventListener('click', (e) => {
  const link = e.target.closest('[data-action="account-store-settings"]');
  if (!link) return;
  e.preventDefault();
  if (state.session?.role !== 'merchant') return;
  schemaStoreProfile();
  state.profile.setupStep = Number(link.dataset.step);
  persist();
  go('store-setup');
});
