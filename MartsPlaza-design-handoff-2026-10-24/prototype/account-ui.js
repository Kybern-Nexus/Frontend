function storeAvatar(s, cls = 'avatar dark') {
  return `<span class="${cls}">${s.logo ? `<img class="store-logo" src="${esc(s.logo)}" alt="${esc(s.name)} logo">` : esc(s.initials)}</span>`;
}
function accountMenu() {
  const session = state.session;
  modal(
    session ? 'Your account' : 'Welcome to MartsPlaza',
    `<div class="account-menu">${session ? `<p class="caption">${esc(session.name)} · ${session.role === 'merchant' ? 'Merchant account' : 'Buyer account'}</p><button data-action="account-settings">${icon('settings')} Settings ${icon('chevron')}</button><button data-action="account-preferences">${icon('spark')} Preferences ${icon('chevron')}</button>${session.role === 'merchant' ? `<a href="#store/1" data-action="close">${icon('home')} View store ${icon('chevron')}</a><a href="#merchant-verification" data-action="close">${icon('shield')} Bank & verification ${icon('chevron')}</a><a href="#merchant" data-action="close">${icon('box')} Merchant dashboard ${icon('chevron')}</a>` : ''}<button data-action="account-logout">${icon('arrow')} Log out</button>` : `<p>Sign in to save finds, talk to stores and manage your orders.</p><button class="btn" data-action="account-login">Log in</button><button class="btn secondary" data-action="account-signup">Create an account</button>`}<a href="#support" data-action="close">${icon('chat')} Help & support ${icon('chevron')}</a></div>${appearanceControls()}`
  );
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-action]');
  if (!b) return;
  switch (b.dataset.action) {
    case 'account-logout':
      state.session = null;
      persist();
      closeModal();
      render();
      toast('Signed out of the sample account.');
      break;
    case 'account-login':
      startAuth(route.join('/'));
      break;
    case 'account-signup':
      startAuth(route.join('/'), 'signup');
      break;
    case 'sample-buyer':
    case 'sample-merchant':
      state.session = {
        name: 'Tomi',
        role: b.dataset.action === 'sample-buyer' ? 'buyer' : 'merchant',
      };
      persist();
      closeModal();
      render();
      break;
    case 'account-settings':
      closeModal();
      go('account/profile');
      break;
    case 'remove-store-logo':
      state.profile.logo = null;
      persist();
      render();
      toast('Logo removed. Your store uses its initials.');
      break;
  }
});
document.addEventListener('change', async (e) => {
  if (e.target.id !== 'store-logo-upload') return;
  const file = e.target.files[0];
  if (!file) return;
  const status = document.querySelector('#logo-status');
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 1500000) {
    status.textContent = 'Choose a JPG, PNG or WebP under 1.5 MB.';
    return;
  }
  try {
    const data = await new Promise((resolve, reject) => {
      const r = new FileReader();
      r.onload = () => resolve(r.result);
      r.onerror = reject;
      r.readAsDataURL(file);
    });
    const img = new Image();
    img.src = data;
    await img.decode();
    state.profile.logo = data;
    persist();
    document
      .querySelectorAll('.identity-sample .avatar,.preview-shop-cover .avatar')
      .forEach(
        (el) => (el.innerHTML = `<img class="store-logo" src="${data}" alt="Store logo preview">`)
      );
    status.textContent = 'Logo selected. Saved in this browser for the preview.';
  } catch {
    status.textContent = 'This image could not be opened. Try another file.';
  }
});
