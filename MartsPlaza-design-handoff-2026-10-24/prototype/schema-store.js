// UI adapter pinned to Backend aa95171: StoreCreateRequest, hours validator, media routes.
const weekdays = [
  ['mon', 'Monday'],
  ['tue', 'Tuesday'],
  ['wed', 'Wednesday'],
  ['thu', 'Thursday'],
  ['fri', 'Friday'],
  ['sat', 'Saturday'],
  ['sun', 'Sunday'],
];
function schemaStoreProfile() {
  const p = state.profile;
  p.business_hours ??= {
    mon: ['09:00', '18:00'],
    tue: ['09:00', '18:00'],
    wed: ['09:00', '18:00'],
    thu: ['09:00', '18:00'],
    fri: ['09:00', '18:00'],
    sat: ['09:00', '18:00'],
    sun: null,
  };
  p.store_status ??= 'ACTIVE';
  for (const key of [
    'slug',
    'owner',
    'contactEmail',
    'contactPhone',
    'hasPhysical',
    'pickup',
    'delivery',
  ])
    delete p[key];
  p.address = p.location;
  p.hours = 'Hours in Africa/Lagos';
  return p;
}
function storeSchemaPayload(p) {
  return {
    store_name: p.name,
    description: p.description || null,
    location: p.location,
    store_status: p.store_status,
    accepting_orders: p.accepting,
    merchant_presence: p.presence.toLowerCase(),
    business_hours: p.business_hours,
  };
}
function setup() {
  const p = schemaStoreProfile();
  setupStep = p.setupStep || 1;
  const labels = ['Your shop', 'Hours & availability', 'Review', 'Ready'];
  let body = '';
  if (setupStep === 1)
    body = `<form id="schema-store-identity" class="card setup-card"><span class="mini-label">STEP 01 / YOUR SHOP</span><h2>Give your store a home.</h2><p>Your name, description and location introduce your shop to customers.</p><div class="form-grid">${field('Store name', 'store_name', p.name, 'required minlength="1" maxlength="100"')}<label class="field full">About your store (optional)<textarea name="description" maxlength="5000">${esc(p.description)}</textarea></label>${field('Store location / address', 'location', p.location, 'required minlength="1" maxlength="250"')}</div><div class="info-box" style="margin-top:24px">Your shareable storefront link is generated after creation. You can upload your logo once your store has been created; until then we use your initials.</div><div class="setup-actions"><span class="caption">Use sample details in this preview.</span><button class="btn">Save & continue ${icon('arrow')}</button></div></form>`;
  if (setupStep === 2)
    body = `<form id="schema-store-hours" class="card setup-card"><span class="mini-label">STEP 02 / HOURS & AVAILABILITY</span><h2>Your store, on your terms.</h2><p>Opening hours, your availability and accepting online orders are separate settings.</p><div class="form-grid"><label class="field">Merchant availability<select name="merchant_presence"><option value="available" ${p.presence === 'Available' ? 'selected' : ''}>Available</option><option value="away" ${p.presence === 'Away' ? 'selected' : ''}>Away</option></select></label><label class="field">Store status<select name="store_status"><option value="ACTIVE" ${p.store_status === 'ACTIVE' ? 'selected' : ''}>Active</option><option value="INACTIVE" ${p.store_status === 'INACTIVE' ? 'selected' : ''}>Inactive</option></select></label></div><label class="setting-row"><span><strong>Accept online orders</strong><small>Active stores can accept authorized orders while you’re away. Inactive stores cannot accept orders.</small></span><input class="switch" type="checkbox" name="accepting_orders" ${p.accepting ? 'checked' : ''}></label><h3 style="margin:24px 0 12px">Opening hours</h3><p class="caption">Africa/Lagos (WAT). Use the same day for opening and closing times. Mark a day closed if you do not open.</p><div class="schema-hours">${weekdays
      .map(([key, label]) => {
        const slot = p.business_hours[key];
        return `<div class="schema-hours-row"><label><input type="checkbox" name="${key}-open" ${slot ? 'checked' : ''}>${label}</label><label class="field"><span class="sr-only">${label} opening time</span><input type="time" name="${key}-start" value="${slot?.[0] || '09:00'}" ${slot ? '' : 'disabled'}></label><span>to</span><label class="field"><span class="sr-only">${label} closing time</span><input type="time" name="${key}-end" value="${slot?.[1] || '18:00'}" ${slot ? '' : 'disabled'}></label></div>`;
      })
      .join(
        ''
      )}</div><p id="schema-store-error" role="alert" class="inline-error"></p><div class="setup-actions">${button('Back', 'setup-step', 'secondary', 1)}<button class="btn">Save & continue ${icon('arrow')}</button></div></form>`;
  if (setupStep === 3)
    body = `<section class="card setup-card"><span class="mini-label">STEP 03 / REVIEW YOUR STORE</span><h2>A little check before you open.</h2><p>Review your store details, then create your store.</p><div class="setup-review-identity">${storeAvatar(storeProfile())}<div><h3>${esc(p.name)}</h3><p>${esc(p.description || 'No description added')}</p></div></div><div class="setup-review-group"><div class="between"><h3>Store details</h3>${button('Edit details', 'setup-step', 'secondary small', 1)}</div><p>${esc(p.location)}</p><p>Public link generated after creation.</p></div><div class="setup-review-group"><div class="between"><h3>Availability</h3>${button('Edit availability', 'setup-step', 'secondary small', 2)}</div><p>${p.store_status === 'ACTIVE' ? 'Active' : 'Inactive'} · Merchant ${esc(p.presence.toLowerCase())} · Online orders ${p.accepting && p.store_status === 'ACTIVE' ? 'enabled' : 'paused'}</p>${hoursSummary(p)}</div><div class="info-box" style="margin-top:22px">Store setup and identity verification are separate. Payouts require identity and bank verification.</div><div class="setup-actions">${button('Back', 'setup-step', 'secondary', 2)}${button('Create store ' + icon('arrow'), 'schema-create-store')}</div></section>`;
  if (setupStep === 4)
    body = `<section class="card setup-card"><div class="setup-success">${icon('check')}</div><h2>Your store is ready to make its mark.</h2><p>Add your logo and share the storefront with your customers.</p><div class="identity-sample">${storeAvatar(storeProfile())}<div><strong>${esc(p.name)}</strong><p class="caption">Your logo appears on posts and your storefront. No logo? We’ll use your initials.</p></div></div>${p.store_status === 'ACTIVE' ? `<label class="btn secondary small logo-picker" style="margin-top:18px">${icon('plus')} Choose store logo<input id="store-logo-upload" type="file" accept="image/png,image/jpeg,image/webp" aria-label="Upload store logo"></label><small id="logo-status" role="status" style="display:block;margin:12px 0">Local preview · JPG, PNG or WebP up to 1.5 MB.</small>${button('Use initials instead', 'remove-store-logo', 'secondary small')}` : '<div class="info-box">Activate your store before uploading a logo.</div>'}<div class="share-store-link" style="margin-top:24px"><span class="caption">Generated storefront link · sample store ID</span><input aria-label="Storefront link" readonly value="${esc(location.href.split('#')[0] + '#store/1')}"><div class="flex"><a class="btn secondary small" href="#store/1">View storefront</a>${button('Copy link', 'copy-store', 'secondary small')}</div></div><div class="next-step-list"><a href="#product-editor/new">${icon('box')}<div><strong>Add your first product</strong><small>Describe it, set a price and build your inventory.</small></div>${icon('chevron')}</a><a href="#merchant">${icon('home')}<div><strong>Go to merchant dashboard</strong></div>${icon('chevron')}</a></div>${button('Edit store settings', 'setup-step', 'secondary', 1)}</section>`;
  return workspace(
    `<div class="page-top"><div><span class="eyebrow">YOUR STORE STARTS HERE</span><h1>Make yourself at home.</h1><p class="subheading">One merchant. One store. A whole marketplace of possibilities.</p></div></div><div class="activation-layout"><section><nav class="activation-steps" aria-label="Store setup steps">${labels.map((label, i) => `<button class="${setupStep === i + 1 ? 'active' : ''}" data-action="setup-step" data-value="${i + 1}" ${i + 1 > (p.maxStep || 1) ? 'disabled' : ''} ${setupStep === i + 1 ? 'aria-current="step"' : ''}><span>${i + 1}</span>${label}</button>`).join('')}</nav>${body}</section><aside class="store-preview-pane"><div class="caption">YOUR STOREFRONT IDENTITY</div><div class="preview-shop-cover">${storeAvatar(storeProfile())}<h2 id="preview-shop-name">${esc(p.name)}</h2><p id="preview-shop-description">${esc(p.description)}</p><span class="caption">${esc(p.location)}</span></div><div class="preview-shop-facts"><div>${icon('user')} Merchant ${esc(p.presence.toLowerCase())}</div><div>${icon('clock')} Hours in Africa/Lagos</div></div><div class="owner-shop-note">${icon('info')} ${p.complete ? 'Your store has been created in this sample.' : 'Your store is not created until you confirm the review.'}</div></aside></div>`
  );
}
function hoursSummary(p) {
  return `<div class="hours-summary">${weekdays.map(([key, label]) => `<p><span>${label}</span><strong>${p.business_hours?.[key] ? p.business_hours[key].join(' – ') : 'Closed'}</strong></p>`).join('')}<small>Africa/Lagos (WAT)</small></div>`;
}
document.addEventListener('change', (e) => {
  const m = e.target.name?.match(/^(mon|tue|wed|thu|fri|sat|sun)-open$/);
  if (m && e.target.form?.id === 'schema-store-hours') {
    for (const suffix of ['start', 'end'])
      e.target.form.elements[m[1] + '-' + suffix].disabled = !e.target.checked;
  }
});
document.addEventListener('submit', (e) => {
  const f = e.target,
    d = new FormData(f),
    p = state.profile;
  if (f.id === 'schema-store-identity') {
    e.preventDefault();
    Object.assign(p, {
      name: d.get('store_name').trim(),
      description: d.get('description').trim(),
      location: d.get('location').trim(),
      setupStep: 2,
      maxStep: Math.max(2, p.maxStep || 1),
    });
    if (!p.name || !p.location) return;
    persist();
    render();
    window.scrollTo(0, 0);
  }
  if (f.id === 'schema-store-hours') {
    e.preventDefault();
    const hours = {};
    for (const [key, label] of weekdays) {
      if (d.has(key + '-open')) {
        const start = d.get(key + '-start'),
          end = d.get(key + '-end');
        if (!start || !end || start >= end) {
          $('#schema-store-error').textContent =
            label + ': closing time must be later than opening time.';
          return;
        }
        hours[key] = [start, end];
      } else hours[key] = null;
    }
    Object.assign(p, {
      business_hours: hours,
      presence: d.get('merchant_presence') === 'available' ? 'Available' : 'Away',
      store_status: d.get('store_status'),
      accepting: d.has('accepting_orders'),
      setupStep: 3,
      maxStep: Math.max(3, p.maxStep || 1),
    });
    persist();
    render();
    window.scrollTo(0, 0);
  }
});
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-action]');
  if (b?.dataset.action === 'schema-create-store') {
    state.profile.complete = true;
    state.profile.setupStep = 4;
    state.profile.maxStep = 4;
    persist();
    render();
    window.scrollTo(0, 0);
    toast('Sample store created. No backend request was sent.');
  }
});
